import { Router } from 'express';
import {
  syncRepositories,
  getRepositories,
} from '../controllers/repository.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/sync', requireAuth, syncRepositories);
router.get('/', requireAuth, getRepositories);

export default router;
