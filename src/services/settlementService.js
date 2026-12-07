import { Equipment } from '../models/Equipment.js';
import { HttpError } from '../middleware/errorHandler.js';
import { calculateSettlement } from '../utils/pricing.js';
import { getAuthorizedBooking } from './bookingService.js';

export async function settleBookingReturn(bookingId, ownerId, { notes = '', returned_on, damage_charge = 0 }) {
  const b = await getAuthorizedBooking(bookingId, ownerId, 'owner_id');
  if (b.status !== 'in_use') throw new HttpError(400, 'Booking is not currently in use');

  if (b.order_type === 'buy') {
    b.status = 'completed';
    b.return_notes = notes;
    b.returned_on = returned_on || new Date().toISOString().slice(0, 10);
    b.late_fee = 0; b.damage_charge = 0; b.deposit_refund = 0; b.extra_due = 0;
    b.owner_payout = b.rent_total;
    await b.save();
    return b.toJSON();
  }

  const eq = await Equipment.findById(b.equipment_id);
  const actualReturn = returned_on || new Date().toISOString().slice(0, 10);
  const settlement = calculateSettlement({
    booking: b,
    rentPerDay: eq?.rent_per_day || 0,
    returnedOn: actualReturn,
    damageCharge: damage_charge,
  });

  b.status = 'completed';
  b.return_notes = notes;
  b.returned_on = actualReturn;
  b.late_fee = settlement.late_fee;
  b.damage_charge = settlement.damage_charge;
  b.deposit_refund = settlement.deposit_refund;
  b.extra_due = settlement.extra_due;
  b.owner_payout = settlement.owner_payout;
  await b.save();

  return b.toJSON();
}
