import { Router } from 'express';
import { list, mine, compare, getOne, create, update, remove } from '../controllers/equipmentController.js';
import { requireAuth, requireVerified, requireRole } from '../middleware/auth.js';

const router = Router();
router.get('/', list);
router.get('/mine', requireAuth, requireRole('owner'), mine);
router.get('/compare', compare);
router.get('/:id', getOne);
router.post('/', requireAuth, requireVerified, requireRole('owner'), create);
router.put('/:id', requireAuth, requireRole('owner'), update);
router.delete('/:id', requireAuth, remove);

export default router;
