import { User } from '../models/User.js';
import { Job } from '../models/Job.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPublicStats = asyncHandler(async (_req, res) => {
  const [totalUsers, openJobs, jobSeekers] = await Promise.all([
    User.countDocuments(),
    Job.countDocuments({ status: 'Open' }),
    User.countDocuments({ role: 'job-seeker' }),
  ]);

  res.json({
    success: true,
    stats: {
      activeGigs: openJobs,
      localWorkers: jobSeekers,
      totalUsers,
    },
  });
});
