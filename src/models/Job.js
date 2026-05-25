import mongoose from 'mongoose';
import { resolveJobCoordinates, getDistanceKm } from '../utils/indiaLocations.js';

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    categorySlug: { type: String, default: '' },
    description: { type: String, required: true },
    budget: { type: Number, required: true, min: 0 },
    duration: { type: String, required: true },
    location: { type: String, required: true },
    city: { type: String, default: '' },
    latitude: { type: Number },
    longitude: { type: Number },
    urgency: {
      type: String,
      enum: ['Urgent', 'High', 'Medium', 'Low'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Closed', 'Draft', 'Completed'],
      default: 'Open',
    },
    contactPhone: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    images: [{ type: String }],
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    applicantsCount: { type: Number, default: 0 },
    endDate: { type: Date },
  },
  { timestamps: true }
);

jobSchema.methods.toListJSON = function toListJSON(postedByUser, options = {}) {
  const postedAt = this.createdAt;
  const hoursAgo = Math.floor((Date.now() - postedAt.getTime()) / (1000 * 60 * 60));
  let postedDate = 'Just now';
  if (hoursAgo >= 24) postedDate = `${Math.floor(hoursAgo / 24)} day${hoursAgo >= 48 ? 's' : ''} ago`;
  else if (hoursAgo >= 1) postedDate = `${hoursAgo} hour${hoursAgo > 1 ? 's' : ''} ago`;

  const coords = resolveJobCoordinates(this);
  const result = {
    id: this._id.toString(),
    title: this.title,
    category: this.category,
    description: this.description,
    budget: this.budget,
    duration: this.duration,
    distance: null,
    postedBy: postedByUser?.fullName || 'Unknown',
    postedById: this.postedBy?.toString(),
    postedDate,
    applicants: this.applicantsCount,
    status: this.status,
    location: this.location,
    city: this.city || coords.city,
    rating: postedByUser?.rating || 4.5,
    urgency: this.urgency,
    latitude: coords.lat,
    longitude: coords.lng,
    createdAt: this.createdAt,
    endDate: this.endDate,
  };

  if (options.userLat != null && options.userLng != null) {
    result.distanceKm = getDistanceKm(
      { lat: Number(options.userLat), lng: Number(options.userLng) },
      { lat: coords.lat, lng: coords.lng }
    );
  }

  return result;
};

export const Job = mongoose.model('Job', jobSchema);
