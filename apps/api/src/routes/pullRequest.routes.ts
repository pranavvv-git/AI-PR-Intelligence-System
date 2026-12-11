import { Router } from 'express';

import {
  syncPullRequests,
  getPullRequests,
  getPullRequestCodeDiff,
  runPullRequestReview,
  runPullRequestSecurityAnalysis,
  getPullRequestReviewHistory,
  getPullRequestRisk,
  getPullRequestReadiness,
} from '../controllers/pullRequest.controller.js';

import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/:repositoryId/sync', requireAuth, syncPullRequests);

router.post(
  '/:repositoryId/:pullNumber/review',
  requireAuth,
  runPullRequestReview
);

router.post(
  '/:repositoryId/:pullNumber/security-analysis',
  requireAuth,
  runPullRequestSecurityAnalysis
);

router.get(
  '/:repositoryId/:pullNumber/diff',
  requireAuth,
  getPullRequestCodeDiff
);

router.get(
  '/:repositoryId/:pullNumber/history',
  requireAuth,
  getPullRequestReviewHistory
);

router.get(
  '/:repositoryId/:pullNumber/risk',
  requireAuth,
  getPullRequestRisk
);

router.get(
  '/:repositoryId/:pullNumber/readiness',
  requireAuth,
  getPullRequestReadiness
);

router.get('/:repositoryId', requireAuth, getPullRequests);

export default router;
