import { Router } from 'express';
import { fetchRepositoryHealth } from '../controllers/repositoryHealth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/:repositoryId', requireAuth, fetchRepositoryHealth);

export default router;
