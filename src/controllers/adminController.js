import {
  getDashboardStats,
  listUsers,
  verifyUserAccount,
  listAlerts,
  resolveAlertById,
  assignFleetPartner,
} from '../services/analyticsService.js';

export async function stats(_req, res, next) {
  try {
    res.json(await getDashboardStats());
  } catch (err) {
    next(err);
  }
}

export async function users(req, res, next) {
  try {
    res.json(await listUsers(req.query));
  } catch (err) {
    next(err);
  }
}

export async function verifyUser(req, res, next) {
  try {
    res.json(await verifyUserAccount(req.params.id, req.body.approve));
  } catch (err) {
    next(err);
  }
}

export async function alerts(_req, res, next) {
  try {
    res.json(await listAlerts());
  } catch (err) {
    next(err);
  }
}

export async function resolveAlert(req, res, next) {
  try {
    res.json(await resolveAlertById(req.params.id));
  } catch (err) {
    next(err);
  }
}

export async function makeFleetPartner(req, res, next) {
  try {
    res.json(await assignFleetPartner(req.body.user_id, req.body.monthly_payout));
  } catch (err) {
    next(err);
  }
}
