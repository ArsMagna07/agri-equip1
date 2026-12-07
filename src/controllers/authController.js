import { registerUser, loginUser, updateUserLanguage } from '../services/authService.js';

export async function register(req, res, next) {
  try {
    res.status(201).json(await registerUser(req.body));
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    res.json(await loginUser(req.body));
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  res.json({ user: req.user.toJSON() });
}

export async function updateLanguage(req, res, next) {
  try {
    res.json(await updateUserLanguage(req.user, req.body.language));
  } catch (err) {
    next(err);
  }
}
