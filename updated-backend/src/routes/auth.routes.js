// import { Router } from "express";
// import bcrypt from "bcrypt";
// import jwt from "jsonwebtoken";
// import { pool } from "../config/db.js";
// import dotenv from "dotenv";

// dotenv.config();
// const router = Router();

// // POST /auth/register  (admin can create users OR allow self-registration)
// router.post("/register", async (req, res, next) => {
//   try {
//     const { name, username, password } = req.body;
//     if (!name || !username || !password) {
//       return res.status(400).json({ error: "Missing fields" });
//     }

//     const hashed = await bcrypt.hash(password, 10);

//     const userRes = await pool.query(
//       `INSERT INTO users (name, points, is_admin)
//        VALUES ($1, 0, false)
//        RETURNING user_id, is_admin`,
//       [name]
//     );

//     const user = userRes.rows[0];

//     await pool.query(
//       `INSERT INTO credentials (user_id, username, password_hash)
//        VALUES ($1, $2, $3)`,
//       [user.user_id, username, hashed]
//     );

//     res.status(201).json({ user_id: user.user_id, username, is_admin: user.is_admin });
//   } catch (e) { next(e); }
// });

// // POST /auth/login
// router.post("/login", async (req, res, next) => {
//   try {
//     const { username, password } = req.body;
//     if (!username || !password) return res.status(400).json({ error: "Missing fields" });

//     const credRes = await pool.query(
//       `SELECT c.user_id, c.password_hash, u.is_admin, u.name
//        FROM credentials c
//        JOIN users u ON u.user_id = c.user_id
//        WHERE c.username = $1`,
//       [username]
//     );

//     if (!credRes.rows.length) return res.status(401).json({ error: "Invalid credentials" });

//     const user = credRes.rows[0];
//     const valid = await bcrypt.compare(password, user.password_hash);
//     if (!valid) return res.status(401).json({ error: "Invalid credentials" });

//     // 🔑 include is_admin in JWT payload
//     const token = jwt.sign(
//       { user_id: user.user_id, username, is_admin: user.is_admin },
//       process.env.JWT_SECRET,
//       { expiresIn: "8h" }
//     );

//     res.json({
//       token,
//       user: {
//         user_id: user.user_id,
//         username,
//         name: user.name,
//         is_admin: user.is_admin,
//       }
//     });
//   } catch (e) { next(e); }
// });

// export default router;



import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import dotenv from "dotenv";

dotenv.config();
const router = Router();

// POST /auth/register
router.post("/register", async (req, res, next) => {
  try {
    const { name, username, password, is_admin } = req.body;
    if (!name || !username || !password) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const hashed = await bcrypt.hash(password, 10);

    // Insert into users
    const userRes = await pool.query(
      `INSERT INTO users (name, points)
       VALUES ($1, 0)
       RETURNING user_id`,
      [name]
    );

    const user = userRes.rows[0];

    // Insert credentials with is_admin here
    await pool.query(
      `INSERT INTO credentials (user_id, username, password_hash, is_admin)
       VALUES ($1, $2, $3, $4)`,
      [user.user_id, username, hashed, is_admin || false]
    );

    res.status(201).json({ user_id: user.user_id, username, is_admin: is_admin || false });
  } catch (e) { next(e); }
});

// POST /auth/login
router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "Missing fields" });

    const credRes = await pool.query(
      `SELECT c.user_id, c.password_hash, c.is_admin, u.name
       FROM credentials c
       JOIN users u ON u.user_id = c.user_id
       WHERE c.username = $1`,
      [username]
    );

    if (!credRes.rows.length) return res.status(401).json({ error: "Invalid credentials" });

    const user = credRes.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });

    // include is_admin in JWT payload
    const token = jwt.sign(
      { user_id: user.user_id, username, is_admin: user.is_admin },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        username,
        name: user.name,
        is_admin: user.is_admin,
      }
    });
  } catch (e) { next(e); }
});

export default router;
