import mongoose, { Schema, Document } from 'mongoose';

export interface IRepository extends Document {
  userId: mongoose.Types.ObjectId;
  githubRepoId: number;
  name: string;
  fullName: string;
  description?: string;
  htmlUrl: string;
  defaultBranch: string;
  isPrivate: boolean;
}

const repositorySchema = new Schema<IRepository>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    githubRepoId: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    fullName: { type: String, required: true },
    description: String,
    htmlUrl: { type: String, required: true },
    defaultBranch: { type: String, default: 'main' },
    isPrivate: { type: Boolean, default: false },
  },
  { timestamps: true }
);

repositorySchema.index(
  { userId: 1, githubRepoId: 1 },
  { unique: true }
);

const Repository = mongoose.model<IRepository>(
  'Repository',
  repositorySchema
);

export default Repository;