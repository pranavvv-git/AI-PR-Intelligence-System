import mongoose, { Schema, Document } from 'mongoose';

interface IEncryptedToken {
  encryptedData: string;
  iv: string;
  authTag: string;
}

export interface IUser extends Document {
  githubId: string;
  username: string;
  email?: string;
  avatarUrl?: string;

  githubAccessToken?: IEncryptedToken;
  githubRefreshToken?: IEncryptedToken;

  accessTokenExpiresAt?: Date;
  refreshTokenExpiresAt?: Date;
}

const encryptedTokenSchema = new Schema<IEncryptedToken>(
  {
    encryptedData: { type: String, required: true, select: false },
    iv: { type: String, required: true, select: false },
    authTag: { type: String, required: true, select: false },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    githubId: { type: String, required: true, unique: true },
    username: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    avatarUrl: String,

    githubAccessToken: {
      type: encryptedTokenSchema,
      select: false,
    },

    githubRefreshToken: {
      type: encryptedTokenSchema,
      select: false,
    },

    accessTokenExpiresAt: Date,
    refreshTokenExpiresAt: Date,
  },
  { timestamps: true }
);

const User = mongoose.model<IUser>('User', userSchema);

export default User;