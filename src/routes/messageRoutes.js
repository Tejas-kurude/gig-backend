import { Router } from 'express';
import { body } from 'express-validator';
import { getConversations, getMessages, sendMessage } from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/conversations', getConversations);
router.get('/:conversationId', getMessages);
router.post(
  '/',
  [body('content').trim().notEmpty().withMessage('Message content is required')],
  validate,
  sendMessage
);

export default router;
