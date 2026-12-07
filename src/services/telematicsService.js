import { Equipment } from '../models/Equipment.js';
import { TrackingPing } from '../models/TrackingPing.js';
import { Alert } from '../models/Alert.js';
import { HttpError } from '../middleware/errorHandler.js';
import { haversineKm } from '../utils/geo.js';

export async function getEquipmentTracking(equipmentId, user) {
  const eq = await Equipment.findById(equipmentId);
  if (!eq) throw new HttpError(404, 'Equipment not found');
  const isOwnerOrAdmin = String(eq.owner_id) === String(user._id) || user.role === 'admin';
  const pings = await TrackingPing.find({ equipment_id: eq._id }).sort({ created_at: -1 }).limit(30);

  return {
    equipment: {
      id: eq.id,
      title: eq.title,
      radius_km: eq.radius_km,
      base: [eq.base_lat, eq.base_lng],
    },
    device_key: isOwnerOrAdmin ? eq.device_key : null,
    pings: pings.map((p) => p.toJSON()),
  };
}

export async function recordGpsPing(equipmentId, deviceKey, { lat, lng }) {
  const eq = await Equipment.findById(equipmentId);
  if (!eq || !eq.device_key || deviceKey !== eq.device_key) {
    throw new HttpError(401, 'Invalid device key');
  }
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (Number.isNaN(numLat) || Number.isNaN(numLng)) throw new HttpError(400, 'Invalid coordinates');

  await TrackingPing.create({ equipment_id: eq._id, lat: numLat, lng: numLng });
  const dist = haversineKm(eq.base_lat, eq.base_lng, numLat, numLng);
  let alertRaised = false;

  if (dist > eq.radius_km) {
    // Deduplicate: only raise a new geofence alert if there isn't already an open one for this machine
    const existingOpen = await Alert.findOne({ equipment_id: eq._id, type: 'geofence', resolved: 0 });
    if (!existingOpen) {
      await Alert.create({
        equipment_id: eq._id,
        type: 'geofence',
        message: `${eq.title} moved ${dist.toFixed(1)} km outside ${eq.radius_km} km geofence`,
      });
      alertRaised = true;
    }
  }

  return { ok: true, distance_km: Number(dist.toFixed(2)), alert_raised: alertRaised };
}
