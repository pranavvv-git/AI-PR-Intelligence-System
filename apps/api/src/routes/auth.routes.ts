import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  startGitHubAuth,
  githubCallback,
  getCurrentUser,
} from '../controllers/auth.controller.js';

const router = Router();

router.get('/github', startGitHubAuth);
router.get('/github/callback', githubCallback);
router.get('/me', requireAuth, getCurrentUser);

export default router;