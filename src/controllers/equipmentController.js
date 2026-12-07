import {
  listEquipment,
  listOwnerEquipment,
  compareEquipment,
  getEquipmentDetail,
  createEquipment,
  updateEquipment,
  archiveEquipment,
} from '../services/equipmentService.js';

export async function list(req, res, next) {
  try {
    res.json(await listEquipment(req.query));
  } catch (err) {
    next(err);
  }
}

export async function mine(req, res, next) {
  try {
    res.json(await listOwnerEquipment(req.user._id));
  } catch (err) {
    next(err);
  }
}

export async function compare(req, res, next) {
  try {
    res.json(await compareEquipment(req.query.ids));
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    res.json(await getEquipmentDetail(req.params.id));
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    res.status(201).json(await createEquipment(req.user._id, req.body));
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    res.json(await archiveEquipment(req.params.id, req.user));
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    res.json(await updateEquipment(req.params.id, req.user, req.body));
  } catch (err) {
    next(err);
  }
}
