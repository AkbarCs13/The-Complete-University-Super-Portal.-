import { ApiError, asyncHandler } from '../middleware/errorHandler.js';

/**
 * Generic CRUD factory - reduces duplication across controllers
 */
export const crudFactory = (Model, options = {}) => {
  const { searchFields = ['name'], defaultSort = { createdAt: -1 }, populate = [] } = options;

  return {
    getAll: asyncHandler(async (req, res) => {
      const { page = 1, limit = 50, search } = req.query;
      const query = {};

      if (search && searchFields.length) {
        query.$or = searchFields
          .filter((f) => Model.schema.paths[f])
          .map((f) => ({ [f]: { $regex: search, $options: 'i' } }));
        if (!query.$or.length) delete query.$or;
      }

      const [data, total] = await Promise.all([
        Model.find(query)
          .populate(populate)
          .skip((page - 1) * limit)
          .limit(parseInt(limit, 10))
          .sort(defaultSort),
        Model.countDocuments(query),
      ]);

      res.json({
        success: true,
        data,
        pagination: {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          total,
          pages: Math.ceil(total / limit),
        },
      });
    }),

    getById: asyncHandler(async (req, res) => {
      const doc = await Model.findById(req.params.id).populate(populate);
      if (!doc) throw new ApiError(404, `${Model.modelName} not found`);
      res.json({ success: true, data: doc });
    }),

    create: asyncHandler(async (req, res) => {
      const doc = await Model.create(req.body);
      res.status(201).json({ success: true, message: `${Model.modelName} created`, data: doc });
    }),

    update: asyncHandler(async (req, res) => {
      const doc = await Model.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!doc) throw new ApiError(404, `${Model.modelName} not found`);
      res.json({ success: true, message: `${Model.modelName} updated`, data: doc });
    }),

    remove: asyncHandler(async (req, res) => {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) throw new ApiError(404, `${Model.modelName} not found`);
      res.json({ success: true, message: `${Model.modelName} deleted` });
    }),
  };
};

/**
 * Ownership guard: students may only read their own records.
 * Staff roles bypass this check.
 */
export const STAFF_ROLES = ['admin', 'hod', 'teacher', 'accounts', 'library_officer', 'exam_officer', 'admission_officer', 'hostel_officer', 'research_officer'];

export const assertSelfOrStaff = (req, targetUserId) => {
  if (STAFF_ROLES.includes(req.user.role)) return;
  if (String(req.user._id) !== String(targetUserId)) {
    throw new ApiError(403, 'You are not permitted to access this resource');
  }
};
