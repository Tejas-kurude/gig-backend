import { Router } from 'express';
import { getAdminStats, getAllUsers, getAllJobsAdmin } from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.get('/jobs', getAllJobsAdmin);

export default router;
