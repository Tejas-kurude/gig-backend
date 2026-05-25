import { Application } from '../models/Application.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Job } from '../models/Job.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatSeekerApplication } from './applicationController.js';

export const getJobSeekerDashboard = asyncHandler(async (req, res) => {
  const user = req.user;

  const [applications, conversations, nearbyJobs, categories] = await Promise.all([
    Application.find({ applicant: user._id }).sort({ createdAt: -1 }).limit(5),
    Conversation.find({ participants: user._id }).sort({ lastMessageAt: -1 }).limit(5),
    Job.find({ status: 'Open' }).sort({ createdAt: -1 }).limit(4).populate('postedBy', 'fullName rating'),
    Category.find().sort({ name: 1 }).limit(8),
  ]);

  let unreadMessages = 0;
  for (const conv of conversations) {
    const count = await Message.countDocuments({
      conversation: conv._id,
      sender: { $ne: user._id },
      readBy: { $ne: user._id },
    });
    unreadMessages += count;
  }

  const formattedApps = await Promise.all(applications.map(formatSeekerApplication));

  const formattedConversations = await Promise.all(
    conversations.map(async (conv) => {
      const otherId = conv.participants.find((p) => p.toString() !== user._id.toString());
      const other = await User.findById(otherId);
      const unread = await Message.countDocuments({
        conversation: conv._id,
        sender: { $ne: user._id },
        readBy: { $ne: user._id },
      });
      return {
        id: conv._id.toString(),
        sender: other?.fullName || 'Unknown',
        subject: conv.subject,
        preview: conv.lastMessage,
        unread: unread > 0,
      };
    })
  );

  res.json({
    success: true,
    user: user.toPublicJSON(),
    stats: {
      totalEarnings: user.earnings ?? 0,
      completedJobs: user.completedJobs ?? 0,
      profileViews: user.profileViews ?? 0,
      rating: user.rating ?? 0,
      reviewsCount: user.reviewsCount ?? 0,
      totalMessages: conversations.length,
      unreadMessages,
      applicationsTotal: await Application.countDocuments({ applicant: user._id }),
    },
    recentApplications: formattedApps,
    recentMessages: formattedConversations,
    nearbyJobs: nearbyJobs.map((j) => j.toListJSON(j.postedBy)),
    categories: categories.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      icon: c.icon,
      count: c.jobCount,
    })),
  });
});

export const getJobGiverDashboard = asyncHandler(async (req, res) => {
  const user = req.user;

  const [myJobs, categories, totalApplications, newApplications] = await Promise.all([
    Job.find({ postedBy: user._id, status: { $in: ['Open', 'In Progress'] } })
      .sort({ createdAt: -1 })
      .limit(6),
    Category.find().sort({ name: 1 }).limit(12),
    Application.countDocuments({ jobGiver: user._id }),
    Application.countDocuments({
      jobGiver: user._id,
      status: { $in: ['Pending', 'New'] },
    }),
  ]);

  res.json({
    success: true,
    user: user.toPublicJSON(),
    stats: {
      totalSpent: user.totalSpent ?? 0,
      activeJobs: user.activeJobs ?? 0,
      jobsPosted: user.jobsPosted ?? 0,
      rating: user.rating ?? 0,
      reviewsCount: user.reviewsCount ?? 0,
      totalApplications,
      newApplications,
    },
    activeJobs: myJobs.map((j) => ({
      id: j._id.toString(),
      title: j.title,
      category: j.category,
      description: j.description,
      budget: j.budget,
      status: j.status,
      applicants: j.applicantsCount,
      postedDate: j.createdAt,
      endDate: j.endDate ? new Date(j.endDate).toLocaleDateString() : 'TBD',
    })),
    categories: categories.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      icon: c.icon,
      count: c.jobCount,
    })),
  });
});
