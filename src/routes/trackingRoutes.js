import { Router } from 'express';
import { getTracking, ping } from '../controllers/trackingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/:id', requireAuth, getTracking);
router.post('/:id/ping', ping);

export default router;
