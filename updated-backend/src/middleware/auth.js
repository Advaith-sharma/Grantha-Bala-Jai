import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export function authOptional(req, _res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { user_id, username, is_admin }
  } catch {}
  next();
}

export function authRequired(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}
