import { Equipment } from '../models/Equipment.js';
import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { HttpError } from '../middleware/errorHandler.js';
import { generateDeviceKey } from '../utils/crypto.js';
import { DISTRICTS, CATEGORIES } from '../utils/geo.js';

// 'active' is the legacy status name used by older documents already in Atlas.
export const AVAILABLE = ['available', 'active'];

export async function enrichEquipment(items) {
  const list = Array.isArray(items) ? items : [items];
  const ids = list.map((e) => e._id);

  const stats = await Booking.aggregate([
    { $match: { equipment_id: { $in: ids }, status: 'completed' } },
    {
      $group: {
        _id: '$equipment_id',
        completed_rentals: { $sum: 1 },
        avg_rating: { $avg: '$rating' },
      },
    },
  ]);
  const statMap = new Map(stats.map((s) => [String(s._id), s]));

  return list.map((doc) => {
    const obj = doc.toJSON ? doc.toJSON() : doc;
    const st = statMap.get(String(doc._id));
    return {
      ...obj,
      owner_name: doc.owner_id?.name || obj.owner_name || 'Verified Owner',
      owner_fleet_partner: doc.owner_id?.fleet_partner ?? 0,
      completed_rentals: st?.completed_rentals || 0,
      avg_rating: st?.avg_rating ? Number(st.avg_rating.toFixed(1)) : null,
    };
  });
}

export async function listEquipment({ q, district, category, tech, mode, sort = 'newest', max_price }) {
  const verifiedOwners = await User.find({ role: 'owner', verified: 1 }).distinct('_id');
  const filter = { status: { $in: AVAILABLE }, owner_id: { $in: verifiedOwners } };
  if (district) filter.district = district;
  if (category) filter.category = category;
  if (tech) filter.tech_level = tech;
  if (mode === 'rent') filter.mode = { $in: ['rent', 'both'] };
  if (mode === 'buy') filter.mode = { $in: ['buy', 'both'] };
  if (max_price && Number(max_price) > 0) {
    filter[mode === 'buy' ? 'buy_price' : 'rent_per_day'] = { $lte: Number(max_price) };
  }
  if (q) {
    const rx = String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: rx, $options: 'i' } },
      { description: { $regex: rx, $options: 'i' } },
    ];
  }

  const docs = await Equipment.find(filter).populate('owner_id', 'name fleet_partner').sort({ created_at: -1 }).limit(100);
  let enriched = await enrichEquipment(docs);
  const price = (e) => (mode === 'buy' || e.mode === 'buy' ? e.buy_price : e.rent_per_day) || 0;
  if (sort === 'rating') enriched.sort((a, b) => (b.avg_rating || 0) - (a.avg_rating || 0));
  else if (sort === 'price_asc') enriched.sort((a, b) => price(a) - price(b));
  else if (sort === 'price_desc') enriched.sort((a, b) => price(b) - price(a));
  return enriched;
}

export async function listOwnerEquipment(ownerId) {
  const docs = await Equipment.find({ owner_id: ownerId }).sort({ created_at: -1 });
  return docs.map((d) => d.toJSON());
}

export async function compareEquipment(idsParam) {
  const ids = [...new Set(String(idsParam || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean))].slice(0, 3);
  if (!ids.length) return [];
  if (ids.some((id) => !/^[a-f\d]{24}$/i.test(id))) {
    throw new HttpError(400, 'Invalid equipment id in comparison');
  }
  const docs = await Equipment.find({ _id: { $in: ids }, status: { $in: AVAILABLE } }).populate('owner_id', 'name fleet_partner');
  const items = await enrichEquipment(docs);
  const order = new Map(ids.map((id, index) => [id, index]));
  return items.sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)));
}

export async function getEquipmentDetail(id) {
  const doc = await Equipment.findById(id).populate('owner_id', 'name fleet_partner');
  if (!doc || doc.status === 'hidden') throw new HttpError(404, 'Equipment not found');
  const [enriched] = await enrichEquipment([doc]);

  const booked = await Booking.find({
    equipment_id: doc._id,
    status: { $in: ['confirmed', 'paid', 'in_use'] },
  }).select('start_date end_date -_id');

  const reviews = await Booking.find({
    equipment_id: doc._id,
    status: 'completed',
    rating: { $ne: null },
  })
    .populate('farmer_id', 'name')
    .select('rating review farmer_id created_at')
    .sort({ created_at: -1 });

  return {
    ...enriched,
    booked,
    reviews: reviews.map((r) => ({
      rating: r.rating,
      review: r.review,
      farmer_name: r.farmer_id?.name || 'Farmer',
    })),
  };
}

