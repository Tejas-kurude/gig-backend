import { Application } from '../models/Application.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

async function buildSeekerPublicProfile(user) {
  const completedApps = await Application.find({
    applicant: user._id,
    status: 'Completed',
  })
    .populate('job', 'title category location budget')
    .sort({ completedAt: -1 });

  const allApps = await Application.find({ applicant: user._id });
  const acceptedCount = allApps.filter(
    (a) => a.status === 'Accepted' || a.status === 'Completed'
  ).length;

  const totalEarnings = completedApps.reduce((sum, a) => sum + (a.budget || a.job?.budget || 0), 0);
  const rated = completedApps.filter((a) => a.giverRating != null);
  const avgFromReviews =
    rated.length > 0
      ? Math.round((rated.reduce((s, a) => s + a.giverRating, 0) / rated.length) * 10) / 10
      : user.rating || 0;

  return {
    user: user.toPublicJSON(),
    stats: {
      completedJobs: completedApps.length,
      totalEarnings,
      profileViews: user.profileViews || 0,
      rating: avgFromReviews,
      reviewsCount: user.reviewsCount || 0,
      applicationsTotal: allApps.length,
      applicationsAccepted: acceptedCount,
      successRate:
        allApps.length > 0 ? Math.round((acceptedCount / allApps.length) * 100) : 0,
    },
    recentGigs: completedApps.slice(0, 6).map((a) => ({
      id: a._id.toString(),
      jobTitle: a.job?.title || 'Gig',
      category: a.job?.category || '',
      location: a.job?.location || '',
      budget: a.budget || a.job?.budget || 0,
      rating: a.giverRating ?? null,
      completedAt: a.completedAt,
    })),
    ratings: rated.slice(0, 10).map((a) => ({
      jobTitle: a.job?.title || 'Gig',
      rating: a.giverRating,
      completedAt: a.completedAt,
    })),
  };
}

export const getProfile = asyncHandler(async (req, res) => {
  if (req.user.role === 'job-seeker') {
    const profile = await buildSeekerPublicProfile(req.user);
    return res.json({ success: true, user: profile.user, stats: profile.stats });
  }
  res.json({ success: true, user: req.user.toPublicJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = [
    'fullName',
    'avatar',
    'title',
    'bio',
    'skills',
    'phone',
    'websiteUrl',
    'description',
  ];

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  });

  await req.user.save();
  res.json({ success: true, user: req.user.toPublicJSON() });
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (req.user.role === 'job-giver' && user.role !== 'job-seeker') {
    throw new ApiError(403, 'You can only view job seeker profiles');
  }

  user.profileViews = (user.profileViews || 0) + 1;
  await user.save();

  if (user.role === 'job-seeker') {
    const profile = await buildSeekerPublicProfile(user);
    return res.json({ success: true, ...profile });
  }

  res.json({ success: true, user: user.toPublicJSON() });
});
