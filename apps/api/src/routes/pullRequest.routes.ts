import { Router } from 'express';
import {
  syncPullRequests,
  getPullRequests,
  getPullRequestCodeDiff,
} from '../controllers/pullRequest.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/:repositoryId/sync', requireAuth, syncPullRequests);
router.get('/:repositoryId/:pullNumber/diff', requireAuth, getPullRequestCodeDiff);
router.get('/:repositoryId', requireAuth, getPullRequests);

export default router;
