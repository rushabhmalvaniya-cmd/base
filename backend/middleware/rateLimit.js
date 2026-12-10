// tiny in-memory limiter (no extra package): max `max` requests per `windowMs` per IP
// behind a proxy / hosting platform add   app.set('trust proxy', 1)   in app.js so req.ip is the visitor
module.exports = (max, windowMs) => {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref(); // keeps memory small

  return (req, res, next) => {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      return res.status(429).json({ message: 'Too many attempts. Please wait a few minutes and try again.' });
    }
    recent.push(now);
    hits.set(req.ip, recent);
    next();
  };
};