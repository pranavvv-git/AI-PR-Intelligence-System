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
}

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
      login: { type: String, required: true },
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
