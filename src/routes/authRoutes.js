import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, getMe, setRole, logout } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/register',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.get('/me', protect, getMe);
router.put(
  '/role',
  protect,
  [body('role').isIn(['job-seeker', 'job-giver']).withMessage('Invalid role')],
  validate,
  setRole
);
router.post('/logout', protect, logout);

export default router;
