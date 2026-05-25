import { Router } from 'express';
import { getJobSeekerDashboard, getJobGiverDashboard } from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/job-seeker', protect, authorize('job-seeker'), getJobSeekerDashboard);
router.get('/job-giver', protect, authorize('job-giver'), getJobGiverDashboard);

export default router;
