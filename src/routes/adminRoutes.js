import { Router } from 'express';
import { stats, users, verifyUser, alerts, resolveAlert, makeFleetPartner } from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));
router.get('/stats', stats);
router.get('/users', users);
router.post('/users/:id/verify', verifyUser);
router.get('/alerts', alerts);
router.post('/alerts/:id/resolve', resolveAlert);
router.post('/fleet-partners', makeFleetPartner);

export default router;
