import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { Message } from '../models/Message.js';
import { Conversation } from '../models/Conversation.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getJobSeekerAnalytics = asyncHandler(async (req, res) => {
  const user = req.user;
  const applications = await Application.find({ applicant: user._id });

  const completedApps = applications.filter((a) => a.status === 'Completed');
  const acceptedApps = applications.filter(
    (a) => a.status === 'Accepted' || a.status === 'Completed'
  );
  const pendingApps = applications.filter(
    (a) => a.status === 'Pending' || a.status === 'New' || a.status === 'Viewed'
  );
  const rejectedApps = applications.filter((a) =>
    ['Rejected', 'Declined'].includes(a.status)
  );

  const totalEarnings = completedApps.reduce((sum, a) => sum + (a.budget || 0), 0);
  const jobsCompleted = completedApps.length;

  const rated = completedApps.filter((a) => a.giverRating != null);
  const avgRating =
    rated.length > 0
      ? Math.round((rated.reduce((s, a) => s + a.giverRating, 0) / rated.length) * 10) / 10
      : user.rating || 0;

  const conversations = await Conversation.find({ participants: user._id });
  const conversationIds = conversations.map((c) => c._id);
  const messagesSent = await Message.countDocuments({
    sender: user._id,
    conversation: { $in: conversationIds },
  });

  if (user.earnings !== totalEarnings || user.completedJobs !== jobsCompleted) {
    user.earnings = totalEarnings;
    user.completedJobs = jobsCompleted;
    await user.save();
  }

  const applicationsTotal = applications.length;
  const successRate =
    applicationsTotal > 0 ? Math.round((acceptedApps.length / applicationsTotal) * 100) : 0;

  res.json({
    success: true,
    analytics: {
      totalEarnings,
      totalJobs: jobsCompleted,
      profileViews: user.profileViews || 0,
      messagesSent,
      jobsCompleted,
      avgRating,
      reviewsCount: user.reviewsCount || 0,
      applicationsTotal,
      applicationsAccepted: acceptedApps.length,
      applicationsCompleted: completedApps.length,
      applicationsPending: pendingApps.length,
      applicationsRejected: rejectedApps.length,
      successRate,
    },
  });
});

export const getJobGiverAnalytics = asyncHandler(async (req, res) => {
  const user = req.user;
  const [applications, jobs] = await Promise.all([
    Application.find({ jobGiver: user._id }),
    Job.find({ postedBy: user._id }).sort({ createdAt: -1 }),
  ]);

  const completedApps = applications.filter((a) => a.status === 'Completed');
  const pendingApps = applications.filter(
    (a) => a.status === 'Pending' || a.status === 'New' || a.status === 'Viewed'
  );
  const acceptedApps = applications.filter(
    (a) => a.status === 'Accepted' || a.status === 'Completed'
  );

  const totalSpent = completedApps.reduce((sum, a) => sum + (a.budget || 0), 0);
  const jobsPosted = jobs.length;
  const activeJobs = jobs.filter((j) => ['Open', 'In Progress'].includes(j.status)).length;
  const completedJobs = jobs.filter((j) => j.status === 'Completed').length;
  const totalBudget = jobs.reduce((sum, j) => sum + (j.budget || 0), 0);

  const jobPerformance = await Promise.all(
    jobs.map(async (job) => {
      const applicants = await Application.countDocuments({ job: job._id });
      return {
        id: job._id.toString(),
        title: job.title,
        applicants,
        budget: job.budget,
        status: job.status,
      };
    })
  );

  if (user.totalSpent !== totalSpent || user.jobsPosted !== jobsPosted) {
    user.totalSpent = totalSpent;
    user.jobsPosted = jobsPosted;
    user.activeJobs = activeJobs;
    await user.save();
  }

  res.json({
    success: true,
    analytics: {
      jobsPosted,
      activeJobs,
      completedJobs,
      totalSpent,
      totalBudget,
      avgBudget: jobsPosted > 0 ? Math.round(totalBudget / jobsPosted) : 0,
      costPerApplicant:
        applications.length > 0 ? Math.round(totalBudget / applications.length) : 0,
      rating: user.rating || 0,
      reviewsCount: user.reviewsCount || 0,
      totalApplications: applications.length,
      newApplications: pendingApps.length,
      acceptedApplications: acceptedApps.length,
      completedApplications: completedApps.length,
      jobPerformance,
    },
  });
});
