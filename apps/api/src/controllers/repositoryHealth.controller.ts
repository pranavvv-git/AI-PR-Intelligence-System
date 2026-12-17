import { Request, Response } from 'express';

import {
  getRepositoryHealth,
} from '../services/repositoryHealthAggregation.service.js';

import {
  saveRepositoryHealthSnapshot,
  getRepositoryHealthHistory,
} from '../services/repositoryHealthHistory.service.js';

export const fetchRepositoryHealth = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const repositoryId = req.params.repositoryId;
    const userId = req.session.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    if (typeof repositoryId !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Invalid repository ID',
      });
      return;
    }

    const health = await getRepositoryHealth(
      repositoryId,
      userId
    );

    if (!health) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    await saveRepositoryHealthSnapshot(
      repositoryId,
      userId,
      {
        overallScore: health.overallScore,
        status: health.status,
        dimensions: health.dimensions,
        availableDimensions: health.availableDimensions,
        totalDimensions: health.totalDimensions,
        notApplicableDimensions: health.notApplicableDimensions,
      }
    );

    res.status(200).json({
      success: true,
      health,
    });
  } catch (error) {
    console.error('Repository health fetch failed:', error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : 'Unknown server error',
    });
  }
};

export const fetchRepositoryHealthHistory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const repositoryId = req.params.repositoryId;
    const userId = req.session.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    if (typeof repositoryId !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Invalid repository ID',
      });
      return;
    }

    const daysParam = req.query.days;
    const days = daysParam === undefined
      ? 7
      : Number(daysParam);

    if (![7, 30].includes(days)) {
      res.status(400).json({
        success: false,
        message: 'Days must be either 7 or 30',
      });
      return;
    }

    const history = await getRepositoryHealthHistory(
      repositoryId,
      userId,
      days
    );

    if (!history) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      ...history,
    });
  } catch (error) {
    console.error(
      'Repository health history fetch failed:',
      error
    );

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : 'Unknown server error',
    });
  }
};