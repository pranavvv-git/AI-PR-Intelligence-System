import mongoose, { Schema, Document } from 'mongoose';

type Severity = 'critical' | 'high' | 'medium' | 'low';
type ReviewStatus = 'complete' | 'partial';

export interface IReviewHistory extends Document {
  pullRequestId: mongoose.Types.ObjectId;
  reviewType: 'ai' | 'security';

  summary: string;
  riskLevel: Severity;

  qualityScore?: number;

  reviewCoverage?: {
    status: ReviewStatus;
    isComplete: boolean;
    totalFiles: number;
    reviewedFiles: number;
    skippedFiles: string[];
    totalChunks: number;
    reviewedChunks: number;
  };

  securityStatus?: ReviewStatus;

  findings: {
    severity: Severity;
    category: string;
    title: string;
    description: string;
    file: string;
    suggestion: string;
    confidence?: number;
    source?: 'ai' | 'rule-based';
  }[];

  reviewedAt: Date;
}

const reviewHistorySchema = new Schema<IReviewHistory>(
  {
    pullRequestId: {
      type: Schema.Types.ObjectId,
      ref: 'PullRequest',
      required: true,
      index: true,
    },

    reviewType: {
      type: String,
      enum: ['ai', 'security'],
      required: true,
    },

    summary: {
      type: String,
      required: true,
    },

    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      required: true,
    },

    qualityScore: {
      type: Number,
      min: 0,
      max: 100,
    },

    reviewCoverage: {
      status: {
        type: String,
        enum: ['complete', 'partial'],
      },

      isComplete: Boolean,
      totalFiles: Number,
      reviewedFiles: Number,
      skippedFiles: [String],
      totalChunks: Number,
      reviewedChunks: Number,
    },

    securityStatus: {
      type: String,
      enum: ['complete', 'partial'],
    },

    findings: [
      {
        severity: {
          type: String,
          enum: ['critical', 'high', 'medium', 'low'],
          required: true,
        },

        category: {
          type: String,
          required: true,
        },

        title: {
          type: String,
          required: true,
        },

        description: {
          type: String,
          required: true,
        },

        file: {
          type: String,
          required: true,
        },

        suggestion: {
          type: String,
          required: true,
        },

        confidence: {
          type: Number,
          min: 0,
          max: 1,
        },

        source: {
          type: String,
          enum: ['ai', 'rule-based'],
        },
      },
    ],

    reviewedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

reviewHistorySchema.index({
  pullRequestId: 1,
  reviewType: 1,
  reviewedAt: -1,
});

const ReviewHistory = mongoose.model<IReviewHistory>(
  'ReviewHistory',
  reviewHistorySchema
);

export default ReviewHistory;
