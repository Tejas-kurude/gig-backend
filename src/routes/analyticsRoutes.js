import { Router } from 'express';
import { getJobSeekerAnalytics, getJobGiverAnalytics } from '../controllers/analyticsController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/job-seeker', protect, authorize('job-seeker'), getJobSeekerAnalytics);
router.get('/job-giver', protect, authorize('job-giver'), getJobGiverAnalytics);

export default router;
