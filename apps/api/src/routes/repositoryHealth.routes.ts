import { Router } from 'express';

import {
  fetchRepositoryHealth,
  fetchRepositoryHealthHistory,
} from '../controllers/repositoryHealth.controller.js';

import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get(
  '/:repositoryId',
  requireAuth,
  fetchRepositoryHealth
);

router.get(
  '/:repositoryId/history',
  requireAuth,
  fetchRepositoryHealthHistory
);

export default router;