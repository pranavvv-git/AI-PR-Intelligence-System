import mongoose, { Schema, Document } from 'mongoose';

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

  aiReview?: {
    summary: string;
    qualityScore: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    findings: {
      severity: 'critical' | 'high' | 'medium' | 'low';
      category: 'bug' | 'security' | 'performance' | 'quality';
      title: string;
      description: string;
      file: string;
      suggestion: string;
    }[];
    reviewedAt: Date;
  };

  securityReview?: {
    summary: string;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    findings: {
      severity: 'critical' | 'high' | 'medium' | 'low';
      category:
      | 'sensitive_data'
      | 'configuration'
      | 'injection'
      | 'authentication'
      | 'authorization'
      | 'input_validation'
      | 'cryptography'
      | 'other';
      title: string;
      description: string;
      file: string;
      suggestion: string;
      confidence: number;
      source: 'ai' | 'rule-based';
    }[];
    analyzedAt: Date;
  };
}

const pullRequestSchema = new Schema<IPullRequest>(
  {
    repositoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
    },
    githubPrId: { type: Number, required: true },
    number: { type: Number, required: true },
    title: { type: String, required: true },
    body: String,
    state: {
      type: String,
      enum: ['open', 'closed'],
      required: true,
    },
    merged: { type: Boolean, default: false },
    author: {
      login: { type: String, required: true },
      avatarUrl: String,
    },
    htmlUrl: { type: String, required: true },
    headBranch: { type: String, required: true },
    baseBranch: { type: String, required: true },
    githubCreatedAt: { type: Date, required: true },
    githubUpdatedAt: { type: Date, required: true },
    githubClosedAt: Date,
    githubMergedAt: Date,

    aiReview: {
      summary: String,
      qualityScore: { type: Number, min: 0, max: 100 },
      riskLevel: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
      },
      findings: [
        {
          severity: {
            type: String,
            enum: ['critical', 'high', 'medium', 'low'],
          },
          category: {
            type: String,
            enum: ['bug', 'security', 'performance', 'quality'],
          },
          title: String,
          description: String,
          file: String,
          suggestion: String,
        },
      ],
      reviewedAt: Date,
    },

    securityReview: {
      summary: String,
      riskLevel: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
      },
      findings: [
        {
          severity: {
            type: String,
            enum: ['critical', 'high', 'medium', 'low'],
          },
          category: {
            type: String,
            enum: [
              'sensitive_data',
              'configuration',
              'injection',
              'authentication',
              'authorization',
              'input_validation',
              'cryptography',
              'other',
            ],
          },
          title: String,
          description: String,
          file: String,
          suggestion: String,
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
  { timestamps: true }
);

pullRequestSchema.index(
  { repositoryId: 1, githubPrId: 1 },
  { unique: true }
);

const PullRequest = mongoose.model<IPullRequest>(
  'PullRequest',
  pullRequestSchema
);

export default PullRequest;
