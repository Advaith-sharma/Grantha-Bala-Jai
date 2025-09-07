import { Router } from "express";
import { pool, withTx } from "../config/db.js";
import { authRequired } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { schemas, validate } from "../utils/validate.js";
import { pickAvailableCopy } from "../services/availability.js";

const router = Router();

// USER: POST /requests  { book_id }
router.post("/", authRequired, async (req, res, next) => {
  try {
    const { book_id } = validate(schemas.requestBook, req.body);

    // disallow duplicate active requests by same user for same book
    const { rows: dup } = await pool.query(
      `SELECT 1 FROM book_requests
       WHERE user_id = $1 AND book_id = $2 AND status IN ('pending','accepted')
       LIMIT 1`,
      [req.user.user_id, book_id]
    );
    if (dup.length) return res.status(409).json({ error: "Request already exists" });

    const { rows } = await pool.query(
      `INSERT INTO book_requests (book_id, user_id, status)
       VALUES ($1, $2, 'pending')
       RETURNING request_id, book_id, user_id, status, request_date`,
      [book_id, req.user.user_id]
    );
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

// USER: DELETE /requests/:id (cancel)
router.delete("/:id", authRequired, async (req, res, next) => {
  try {
    const request_id = Number(req.params.id);
    // can cancel own pending request
    const { rowCount } = await pool.query(
      `UPDATE book_requests SET status = 'canceled'
       WHERE request_id = $1 AND user_id = $2 AND status = 'pending'`,
      [request_id, req.user.user_id]
    );
    if (!rowCount) return res.status(404).json({ error: "Not found or not cancelable" });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ADMIN: GET /admin/requests
router.get("/admin", authRequired, requireAdmin, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.request_id, r.request_date, r.status, u.user_id, u.name, b.book_id, b.title
       FROM book_requests r
       JOIN users u ON u.user_id = r.user_id
       JOIN books b ON b.book_id = r.book_id
       ORDER BY r.request_date DESC, r.request_id DESC`
    );
    res.json(rows);
  } catch (e) { next(e); }
});

// ADMIN: POST /requests/:id/accept  (optionally auto-issue here)
router.post("/:id/accept", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const request_id = Number(req.params.id);
    const loanDays = Number(process.env.DEFAULT_LOAN_DAYS || 14);

    const result = await withTx(async (client) => {
      const { rows: rRows } = await client.query(
        `SELECT request_id, user_id, book_id, status FROM book_requests WHERE request_id = $1 FOR UPDATE`,
        [request_id]
      );
      if (!rRows.length) throw Object.assign(new Error("Request not found"), { status: 404 });
      const r = rRows[0];
      if (r.status !== "pending") throw Object.assign(new Error("Request not pending"), { status: 409 });

      // pick copy
      const copy_id = await pickAvailableCopy(client, r.book_id);
      if (!copy_id) throw Object.assign(new Error("No copies available"), { status: 409 });

      // create issue (accept implies issue)
      const { rows: iRows } = await client.query(
        `INSERT INTO book_issues (copy_id, user_id, issue_date, due_date, status)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + $3::int, 'issued')
         RETURNING issue_id, issue_date, due_date`,
        [copy_id, r.user_id, loanDays]
      );

      await client.query(`UPDATE book_requests SET status = 'accepted' WHERE request_id = $1`, [request_id]);

      return { issue: iRows[0], request: r };
    });

    res.json({ ok: true, issue: result.issue });
  } catch (e) { next(e); }
});

// ADMIN: POST /requests/:id/reject
router.post("/:id/reject", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const request_id = Number(req.params.id);
    const { rowCount } = await pool.query(
      `UPDATE book_requests SET status = 'rejected' WHERE request_id = $1 AND status = 'pending'`,
      [request_id]
    );
    if (!rowCount) return res.status(404).json({ error: "Not found or not pending" });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
