import { Router } from 'express';
import { body } from 'express-validator';
import {
  applyToJob,
  getMyApplications,
  getReceivedApplications,
  updateApplicationStatus,
  completeApplication,
} from '../controllers/applicationController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/my', protect, getMyApplications);
router.get('/received', protect, getReceivedApplications);

router.post('/jobs/:jobId', protect, applyToJob);

router.patch(
  '/:id/status',
  protect,
  [body('status').notEmpty().withMessage('Status is required')],
  validate,
  updateApplicationStatus
);

router.post(
  '/:id/complete',
  protect,
  [body('rating').isFloat({ min: 1, max: 5 }).withMessage('Rating must be 1–5')],
  validate,
  completeApplication
);

export default router;
