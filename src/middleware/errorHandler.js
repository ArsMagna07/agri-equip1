export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors)[0]?.message || 'Validation failed';
    return res.status(400).json({ error: first });
  }
  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format' });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: 'Duplicate record already exists' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong on our side' });
}
