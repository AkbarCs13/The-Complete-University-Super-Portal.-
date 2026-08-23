import { FeeStructure, FeeChallan, Notification } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { assertSelfOrStaff } from './_helpers.js';

/**
 * PAYMENT MODEL — GATEWAY-READY, NOT GATEWAY-INTEGRATED
 * ─────────────────────────────────────────────────────
 * No payment provider is wired up. Money does not move. The state machine
 * exists so that a real gateway (Stripe / 1LINK / JazzCash …) can be dropped
 * into `confirmPayment` without touching the rest of the system.
 *
 *   unpaid ─▶ awaiting_payment ─▶ pending_verification ─▶ paid
 *                                          └─▶ failed
 *
 * A student may only move a challan to `awaiting_payment` and then declare a
 * payment reference (`pending_verification`). Reaching `paid` requires an
 * accounts officer / admin, or a verified gateway webhook. The frontend can
 * never mark a challan as paid.
 */

const LEGAL_TRANSITIONS = {
  unpaid: ['awaiting_payment', 'overdue'],
  awaiting_payment: ['pending_verification', 'failed', 'unpaid'],
  pending_verification: ['paid', 'failed', 'partial'],
  failed: ['awaiting_payment', 'unpaid'],
  overdue: ['awaiting_payment'],
  partial: ['pending_verification', 'paid'],
  paid: [], // terminal
};

const transition = (challan, to, actor, note) => {
  const from = challan.status;
  if (!LEGAL_TRANSITIONS[from]?.includes(to)) {
    throw new ApiError(400, `Cannot move a challan from "${from}" to "${to}"`);
  }
  challan.statusHistory.push({
    from,
    to,
    actorId: actor._id,
    actorRole: actor.role,
    note,
  });
  challan.status = to;
};

// ── Fee structures ────────────────────────────────────────
export const getAllFeeStructures = asyncHandler(async (req, res) => {
  const structures = await FeeStructure.find().sort({ program: 1, semester: 1 });
  res.json({ success: true, data: structures });
});

export const createFeeStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.create(req.body);
  res.status(201).json({ success: true, message: 'Fee structure created', data: structure });
});

// ── Challans ──────────────────────────────────────────────
export const getAllChallans = asyncHandler(async (req, res) => {
  const { status, semester, page = 1, limit = 50 } = req.query;
  const query = {};
  if (status) query.status = status;
  if (semester) query.semester = parseInt(semester, 10);

  const [data, total] = await Promise.all([
    FeeChallan.find(query).skip((page - 1) * limit).limit(parseInt(limit, 10)).sort({ issuedDate: -1 }),
    FeeChallan.countDocuments(query),
  ]);
  res.json({
    success: true,
    data,
    pagination: { page: parseInt(page, 10), limit: parseInt(limit, 10), total, pages: Math.ceil(total / limit) },
  });
});

export const getMyChallans = asyncHandler(async (req, res) => {
  const challans = await FeeChallan.find({ studentId: req.user._id }).sort({ issuedDate: -1 });
  res.json({ success: true, data: challans });
});

export const generateChallan = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.create({
    ...req.body,
    status: 'unpaid',
    paidAmount: 0,
    statusHistory: [{ from: null, to: 'unpaid', actorId: req.user._id, actorRole: req.user.role, note: 'Challan issued' }],
  });

  await Notification.create({
    userId: challan.studentId,
    title: 'New fee challan issued',
    message: `Semester ${challan.semester} — Rs. ${challan.amount.toLocaleString()} due ${new Date(challan.dueDate).toLocaleDateString()}`,
    type: 'warning',
    category: 'finance',
    link: '/finance',
  });

  res.status(201).json({ success: true, message: 'Challan generated', data: challan });
});

/**
 * @route  POST /api/finance/challans/:id/initiate
 * @access Student (own challan) or staff
 *
 * Marks the challan as awaiting payment and returns the instructions a real
 * gateway would replace with a redirect / client secret.
 */
