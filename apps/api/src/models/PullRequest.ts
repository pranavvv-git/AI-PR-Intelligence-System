import mongoose, { Schema, Document } from 'mongoose';

type Severity = 'critical' | 'high' | 'medium' | 'low';
type ReviewStatus = 'complete' | 'partial';

interface ReviewFinding {
  severity: Severity;
  category: string;
  title: string;
  description: string;
  file: string;
  suggestion: string;
}

interface SecurityReviewFinding extends ReviewFinding {
  confidence: number;
  source: 'ai' | 'rule-based';
}

export interface IPullRequest extends Document {
  repositoryId: mongoose.Types.ObjectId;
  githubPrId: number;
  number: number;
  title: string;
  body?: string;

  state: 'open' | 'closed';
  merged: boolean;

  author: {
    login: string;
    avatarUrl?: string;
  };

  htmlUrl: string;
  headBranch: string;
  baseBranch: string;

  githubCreatedAt: Date;
  githubUpdatedAt: Date;
  githubClosedAt?: Date;
  githubMergedAt?: Date;

  githubContext?: {
    changedFiles: {
      filename: string;
      status: string;
      additions: number;
      deletions: number;
      changes: number;
    }[];

    reviewStatus: {
      totalCount: number;
      approvedCount: number;
      changesRequestedCount: number;
      pendingCount: number;
      commentCount: number;
    };

    checksStatus: {
      totalCount: number;
      passedCount: number;
      failedCount: number;
      pendingCount: number;
      status: 'success' | 'failure' | 'pending' | 'unknown';
    };

    mergeability: {
      state: 'mergeable' | 'conflicting' | 'unknown';
      mergeStateStatus: string;
    };

    syncedAt: Date;
  };

  aiReview?: {
    summary: string;
    qualityScore: number;
    riskLevel: Severity;
    findings: ReviewFinding[];
    reviewedAt: Date;

    reviewCoverage: {
      status: ReviewStatus;
      isComplete: boolean;
      totalFiles: number;
      reviewedFiles: number;
      skippedFiles: string[];
      totalChunks: number;
      reviewedChunks: number;
    };
  };

  securityReview?: {
    summary: string;
    status?: ReviewStatus;
    riskLevel: Severity;
    findings: SecurityReviewFinding[];
    analyzedAt: Date;
  };
}

const findingSchema = {
  severity: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low'],
  },
  category: String,
  title: String,
  description: String,
  file: String,
  suggestion: String,
};

const pullRequestSchema = new Schema<IPullRequest>(
  {
    repositoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
    },

    githubPrId: {
      type: Number,
      required: true,
    },

    number: {
      type: Number,
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    body: String,

    state: {
      type: String,
      enum: ['open', 'closed'],
      required: true,
    },

    merged: {
      type: Boolean,
      default: false,
    },

    author: {
      login: {
        type: String,
        required: true,
      },
      avatarUrl: String,
    },

    htmlUrl: {
      type: String,
      required: true,
    },

    headBranch: {
      type: String,
      required: true,
    },

    baseBranch: {
      type: String,
      required: true,
    },

    githubCreatedAt: {
      type: Date,
      required: true,
    },

    githubUpdatedAt: {
      type: Date,
      required: true,
    },

    githubClosedAt: Date,
    githubMergedAt: Date,

    githubContext: {
      changedFiles: [
        {
          filename: String,
          status: String,
          additions: Number,
          deletions: Number,
          changes: Number,
        },
      ],

      reviewStatus: {
        totalCount: Number,
        approvedCount: Number,
        changesRequestedCount: Number,
        pendingCount: Number,
        commentCount: Number,
      },

      checksStatus: {
        totalCount: Number,
        passedCount: Number,
        failedCount: Number,
        pendingCount: Number,

        status: {
          type: String,
          enum: ['success', 'failure', 'pending', 'unknown'],
        },
      },

      mergeability: {
        state: {
          type: String,
          enum: ['mergeable', 'conflicting', 'unknown'],
        },
        mergeStateStatus: String,
      },

      syncedAt: Date,
    },

    aiReview: {
      summary: String,

      qualityScore: {
        type: Number,
        min: 0,
        max: 100,
      },

      riskLevel: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
      },

      findings: [findingSchema],

      reviewedAt: Date,

      reviewCoverage: {
        status: {
          type: String,
          enum: ['complete', 'partial'],
          default: 'partial',
        },

        isComplete: {
          type: Boolean,
          default: false,
        },

        totalFiles: {
          type: Number,
          default: 0,
        },

        reviewedFiles: {
          type: Number,
          default: 0,
        },

        skippedFiles: {
          type: [String],
          default: [],
        },

        totalChunks: {
          type: Number,
          default: 0,
        },

        reviewedChunks: {
          type: Number,
          default: 0,
        },
      },
    },

    securityReview: {
      summary: String,

      status: {
        type: String,
        enum: ['complete', 'partial'],
      },

      riskLevel: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
      },

      findings: [
        {
          ...findingSchema,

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

      analyzedAt: Date,
    },
  },
  {
    timestamps: true,
  }
);

pullRequestSchema.index(
  {
    repositoryId: 1,
    githubPrId: 1,
  },
  {
    unique: true,
  }
);

const PullRequest = mongoose.model<IPullRequest>(
  'PullRequest',
  pullRequestSchema
);

export default PullRequest;
