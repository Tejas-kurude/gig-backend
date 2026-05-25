import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ['job-seeker', 'job-giver', 'admin'],
      default: null,
    },
    avatar: { type: String, default: '👤' },
    title: { type: String, default: '' },
    bio: { type: String, default: '' },
    skills: [{ type: String }],
    phone: { type: String, default: '' },
    websiteUrl: { type: String, default: '' },
    description: { type: String, default: '' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0 },
    completedJobs: { type: Number, default: 0 },
    earnings: { type: Number, default: 0 },
    jobsPosted: { type: Number, default: 0 },
    activeJobs: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    profileViews: { type: Number, default: 0 },
    isEmailVerified: { type: Boolean, default: true },
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    name: this.fullName,
    email: this.email,
    role: this.role,
    avatar: this.avatar,
    title: this.title,
    bio: this.bio,
    skills: this.skills,
    phone: this.phone,
    websiteUrl: this.websiteUrl,
    description: this.description,
    rating: this.rating,
    reviews: this.reviewsCount,
    reviewsCount: this.reviewsCount,
    completedJobs: this.completedJobs,
    earnings: this.earnings,
    jobsPosted: this.jobsPosted,
    activeJobs: this.activeJobs,
    totalSpent: this.totalSpent,
    profileViews: this.profileViews,
    isEmailVerified: this.isEmailVerified,
    joinedDate: this.createdAt,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
