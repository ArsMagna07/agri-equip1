import { Router } from 'express';
import {
  list, create, confirm, reject, cancel, pay, handover, returnEquipment, review,
} from '../controllers/bookingController.js';
import { requireAuth, requireVerified, requireRole } from '../middleware/auth.js';

const router = Router();
router.get('/', requireAuth, list);
router.post('/', requireAuth, requireVerified, requireRole('farmer'), create);
router.post('/:id/confirm', requireAuth, requireRole('owner'), confirm);
router.post('/:id/reject', requireAuth, requireRole('owner'), reject);
router.post('/:id/cancel', requireAuth, requireRole('farmer'), cancel);
router.post('/:id/pay', requireAuth, requireRole('farmer'), pay);
router.post('/:id/handover', requireAuth, requireRole('owner'), handover);
router.post('/:id/return', requireAuth, requireRole('owner'), returnEquipment);
router.post('/:id/review', requireAuth, requireRole('farmer'), review);

export default router;
