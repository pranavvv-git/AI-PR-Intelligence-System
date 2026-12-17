import mongoose, { Schema, Document } from 'mongoose';

type Dimension =
  | 'codeQuality'
  | 'prActivity'
  | 'security'
  | 'maintenance';

export interface IRepositoryHealthHistory extends Document {
  repositoryId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;

  overallScore: number | null;

  dimensions: {
    codeQuality: number | null;
    prActivity: number | null;
    security: number | null;
    maintenance: number | null;
  };

  status: 'complete' | 'partial' | 'insufficient_data';

  availableDimensions: number;
  totalDimensions: number;
  notApplicableDimensions: Dimension[];

  snapshotAt: Date;
}

const repositoryHealthHistorySchema =
  new Schema<IRepositoryHealthHistory>(
    {
      repositoryId: {
        type: Schema.Types.ObjectId,
        ref: 'Repository',
        required: true,
      },

      userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },

      overallScore: {
        type: Number,
        min: 0,
        max: 100,
        default: null,
      },

      dimensions: {
        codeQuality: {
          type: Number,
          min: 0,
          max: 100,
          default: null,
        },

        prActivity: {
          type: Number,
          min: 0,
          max: 100,
          default: null,
        },

        security: {
          type: Number,
          min: 0,
          max: 100,
          default: null,
        },

        maintenance: {
          type: Number,
          min: 0,
          max: 100,
          default: null,
        },
      },

      status: {
        type: String,
        enum: ['complete', 'partial', 'insufficient_data'],
        required: true,
      },

      availableDimensions: {
        type: Number,
        required: true,
        min: 0,
        max: 4,
      },

      totalDimensions: {
        type: Number,
        required: true,
        min: 0,
        max: 4,
        default: 4,
      },

      notApplicableDimensions: {
        type: [
          {
            type: String,
            enum: [
              'codeQuality',
              'prActivity',
              'security',
              'maintenance',
            ],
          },
        ],
        default: [],
      },

      snapshotAt: {
        type: Date,
        required: true,
        default: Date.now,
      },
    },
    {
      timestamps: true,
    }
  );

repositoryHealthHistorySchema.index({
  repositoryId: 1,
  snapshotAt: -1,
});

repositoryHealthHistorySchema.index({
  userId: 1,
  repositoryId: 1,
  snapshotAt: -1,
});

repositoryHealthHistorySchema.index(
  {
    repositoryId: 1,
    userId: 1,
    snapshotAt: 1,
  },
  {
    unique: true,
    name: 'unique_daily_repository_health_snapshot',
  }
);

const RepositoryHealthHistory =
  mongoose.model<IRepositoryHealthHistory>(
    'RepositoryHealthHistory',
    repositoryHealthHistorySchema
  );

export default RepositoryHealthHistory;
