import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    jobGiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    proposalText: { type: String, default: '' },
    budget: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'New', 'Viewed', 'Declined', 'Completed'],
      default: 'Pending',
    },
    giverRating: { type: Number, min: 1, max: 5 },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

export const Application = mongoose.model('Application', applicationSchema);
