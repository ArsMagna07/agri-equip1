import { Router } from 'express';
import { register, login, me, updateLanguage } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { loginRateLimit } from '../middleware/rateLimit.js';

const router = Router();
router.post('/register', register);
router.post('/login', loginRateLimit(), login);
router.get('/me', requireAuth, me);
router.put('/language', requireAuth, updateLanguage);

export default router;
