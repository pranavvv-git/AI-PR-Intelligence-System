import { Router } from 'express';
import {
  startGitHubAuth,
  githubCallback,
} from '../controllers/auth.controller.js';

const router = Router();

router.get('/github', startGitHubAuth);
router.get('/github/callback', githubCallback);

export default router;