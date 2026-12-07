import {
  getQuote,
  listBookingsForUser,
  createBooking,
  confirmBooking,
  transitionBooking,
  addBookingReview,
} from '../services/bookingService.js';
import crypto from 'node:crypto';
import { HttpError } from '../middleware/errorHandler.js';
import { settleBookingReturn } from '../services/settlementService.js';

export async function quote(req, res, next) {
  try {
    res.json(await getQuote(req.query.equipment_id, req.query.start, req.query.end, req.query.type));
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    res.json(await listBookingsForUser(req.user));
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    res.status(201).json(await createBooking(req.user._id, req.body));
  } catch (err) {
    next(err);
  }
}

export async function confirm(req, res, next) {
  try {
    res.json(await confirmBooking(req.params.id, req.user._id));
  } catch (err) { next(err); }
}

export async function reject(req, res, next) {
  try {
    res.json(await transitionBooking(req.params.id, req.user._id, 'owner_id', 'requested', 'rejected'));
  } catch (err) { next(err); }
}

export async function cancel(req, res, next) {
  try {
    res.json(await transitionBooking(req.params.id, req.user._id, 'farmer_id', ['requested', 'confirmed'], 'cancelled'));
  } catch (err) { next(err); }
}

export async function pay(req, res, next) {
  try {
    const booking = await transitionBooking(req.params.id, req.user._id, 'farmer_id', 'confirmed', 'paid', {
      paid_at: new Date(),
      payment_ref: 'SIM-' + crypto.randomBytes(5).toString('hex').toUpperCase(),
    });
    res.json({ ...booking, payment: { mode: 'simulated', amount_collected: 0 } });
  } catch (err) { next(err); }
}

export async function handover(req, res, next) {
  try {
    const notes = String(req.body.notes || '').trim().slice(0, 1000);
    if (notes.length < 5) throw new HttpError(400, 'Record the machine condition at handover (min 5 characters)');
    res.json(await transitionBooking(req.params.id, req.user._id, 'owner_id', 'paid', 'in_use', { handover_notes: notes, handed_over_at: new Date() }));
  } catch (err) { next(err); }
}

export async function returnEquipment(req, res, next) {
  try {
    res.json(await settleBookingReturn(req.params.id, req.user._id, req.body));
  } catch (err) { next(err); }
}

export async function review(req, res, next) {
  try {
    res.json(await addBookingReview(req.params.id, req.user._id, req.body));
  } catch (err) { next(err); }
}
