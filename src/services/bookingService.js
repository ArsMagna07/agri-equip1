import { Booking } from '../models/Booking.js';
import { Equipment } from '../models/Equipment.js';
import { HttpError } from '../middleware/errorHandler.js';
import { calculateQuote, calculateBuyQuote } from '../utils/pricing.js';
import { AVAILABLE } from './equipmentService.js';

const today = () => new Date().toISOString().slice(0, 10);
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && !Number.isNaN(new Date(d + 'T00:00:00Z').getTime());

export async function getQuote(equipmentId, start, end, type = 'rent') {
  const eq = await Equipment.findById(equipmentId);
  if (!eq || !AVAILABLE.includes(eq.status)) throw new HttpError(404, 'Equipment not found');
  if (type === 'buy') {
    const bq = calculateBuyQuote(eq);
    if (!bq) throw new HttpError(400, 'This machine is for rent only');
    return bq;
  }
  if (eq.mode === 'buy') throw new HttpError(400, 'This machine is for sale only');
  const q = calculateQuote(eq, start, end);
  if (!q) throw new HttpError(400, 'Invalid date range');
  return q;
}

export async function listBookingsForUser(user) {
  const filter = user.role === 'owner' ? { owner_id: user._id } : { farmer_id: user._id };
  const bookings = await Booking.find(filter)
    .populate('equipment_id', 'title emoji gps_enabled district mode buy_price')
    .populate('farmer_id', 'name phone')
    .populate('owner_id', 'name phone')
    .sort({ created_at: -1 });

  return bookings.map((b) => ({
    ...b.toJSON(),
    equipment_title: b.equipment_id?.title,
    equipment_id: b.equipment_id?._id ? String(b.equipment_id._id) : String(b.equipment_id),
    emoji: b.equipment_id?.emoji || '🚜',
    gps_enabled: b.equipment_id?.gps_enabled || 0,
    district: b.equipment_id?.district,
    equipment_mode: b.equipment_id?.mode,
    buy_price: b.equipment_id?.buy_price,
    farmer_name: b.farmer_id?.name,
    farmer_phone: b.farmer_id?.phone,
    owner_name: b.owner_id?.name,
    owner_phone: b.owner_id?.phone,
  }));
}

export async function createBooking(farmerId, { equipment_id, order_type = 'rent', start_date, end_date, fulfilment = 'pickup' }) {
  if (!/^[a-f\d]{24}$/i.test(String(equipment_id || ''))) throw new HttpError(404, 'Equipment not found');
  const eq = await Equipment.findById(equipment_id);
  if (!eq || !AVAILABLE.includes(eq.status)) throw new HttpError(404, 'Equipment not found');
  const mode = fulfilment === 'delivery' ? 'delivery' : 'pickup';

  if (order_type === 'buy') {
    const bq = calculateBuyQuote(eq);
    if (!bq) throw new HttpError(400, 'This machine is for rent only');
    if (String(eq.owner_id) === String(farmerId)) throw new HttpError(400, 'You cannot buy your own equipment');
    const startDate = start_date || today();
    if (!isDate(startDate)) throw new HttpError(400, 'Dates must be YYYY-MM-DD');
    if (startDate < today()) throw new HttpError(400, 'Preferred date cannot be in the past');
    const booking = await Booking.create({
      equipment_id: eq._id, farmer_id: farmerId, owner_id: eq.owner_id, order_type: 'buy',
      start_date: startDate, end_date: startDate, days: 0, fulfilment: mode,
      rent_total: bq.buy_price, deposit: 0, platform_fee: bq.platform_fee,
    });
    return booking.toJSON();
  }

  if (eq.mode === 'buy') throw new HttpError(400, 'This machine is for sale only - switch to Buy option');
  if (String(eq.owner_id) === String(farmerId)) throw new HttpError(400, 'Cannot book your own machine');

  const q = calculateQuote(eq, start_date, end_date);
  if (!q) throw new HttpError(400, 'Invalid start or end date');

  const overlap = await Booking.findOne({
    equipment_id: eq._id,
    order_type: { $ne: 'buy' },
    status: { $in: ['confirmed', 'paid', 'in_use'] },
    start_date: { $lte: end_date },
    end_date: { $gte: start_date },
  });
  if (overlap) throw new HttpError(409, 'Those dates are already booked');

  const booking = await Booking.create({
    equipment_id: eq._id, farmer_id: farmerId, owner_id: eq.owner_id, order_type: 'rent',
    start_date, end_date, days: q.days, fulfilment: mode,
    rent_total: q.rent_total, deposit: q.deposit, platform_fee: q.platform_fee,
  });
  return booking.toJSON();
}

export async function getAuthorizedBooking(id, userId, roleField) {
  const b = await Booking.findById(id);
  if (!b) throw new HttpError(404, 'Booking not found');
  if (String(b[roleField]) !== String(userId)) throw new HttpError(403, 'Forbidden');
  return b;
}

export async function transitionBooking(id, userId, roleField, allowedFrom, nextStatus, extraFields = {}) {
  const b = await getAuthorizedBooking(id, userId, roleField);
  const allowed = Array.isArray(allowedFrom) ? allowedFrom : [allowedFrom];
  if (!allowed.includes(b.status)) {
    throw new HttpError(400, `Cannot transition booking from ${b.status} to ${nextStatus}`);
  }

  // Use a conditional update so two simultaneous actions cannot both move the
  // same booking out of its current state.
  const updated = await Booking.findOneAndUpdate(
    { _id: b._id, [roleField]: userId, status: { $in: allowed } },
    { $set: { status: nextStatus, ...extraFields } },
    { new: true, runValidators: true }
  );
  if (!updated) throw new HttpError(409, 'Booking changed before this action completed. Refresh and try again.');
  return updated.toJSON();
}

export async function confirmBooking(id, ownerId) {
  const booking = await getAuthorizedBooking(id, ownerId, 'owner_id');
  if (booking.status !== 'requested') {
    throw new HttpError(400, `Cannot confirm a booking from ${booking.status}`);
  }

  const conflict = booking.order_type === 'buy' ? null : await Booking.findOne({
    _id: { $ne: booking._id },
    order_type: { $ne: 'buy' },
    equipment_id: booking.equipment_id,
    status: { $in: ['confirmed', 'paid', 'in_use'] },
    start_date: { $lte: booking.end_date },
    end_date: { $gte: booking.start_date },
  }).select('_id');
  if (conflict) throw new HttpError(409, 'Machine is already booked for those dates');

  return transitionBooking(id, ownerId, 'owner_id', 'requested', 'confirmed');
}

export async function addBookingReview(id, farmerId, { rating, review = '' }) {
  const b = await getAuthorizedBooking(id, farmerId, 'farmer_id');
  if (b.status !== 'completed') throw new HttpError(400, 'Can only review completed bookings');
  const numRating = Number(rating);
  if (!numRating || numRating < 1 || numRating > 5) throw new HttpError(400, 'Rating must be between 1 and 5');
  b.rating = numRating;
  b.review = review;
  await b.save();
  return b.toJSON();
}
