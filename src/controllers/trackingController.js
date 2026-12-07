import { getEquipmentTracking, recordGpsPing } from '../services/telematicsService.js';

export async function getTracking(req, res, next) {
  try {
    res.json(await getEquipmentTracking(req.params.id, req.user));
  } catch (err) {
    next(err);
  }
}

export async function ping(req, res, next) {
  try {
    res.json(await recordGpsPing(req.params.id, req.headers['x-device-key'], req.body));
  } catch (err) {
    next(err);
  }
}
