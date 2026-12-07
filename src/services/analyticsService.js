import { User } from '../models/User.js';
import { Equipment } from '../models/Equipment.js';
import { Booking } from '../models/Booking.js';
import { Alert } from '../models/Alert.js';
import { HttpError } from '../middleware/errorHandler.js';
import { env } from '../config/env.js';

export async function getDashboardStats() {
  const [transactions, gmvAgg, eqCount, verifiedOwners, openAlerts, fleetByDistrict] = await Promise.all([
    Booking.countDocuments({ status: 'completed' }),
    Booking.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, gmv: { $sum: '$rent_total' }, rev: { $sum: '$platform_fee' } } },
    ]),
    Equipment.countDocuments({ status: { $in: ['available', 'active'] } }),
    User.countDocuments({ role: 'owner', verified: 1 }),
    Alert.countDocuments({ resolved: 0 }),
    User.aggregate([
      { $match: { role: 'owner', fleet_partner: 1 } },
      { $group: { _id: '$district', n: { $sum: 1 } } },
    ]),
  ]);

  const gmv = gmvAgg[0]?.gmv || 0;
  const platform_revenue = gmvAgg[0]?.rev || 0;
  const contribution = env.platformFee - env.variableCost;
  const contribution_margin_pct = env.platformFee > 0 ? Math.round((contribution / env.platformFee) * 100) : 0;

  return {
    transactions,
    gmv,
    platform_revenue,
    contribution_margin_pct,
    unit: { fee: env.platformFee, variable_cost: env.variableCost, contribution },
    equipment: eqCount,
    open_alerts: openAlerts,
    milestone: { target_owners: 30, verified_owners: verifiedOwners },
    fleet_partners: {
      target_per_district: 3,
      by_district: fleetByDistrict.map((d) => ({ district: d._id, n: d.n })),
    },
  };
}

export async function listUsers({ verified, role }) {
  const filter = {};
  if (verified !== undefined) filter.verified = Number(verified);
  if (role) filter.role = role;
  const list = await User.find(filter).sort({ created_at: -1 });
  return list.map((u) => u.toJSON());
}

export async function verifyUserAccount(userId, approve) {
  const u = await User.findById(userId);
  if (!u) throw new HttpError(404, 'User not found');
  u.verified = approve ? 1 : 0;
  await u.save();
  return u.toJSON();
}

export async function listAlerts() {
  const list = await Alert.find().sort({ created_at: -1 }).limit(50);
  return list.map((a) => a.toJSON());
}

export async function resolveAlertById(alertId) {
  const a = await Alert.findById(alertId);
  if (!a) throw new HttpError(404, 'Alert not found');
  a.resolved = 1;
  await a.save();
  return a.toJSON();
}

export async function assignFleetPartner(userId, monthlyPayout) {
  const u = await User.findById(userId);
  if (!u || u.role !== 'owner') throw new HttpError(404, 'Owner not found');
  u.fleet_partner = 1;
  u.monthly_payout = Number(monthlyPayout || 0);
  await u.save();
  return u.toJSON();
}
