import { Job } from '../models/Job.js';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { Application } from '../models/Application.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import {
  INDIA_CITIES,
  INDIA_CENTER,
  applyCoordinatesToJobData,
  resolveJobCoordinates,
  syncJobCoordinates,
  spreadDuplicateCoordinate,
  getDistanceKm,
  sortJobsByDistance,
} from '../utils/indiaLocations.js';

const formatJob = async (job) => {
  const poster = await User.findById(job.postedBy);
  return job.toListJSON(poster);
};

export const getJobs = asyncHandler(async (req, res) => {
  const { search, category, status = 'Open', lat, lng } = req.query;
  const filter = {};

  if (status && status !== 'all') filter.status = status;
  if (category) filter.categorySlug = category;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const filledJobIds = await Application.distinct('job', { status: 'Accepted' });
  if (filledJobIds.length > 0) {
    filter._id = { $nin: filledJobIds };
  }

  const userLat = lat != null && lat !== '' ? Number(lat) : null;
  const userLng = lng != null && lng !== '' ? Number(lng) : null;
  const hasUserLocation =
    userLat != null && userLng != null && !Number.isNaN(userLat) && !Number.isNaN(userLng);

  const jobs = await Job.find(filter).sort({ createdAt: -1 }).populate('postedBy', 'fullName rating');

  await Promise.all(jobs.map((job) => syncJobCoordinates(job)));

  const listOptions = hasUserLocation ? { userLat, userLng } : {};
  const formatted = await Promise.all(jobs.map((j) => j.toListJSON(j.postedBy, listOptions)));

  const jobsList = hasUserLocation
    ? sortJobsByDistance(formatted, userLat, userLng)
    : formatted;

  res.json({ success: true, jobs: jobsList, count: jobsList.length });
});

export const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate('postedBy', 'fullName rating email');
  if (!job) throw new ApiError(404, 'Job not found');

  res.json({ success: true, job: await formatJob(job) });
});

export const createJob = asyncHandler(async (req, res) => {
  if (req.user.role !== 'job-giver' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only job givers can post jobs');
  }

  const jobPayload = applyCoordinatesToJobData({ ...req.body });
  const job = await Job.create({
    ...jobPayload,
    postedBy: req.user._id,
    status: req.body.status || 'Open',
  });

  req.user.jobsPosted += 1;
  req.user.activeJobs += 1;
  await req.user.save();

  const category = await Category.findOne({ slug: job.categorySlug });
  if (category) {
    category.jobCount += 1;
    await category.save();
  }

  res.status(201).json({ success: true, job: await formatJob(job) });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');

  if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to update this job');
  }

  const updates = applyCoordinatesToJobData({ ...job.toObject(), ...req.body });
  Object.assign(job, updates);
  await job.save();

  res.json({ success: true, job: await formatJob(job) });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found');

  if (job.postedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this job');
  }

  await job.deleteOne();
  res.json({ success: true, message: 'Job deleted' });
});

export const getMyJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 });
  const formatted = await Promise.all(jobs.map((j) => formatJob(j)));

  res.json({
    success: true,
    jobs: formatted.map((j) => ({
      ...j,
      endDate: j.endDate ? new Date(j.endDate).toLocaleDateString() : 'TBD',
    })),
  });
});

export const saveJob = asyncHandler(async (req, res) => {
  const jobId = req.params.id;
  const job = await Job.findById(jobId);
  if (!job) throw new ApiError(404, 'Job not found');

  const saved = req.user.savedJobs.map((id) => id.toString());
  if (saved.includes(jobId)) {
    req.user.savedJobs = req.user.savedJobs.filter((id) => id.toString() !== jobId);
  } else {
    req.user.savedJobs.push(jobId);
  }
  await req.user.save();

  res.json({ success: true, saved: !saved.includes(jobId) });
});

export const getSavedJobs = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'savedJobs',
    populate: { path: 'postedBy', select: 'fullName rating' },
  });

  const jobs = await Promise.all(
    (user.savedJobs || []).map((j) => (j.postedBy ? j.toListJSON(j.postedBy) : formatJob(j)))
  );

  res.json({ success: true, jobs });
});

export const getIndiaCities = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    cities: INDIA_CITIES.map((c) => ({
      name: c.name,
      state: c.state,
      lat: c.lat,
      lng: c.lng,
    })),
    center: INDIA_CENTER,
  });
});

async function buildMapData(userLat = null, userLng = null) {
  const jobs = await Job.find({ status: 'Open' })
    .populate('postedBy', 'fullName')
    .sort({ createdAt: -1 });

  const hasUserLocation =
    userLat != null && userLng != null && !Number.isNaN(userLat) && !Number.isNaN(userLng);

  const markers = [];
  const locationSummary = {};
  const coordIndex = new Map();

  for (const job of jobs) {
    await syncJobCoordinates(job);
    const resolved = resolveJobCoordinates(job);
    const baseKey = `${resolved.lat.toFixed(5)},${resolved.lng.toFixed(5)}`;
    const duplicateIndex = coordIndex.get(baseKey) || 0;
    coordIndex.set(baseKey, duplicateIndex + 1);
    const { lat: markerLat, lng: markerLng } = spreadDuplicateCoordinate(
      resolved.lat,
      resolved.lng,
      duplicateIndex
    );

    const marker = {
      id: job._id.toString(),
      jobId: job._id.toString(),
      title: job.title,
      location: job.location,
      lat: markerLat,
      lng: markerLng,
      budget: job.budget,
      category: job.category,
      urgency: job.urgency,
      postedBy: job.postedBy?.fullName || 'Unknown',
      duration: job.duration,
    };

    if (hasUserLocation) {
      marker.distanceKm = getDistanceKm(
        { lat: userLat, lng: userLng },
        { lat: resolved.lat, lng: resolved.lng }
      );
    }

    markers.push(marker);

    const key = job.location;
    if (!locationSummary[key]) {
      locationSummary[key] = { name: job.location, lat: markerLat, lng: markerLng, jobs: 0 };
    }
    locationSummary[key].jobs += 1;
  }

  return { markers, locations: Object.values(locationSummary) };
}

/** Per-job markers for map (India), from job giver posted locations. */
export const getJobMapMarkers = asyncHandler(async (req, res) => {
  const userLat = req.query.lat != null && req.query.lat !== '' ? Number(req.query.lat) : null;
  const userLng = req.query.lng != null && req.query.lng !== '' ? Number(req.query.lng) : null;
  const { markers, locations } = await buildMapData(userLat, userLng);

  let center = INDIA_CENTER;
  if (
    userLat != null &&
    userLng != null &&
    !Number.isNaN(userLat) &&
    !Number.isNaN(userLng)
  ) {
    center = { lat: userLat, lng: userLng, zoom: 13 };
  }

  res.json({
    success: true,
    markers,
    locations,
    center,
    country: 'India',
  });
});

export const getLocations = asyncHandler(async (req, res) => {
  const userLat = req.query.lat != null && req.query.lat !== '' ? Number(req.query.lat) : null;
  const userLng = req.query.lng != null && req.query.lng !== '' ? Number(req.query.lng) : null;
  const { markers, locations } = await buildMapData(userLat, userLng);
  res.json({ success: true, locations, markers, center: INDIA_CENTER });
});
