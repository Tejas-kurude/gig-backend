import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.user._id,
  }).sort({ lastMessageAt: -1 });

  const formatted = await Promise.all(
    conversations.map(async (conv) => {
      const otherId = conv.participants.find((p) => p.toString() !== req.user._id.toString());
      const other = await User.findById(otherId);
      const unread = await Message.countDocuments({
        conversation: conv._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      });

      return {
        id: conv._id.toString(),
        sender: other?.fullName || 'Unknown',
        subject: conv.subject,
        preview: conv.lastMessage,
        date: formatRelativeDate(conv.lastMessageAt),
        unread: unread > 0,
        participantId: other?._id?.toString(),
      };
    })
  );

  res.json({ success: true, conversations: formatted });
});

export const getMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.conversationId);
  if (!conversation) throw new ApiError(404, 'Conversation not found');

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === req.user._id.toString()
  );
  if (!isParticipant) throw new ApiError(403, 'Not authorized');

  const messages = await Message.find({ conversation: conversation._id })
    .sort({ createdAt: 1 })
    .populate('sender', 'fullName');

  await Message.updateMany(
    { conversation: conversation._id, sender: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id } }
  );

  const otherId = conversation.participants.find((p) => p.toString() !== req.user._id.toString());
  const other = await User.findById(otherId);

  res.json({
    success: true,
    conversation: {
      id: conversation._id.toString(),
      subject: conversation.subject,
      participantName: other?.fullName || 'Unknown',
      participantId: other?._id?.toString(),
    },
    messages: messages.map((m) => ({
      id: m._id.toString(),
      content: m.content,
      senderId: m.sender._id.toString(),
      senderName: m.sender.fullName,
      isOwn: m.sender._id.toString() === req.user._id.toString(),
      createdAt: m.createdAt,
      time: formatTime(m.createdAt),
    })),
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, recipientId, content, subject } = req.body;

  if (!content?.trim()) {
    throw new ApiError(400, 'Message content is required');
  }

  let conversation;

  if (conversationId) {
    conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new ApiError(404, 'Conversation not found');
  } else if (recipientId) {
    conversation = await Conversation.findOne({
      participants: { $all: [req.user._id, recipientId] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        subject: subject || 'New conversation',
      });
    }
  } else {
    throw new ApiError(400, 'conversationId or recipientId required');
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    content: content.trim(),
    readBy: [req.user._id],
  });

  conversation.lastMessage = content.trim().slice(0, 100);
  conversation.lastMessageAt = new Date();
  await conversation.save();

  res.status(201).json({
    success: true,
    message: {
      id: message._id.toString(),
      content: message.content,
      conversationId: conversation._id.toString(),
      isOwn: true,
      time: formatTime(message.createdAt),
    },
  });
});

function formatRelativeDate(date) {
  const hours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}