export const initiatePayment = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findById(req.params.id);
  if (!challan) throw new ApiError(404, 'Challan not found');
  assertSelfOrStaff(req, challan.studentId);

  transition(challan, 'awaiting_payment', req.user, `Method: ${req.body.paymentMethod || 'bank'}`);
  challan.paymentMethod = req.body.paymentMethod || 'bank';
  await challan.save();

  res.json({
    success: true,
    message: 'Payment initiated',
    data: {
      challan,
      // A real integration replaces this block with the gateway payload.
      gateway: {
        integrated: false,
        provider: null,
        instructions:
          'No payment gateway is configured. Pay at the designated bank and submit your deposit slip reference for verification.',
      },
    },
  });
});

/**
 * @route  POST /api/finance/challans/:id/declare
 * @access Student (own challan)
 *
 * The student supplies proof of payment. This does NOT settle the challan —
 * it only queues it for human verification.
 */
export const declarePayment = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findById(req.params.id);
  if (!challan) throw new ApiError(404, 'Challan not found');
  assertSelfOrStaff(req, challan.studentId);

  const { paymentReference } = req.body;
  if (!paymentReference || String(paymentReference).trim().length < 4) {
    throw new ApiError(400, 'A valid payment reference (bank slip number) is required');
  }

  transition(challan, 'pending_verification', req.user, `Reference: ${paymentReference}`);
  challan.paymentReference = String(paymentReference).trim();
  await challan.save();

  res.json({
    success: true,
    message: 'Payment submitted for verification. The accounts office will confirm shortly.',
    data: challan,
  });
});

/**
 * @route  POST /api/finance/challans/:id/verify
 * @access accounts | admin ONLY
 *
 * The single place a challan can reach `paid`.
 */
export const verifyPayment = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findById(req.params.id);
  if (!challan) throw new ApiError(404, 'Challan not found');

  const { approved, amountReceived, transactionId, reason } = req.body;

  if (approved === false) {
    transition(challan, 'failed', req.user, reason || 'Verification failed');
    challan.failureReason = reason || 'Payment could not be verified';
    await challan.save();

    await Notification.create({
      userId: challan.studentId,
      title: 'Payment verification failed',
      message: challan.failureReason,
      type: 'error',
      category: 'finance',
      link: '/finance',
    });

    return res.json({ success: true, message: 'Payment rejected', data: challan });
  }

  const received = Number(amountReceived ?? challan.amount);
  if (Number.isNaN(received) || received <= 0) {
    throw new ApiError(400, 'A valid received amount is required');
  }

  const isFull = received >= challan.amount;
  transition(challan, isFull ? 'paid' : 'partial', req.user, `Verified Rs. ${received}`);

  challan.paidAmount = received;
  challan.transactionId = transactionId || `MANUAL-${Date.now().toString(36).toUpperCase()}`;
  challan.verifiedBy = req.user._id;
  challan.verifiedAt = new Date();
  if (isFull) challan.paidAt = new Date();
  await challan.save();

  await Notification.create({
    userId: challan.studentId,
    title: isFull ? 'Fee payment confirmed' : 'Partial payment recorded',
    message: `Rs. ${received.toLocaleString()} received for semester ${challan.semester}`,
    type: 'success',
    category: 'finance',
    link: '/finance',
  });

  res.json({ success: true, message: 'Payment verified', data: challan });
});

/**
 * @route  GET /api/finance/challans/:id/receipt
 * @access Owner or staff — only after the payment is verified.
 */
export const getReceipt = asyncHandler(async (req, res) => {
  const challan = await FeeChallan.findById(req.params.id);
  if (!challan) throw new ApiError(404, 'Receipt not found');
  assertSelfOrStaff(req, challan.studentId);
  if (challan.status !== 'paid') {
    throw new ApiError(400, 'A receipt is only available once payment has been verified');
  }
  res.json({ success: true, data: challan });
});

export const getFinanceSummary = asyncHandler(async (req, res) => {
  const challans = await FeeChallan.find().select('status amount paidAmount');
  const by = (s) => challans.filter((c) => c.status === s).length;
  res.json({
    success: true,
    data: {
      total: challans.length,
      unpaid: by('unpaid'),
      awaitingPayment: by('awaiting_payment'),
      pendingVerification: by('pending_verification'),
      paid: by('paid'),
      failed: by('failed'),
      overdue: by('overdue'),
      billed: challans.reduce((s, c) => s + c.amount, 0),
      collected: challans.reduce((s, c) => s + (c.paidAmount || 0), 0),
    },
  });
});
