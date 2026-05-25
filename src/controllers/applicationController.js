import { Application } from '../models/Application.js';
import { Job } from '../models/Job.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

export const formatSeekerApplication = async (app) => {
  const job = await Job.findById(app.job).populate('postedBy', 'fullName');
  const hoursAgo = Math.floor((Date.now() - app.createdAt.getTime()) / (1000 * 60 * 60 * 24));
  return {
    id: app._id.toString(),
    jobId: app.job._id?.toString() || app.job.toString(),
    jobTitle: job?.title || 'Unknown Job',
    companyName: job?.postedBy?.fullName || 'Unknown',
    appliedDate: hoursAgo === 0 ? 'Today' : `${hoursAgo} day${hoursAgo > 1 ? 's' : ''} ago`,
    status: app.status === 'New' ? 'Pending' : app.status,
    budget: app.budget || job?.budget || 0,
    proposalText: app.proposalText,
    giverRating: app.giverRating ?? null,
  };
};

const formatGiverApplication = async (app) => {
  const applicant = await User.findById(app.applicant);
  const job = await Job.findById(app.job);
  const hoursAgo = Math.floor((Date.now() - app.createdAt.getTime()) / (1000 * 60 * 60));
  return {
    id: app._id.toString(),
    freelancerName: applicant?.fullName || 'Unknown',
    rating: applicant?.rating || 0,
    reviews: applicant?.reviewsCount || 0,
    jobId: app.job._id?.toString() || app.job.toString(),
    jobTitle: job?.title || 'Unknown',
    budget: app.budget || job?.budget || 0,
    proposalText: app.proposalText,
    appliedDate: hoursAgo < 24 ? `${hoursAgo} hours ago` : `${Math.floor(hoursAgo / 24)} days ago`,
    status: app.status,
    applicantId: applicant?._id?.toString(),
    giverRating: app.giverRating ?? null,
    completedAt: app.completedAt ?? null,
  };
};

export const applyToJob = asyncHandler(async (req, res) => {
  if (req.user.role !== 'job-seeker') {
    throw new ApiError(403, 'Only job seekers can apply');
  }

  const job = await Job.findById(req.params.jobId);
  if (!job) throw new ApiError(404, 'Job not found');
  if (job.status !== 'Open') throw new ApiError(400, 'This job is not accepting applications');

  const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
  if (existing) throw new ApiError(400, 'You have already applied to this job');

  const application = await Application.create({
    job: job._id,
    applicant: req.user._id,
    jobGiver: job.postedBy,
    proposalText: req.body.proposalText || 'I am interested in this gig.',
    budget: req.body.budget || job.budget,
    status: 'Pending',
  });

  job.applicantsCount += 1;
  await job.save();

  res.status(201).json({
    success: true,
    application: await formatSeekerApplication(application),
  });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ applicant: req.user._id }).sort({ createdAt: -1 });
  const formatted = await Promise.all(applications.map(formatSeekerApplication));
  res.json({ success: true, applications: formatted });
});

export const getReceivedApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ jobGiver: req.user._id }).sort({ createdAt: -1 });
  const formatted = await Promise.all(applications.map(formatGiverApplication));
  res.json({ success: true, applications: formatted });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['Accepted', 'Rejected', 'Declined', 'Viewed', 'Pending'];
  if (!allowed.includes(status)) {
    throw new ApiError(400, 'Invalid status');
  }

  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');

  if (application.jobGiver.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized');
  }

  if (application.status === 'Completed') {
    throw new ApiError(400, 'This gig is already marked completed');
  }

  application.status = status;
  await application.save();

  if (status === 'Accepted') {
    const job = await Job.findById(application.job);
    if (job && job.status === 'Open') {
      job.status = 'In Progress';
      await job.save();

      const giver = await User.findById(application.jobGiver);
      if (giver && giver.activeJobs > 0) {
        giver.activeJobs -= 1;
        await giver.save();
      }
    }

    await Application.updateMany(
      {
        job: application.job,
        _id: { $ne: application._id },
        status: { $in: ['Pending', 'New', 'Viewed'] },
      },
      { status: 'Rejected' }
    );
  }

  res.json({
    success: true,
    application: await formatGiverApplication(application),
  });
});

export const completeApplication = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5');
  }

  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');

  if (application.jobGiver.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized');
  }

  if (application.status !== 'Accepted') {
    throw new ApiError(400, 'Only accepted applications can be marked completed');
  }

  application.status = 'Completed';
  application.giverRating = rating;
  application.completedAt = new Date();
  await application.save();

  const job = await Job.findById(application.job);
  if (job) {
    job.status = 'Completed';
    await job.save();
  }

  const payAmount = application.budget || job?.budget || 0;

  const applicant = await User.findById(application.applicant);
  if (applicant) {
    const reviewCount = applicant.reviewsCount || 0;
    const prevTotal = (applicant.rating || 0) * reviewCount;
    applicant.reviewsCount = reviewCount + 1;
    applicant.rating = (prevTotal + rating) / applicant.reviewsCount;
    applicant.completedJobs = (applicant.completedJobs || 0) + 1;
    applicant.earnings = (applicant.earnings || 0) + payAmount;
    await applicant.save();
  }

  const giver = await User.findById(application.jobGiver);
  if (giver) {
    giver.totalSpent = (giver.totalSpent || 0) + payAmount;
    await giver.save();
  }

  res.json({
    success: true,
    application: await formatGiverApplication(application),
  });
});
