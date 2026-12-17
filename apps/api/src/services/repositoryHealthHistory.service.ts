import mongoose from 'mongoose';

import Repository from '../models/Repository.js';
import RepositoryHealthHistory from '../models/RepositoryHealthHistory.js';

import type { RepositoryHealthResult } from './repositoryHealth.service.js';

export const saveRepositoryHealthSnapshot = async (
  repositoryId: string,
  userId: string,
  health: RepositoryHealthResult
) => {
  if (
    !mongoose.isValidObjectId(repositoryId) ||
    !mongoose.isValidObjectId(userId)
  ) {
    throw new Error('Invalid repository or user ID');
  }

  const repository = await Repository.findOne({
    _id: repositoryId,
    userId,
  }).select('_id');

  if (!repository) {
    throw new Error('Repository not found');
  }

  const now = new Date();

  const snapshotAt = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    )
  );

  const snapshot = await RepositoryHealthHistory.findOneAndUpdate(
    {
      repositoryId: repository._id,
      userId: repository.userId,
      snapshotAt,
    },
    {
      $set: {
        overallScore: health.overallScore,
        dimensions: health.dimensions,
        status: health.status,
        availableDimensions: health.availableDimensions,
        totalDimensions: health.totalDimensions,
        notApplicableDimensions:
          health.notApplicableDimensions ?? [],
      },
      $setOnInsert: {
        repositoryId: repository._id,
        userId: repository.userId,
        snapshotAt,
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return snapshot;
};

export const getRepositoryHealthHistory = async (
  repositoryId: string,
  userId: string,
  days: number
) => {
  if (
    !mongoose.isValidObjectId(repositoryId) ||
    !mongoose.isValidObjectId(userId)
  ) {
    throw new Error('Invalid repository or user ID');
  }

  if (![7, 30].includes(days)) {
    throw new Error('Days must be either 7 or 30');
  }

  const repository = await Repository.findOne({
    _id: repositoryId,
    userId,
  }).select('_id');

  if (!repository) {
    return null;
  }

  const now = new Date();

  const startDate = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    )
  );

  startDate.setUTCDate(
    startDate.getUTCDate() - (days - 1)
  );

  const history = await RepositoryHealthHistory.find({
    repositoryId: repository._id,
    userId: repository.userId,
    snapshotAt: {
      $gte: startDate,
    },
  })
    .sort({ snapshotAt: 1 })
    .select(
      'overallScore dimensions status availableDimensions totalDimensions notApplicableDimensions snapshotAt'
    )
    .lean();

  return {
    repositoryId: repository._id,
    period: `${days} days`,
    totalSnapshots: history.length,
    history,
  };
};
