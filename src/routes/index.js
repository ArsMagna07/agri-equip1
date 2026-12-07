import { Router } from 'express';
import authRoutes from './authRoutes.js';
import equipmentRoutes from './equipmentRoutes.js';
import bookingRoutes from './bookingRoutes.js';
import trackingRoutes from './trackingRoutes.js';
import adminRoutes from './adminRoutes.js';
import { quote } from '../controllers/bookingController.js';
import { Fpo } from '../models/Fpo.js';
import { DISTRICT_LIST, CATEGORIES } from '../utils/geo.js';

const router = Router();

router.get('/meta', async (_req, res, next) => {
  try {
    const fpos = await Fpo.find().sort({ name: 1 });
    res.json({
      districts: DISTRICT_LIST,
      categories: CATEGORIES,
      fpos: fpos.map((f) => f.toJSON()),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/quote', quote);

router.use('/auth', authRoutes);
router.use('/equipment', equipmentRoutes);
router.use('/bookings', bookingRoutes);
router.use('/tracking', trackingRoutes);
router.use('/admin', adminRoutes);

export default router;
