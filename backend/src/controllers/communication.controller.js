import { Announcement, Notification, Message, SupportTicket } from '../models/index.js';
import { ApiError, asyncHandler } from '../middleware/errorHandler.js';
import { crudFactory } from './_helpers.js';

// ==================== Announcements ====================
const annBase = crudFactory(Announcement, { searchFields: ['title', 'content'] });

export const getAllAnnouncements = asyncHandler(async (req, res) => {
  const query = { isActive: true };
  // Audience filter for authenticated users
  if (req.user) {
    const role = req.user.role;
    const audiences = ['all'];
    if (role === 'student') audiences.push('students');
    else if (role === 'teacher' || role === 'hod') audiences.push('teachers', 'department');
    else audiences.push('admin', 'teachers', 'students', 'department');
    query.audience = { $in: audiences };
  } else {
    query.audience = 'all';
  }
  const announcements = await Announcement.find(query).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: announcements });
});

export const getAnnouncementById = annBase.getById;
export const updateAnnouncement = annBase.update;
export const deleteAnnouncement = annBase.remove;

export const createAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.create({
    ...req.body,
    authorId: req.user._id,
    author: req.user.designation || req.user.name,
  });
  res.status(201).json({ success: true, message: 'Announcement posted', data: announcement });
});

// ==================== Notifications ====================
export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ success: true, data: notifications });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ userId: req.user._id, read: false });
  res.json({ success: true, data: { count } });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { read: true },
    { new: true }
  );
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, message: 'Marked as read', data: n });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
  res.json({ success: true, message: 'All notifications marked as read' });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!n) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, message: 'Notification deleted' });
});

// ==================== Messages ====================
export const getInbox = asyncHandler(async (req, res) => {
  const messages = await Message.find({ toId: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: messages });
});

export const getSent = asyncHandler(async (req, res) => {
  const messages = await Message.find({ fromId: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: messages });
});

export const getMessageById = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) throw new ApiError(404, 'Message not found');
  const uid = String(req.user._id);
  if (String(message.toId) !== uid && String(message.fromId) !== uid) {
    throw new ApiError(403, 'Not permitted to read this message');
  }
  res.json({ success: true, data: message });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { toId, toName, subject, content } = req.body;
  if (!toId || !subject || !content) {
    throw new ApiError(400, 'toId, subject and content are required');
  }
  const message = await Message.create({
    toId,
    toName,
    subject,
    content,
    fromId: req.user._id,
    fromName: req.user.name,
    fromRole: req.user.role,
  });

  // Fire a notification for the recipient
  await Notification.create({
    userId: toId,
    title: `New message from ${req.user.name}`,
    message: subject,
    type: 'info',
    category: 'message',
    link: '/messages',
  });

  res.status(201).json({ success: true, message: 'Message sent', data: message });
});

export const markMessageRead = asyncHandler(async (req, res) => {
  const m = await Message.findOneAndUpdate(
    { _id: req.params.id, toId: req.user._id },
    { read: true },
    { new: true }
  );
  if (!m) throw new ApiError(404, 'Message not found');
  res.json({ success: true, data: m });
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const uid = String(req.user._id);
  const m = await Message.findById(req.params.id);
  if (!m) throw new ApiError(404, 'Message not found');
  if (String(m.toId) !== uid && String(m.fromId) !== uid) throw new ApiError(403, 'Not permitted');
  await m.deleteOne();
  res.json({ success: true, message: 'Message deleted' });
});

// ==================== Support Tickets ====================
export const getAllTickets = asyncHandler(async (req, res) => {
  // Non-staff can only list their own tickets even on this endpoint
  const query = ['admin', 'hod'].includes(req.user.role) ? {} : { userId: req.user._id };
  const tickets = await SupportTicket.find(query).sort({ createdAt: -1 });
  res.json({ success: true, data: tickets });
});

export const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: tickets });
});

export const getTicketById = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  if (!['admin', 'hod'].includes(req.user.role) && String(ticket.userId) !== String(req.user._id)) {
    throw new ApiError(403, 'Not permitted');
  }
  res.json({ success: true, data: ticket });
});

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.create({
    ...req.body,
    userId: req.user._id,
    userName: req.user.name,
    status: 'open',
  });
  res.status(201).json({ success: true, message: 'Ticket created', data: ticket });
});

export const addTicketReply = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'Ticket not found');

  const isStaff = ['admin', 'hod', 'teacher'].includes(req.user.role);
  if (!isStaff && String(ticket.userId) !== String(req.user._id)) {
    throw new ApiError(403, 'Not permitted');
  }
  if (!req.body.content) throw new ApiError(400, 'Reply content is required');

  ticket.replies.push({
    authorId: req.user._id,
    authorName: req.user.name,
    content: req.body.content,
    isStaff,
  });
  await ticket.save();
  res.status(201).json({ success: true, message: 'Reply added', data: ticket });
});

export const updateTicketStatus = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true }
  );
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  res.json({ success: true, message: 'Status updated', data: ticket });
});

export const assignTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findByIdAndUpdate(
    req.params.id,
    { assignedTo: req.body.assignedTo, status: 'in_progress' },
    { new: true }
  );
  if (!ticket) throw new ApiError(404, 'Ticket not found');
  res.json({ success: true, message: 'Ticket assigned', data: ticket });
});
