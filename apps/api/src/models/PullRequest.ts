
import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  pullRequestId: mongoose.Types.ObjectId;
  overallRisk: 'low' | 'medium' | 'high' | 'critical';
  summary: string;
  findings: {
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    category: 'security' | 'performance' | 'bug' | 'maintainability';
    filePath?: string;
    lineNumber?: number;
    suggestion?: string;
  }[];
  testRecommendations: string[];
  status: 'pending' | 'completed' | 'failed';
}

const reviewSchema = new Schema<IReview>(
  {
    pullRequestId: {
      type: Schema.Types.ObjectId,
      ref: 'PullRequest',
      required: true,
    },
    overallRisk: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low',
    },
    summary: {
      type: String,
      required: true,
    },
    findings: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        severity: {
          type: String,
          enum: ['low', 'medium', 'high', 'critical'],
          required: true,
        },
        category: {
          type: String,
          enum: ['security', 'performance', 'bug', 'maintainability'],
          required: true,
        },
        filePath: String,
        lineNumber: Number,
        suggestion: String,
      },
    ],
    testRecommendations: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

const Review = mongoose.model<IReview>('Review', reviewSchema);

export default Review;