function parseListing(body, existing = {}) {
  const pick = (k, d) => (body[k] ?? existing[k] ?? d);
  const e = {
    title: String(pick('title', '')).trim().slice(0, 100),
    category: pick('category'),
    tech_level: pick('tech_level', 'basic'),
    description: String(pick('description', '')).slice(0, 1000),
    district: pick('district'),
    mode: pick('mode', 'rent'),
    rent_per_day: Math.round(Number(pick('rent_per_day', 0)) || 0),
    buy_price: body.buy_price === '' || body.buy_price == null ? Number(existing.buy_price || 0) : Math.round(Number(body.buy_price) || 0),
    deposit: Math.round(Number(pick('deposit', 0)) || 0),
    emoji: String(pick('emoji', '🚜')).slice(0, 8) || '🚜',
    serial_no: String(pick('serial_no', '')).slice(0, 60),
    gps_enabled: body.gps_enabled == null ? (existing.gps_enabled ? 1 : 0) : (body.gps_enabled ? 1 : 0),
    geo_radius_km: Number(pick('geo_radius_km', 50)),
  };
  const bad = (m) => { throw new HttpError(400, m); };
  if (e.title.length < 3) bad('Title is required');
  if (CATEGORIES && !CATEGORIES.includes(e.category)) bad('Invalid category');
  if (!['basic', 'advanced'].includes(e.tech_level)) bad('Tech level must be basic or advanced');
  if (!DISTRICTS[e.district]) bad('Invalid district');
  if (!['rent', 'buy', 'both'].includes(e.mode)) bad('Mode must be rent, buy or both');
  if (e.mode !== 'buy' && e.rent_per_day <= 0) bad('Daily rent must be greater than 0');
  if (e.mode !== 'rent' && e.buy_price <= 0) bad('Buy price must be greater than 0');
  if (e.deposit < 0) bad('Deposit cannot be negative');
  if (!(e.geo_radius_km > 0 && e.geo_radius_km <= 500)) bad('Geofence radius must be 1-500 km');
  return e;
}

export async function createEquipment(ownerId, payload) {
  const e = parseListing(payload);
  const [base_lat, base_lng] = DISTRICTS[e.district];
  const eq = await Equipment.create({
    owner_id: ownerId, ...e,
    device_key: e.gps_enabled ? generateDeviceKey() : null,
    base_lat, base_lng,
  });
  return eq.toJSON();
}

export async function updateEquipment(id, user, payload) {
  if (!/^[a-f\d]{24}$/i.test(String(id))) throw new HttpError(404, 'Equipment not found');
  const eq = await Equipment.findOne({ _id: id, owner_id: user._id });
  if (!eq) throw new HttpError(404, 'Equipment not found');
  const e = parseListing(payload, eq.toObject());
  const status = ['available', 'maintenance', 'hidden'].includes(payload.status) ? payload.status : (eq.status === 'active' ? 'available' : eq.status);
  const [base_lat, base_lng] = DISTRICTS[e.district];
  Object.assign(eq, e, { status, base_lat, base_lng });
  if (e.gps_enabled && !eq.device_key) eq.device_key = generateDeviceKey();
  await eq.save();
  return eq.toJSON();
}

export async function archiveEquipment(id, user) {
  if (!/^[a-f\d]{24}$/i.test(String(id))) throw new HttpError(404, 'Equipment not found');
  const eq = await Equipment.findById(id);
  if (!eq) throw new HttpError(404, 'Equipment not found');
  if (String(eq.owner_id) !== String(user._id) && user.role !== 'admin') {
    throw new HttpError(403, 'Forbidden');
  }
  const open = await Booking.exists({ equipment_id: eq._id, status: { $in: ['requested', 'confirmed', 'paid', 'in_use'] } });
  if (open) throw new HttpError(400, 'Cannot remove equipment with open bookings');
  eq.status = 'hidden';
  await eq.save();
  return { ok: true };
}
