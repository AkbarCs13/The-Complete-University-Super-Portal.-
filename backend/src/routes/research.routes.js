import { Router } from 'express';
import * as c from '../controllers/research.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { objectIdValidator } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/profiles/my', c.getMyProfile);
router.get('/profiles', c.getAllProfiles);
router.get('/profiles/:id', objectIdValidator('id'), c.getProfileById);
router.post('/profiles', authorize('admin', 'research_officer'), c.createProfile);
router.put('/profiles/:id', objectIdValidator('id'), c.updateResearchProfile);
router.post('/profiles/:id/milestones', objectIdValidator('id'), c.addMilestone);
router.put('/profiles/:profileId/milestones/:milestoneId', c.updateMilestone);
router.post('/profiles/:id/publications', objectIdValidator('id'), c.addPublication);

export default router;
