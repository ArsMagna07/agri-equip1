import { env } from '../config/env.js';

export function countDays(startStr, endStr) {
  const start = new Date(startStr + 'T00:00:00Z');
  const end = new Date(endStr + 'T00:00:00Z');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const diff = Math.round((end - start) / 86400000) + 1;
  return diff >= 1 ? diff : null;
}

export function calculateQuote(equipment, startStr, endStr) {
  const days = countDays(startStr, endStr);
  if (!days) return null;
  const rent_total = days * Number(equipment.rent_per_day || 0);
  const deposit = Number(equipment.deposit || 0);
  const platform_fee = env.platformFee;
  const total_due = rent_total + deposit + platform_fee;
  return { days, rent_total, deposit, platform_fee, total_due };
}

export function calculateBuyQuote(equipment) {
  const buy_price = Number(equipment.buy_price || 0);
  if (equipment.mode === 'rent' || buy_price <= 0) return null;
  const platform_fee = env.platformFee;
  return { order_type: 'buy', days: 0, buy_price, rent_total: buy_price, deposit: 0, platform_fee, total_due: buy_price + platform_fee };
}

export function calculateSettlement({ booking, rentPerDay, returnedOn, damageCharge = 0 }) {
  const scheduledEnd = new Date(booking.end_date + 'T00:00:00Z');
  const actualReturn = new Date(returnedOn + 'T00:00:00Z');
  const lateDays = Math.max(0, Math.round((actualReturn - scheduledEnd) / 86400000));
  const late_fee = Math.round(lateDays * Number(rentPerDay || 0) * env.lateFeeMultiplier);
  const damage_charge = Math.max(0, Number(damageCharge || 0));
  const deductions = late_fee + damage_charge;
  const deposit = Number(booking.deposit || 0);
  const deposit_refund = Math.max(0, deposit - deductions);
  const extra_due = Math.max(0, deductions - deposit);
  const owner_payout = Number(booking.rent_total || 0) + late_fee + damage_charge;
  return { lateDays, late_fee, damage_charge, deposit_refund, extra_due, owner_payout };
}
