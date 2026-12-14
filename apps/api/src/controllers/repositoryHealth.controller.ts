import { Request, Response } from 'express';
import { getRepositoryHealth } from '../services/repositoryHealthAggregation.service.js';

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

    const health = await getRepositoryHealth(repositoryId, userId);

    if (!health) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      health,
    });
} catch (error) {
  console.error('Repository health fetch failed:', error);

  res.status(500).json({
    success: false,
    message:
      error instanceof Error ? error.message : 'Unknown server error',
  });
}
};