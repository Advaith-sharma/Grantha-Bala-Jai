import { Router } from "express";
import { pool, withTx } from "../config/db.js";
import { authRequired } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { schemas, validate } from "../utils/validate.js";
import { pickAvailableCopy } from "../services/availability.js";
import { updatePointsOnReturn } from "../services/points.js";
import { SQL } from "../utils/sql.js";

const router = Router();

// USER: GET /me/issues/current
router.get("/me/current", authRequired, async (req, res, next) => {
  try {
    const { rows } = await pool.query(SQL.USER_CURRENT_ISSUES, [req.user.user_id]);
    res.json(rows);
  } catch (e) { next(e); }
});

// USER: GET /me/issues/history
router.get("/me/history", authRequired, async (req, res, next) => {
  try {
    const { rows } = await pool.query(SQL.USER_ISSUE_HISTORY, [req.user.user_id]);
    res.json(rows);
  } catch (e) { next(e); }
});

// USER: GET /issues/:issueId (details)
router.get("/:issueId", authRequired, async (req, res, next) => {
  try {
    const issue_id = Number(req.params.issueId);
    const { rows } = await pool.query(SQL.ISSUE_DETAILS, [issue_id]);
    const issue = rows[0];
    if (!issue) return res.status(404).json({ error: "Not found" });
    // authorization: allow owner or admin
    if (!req.user.is_admin && issue.user_id !== req.user.user_id) {
      return res.status(403).json({ error: "Forbidden" });
    }
    res.json(issue);
  } catch (e) { next(e); }
});

// USER: POST /issues/:id/inform-return  (user informs admin)
router.post("/:id/inform-return", authRequired, async (req, res, next) => {
  try {
    const issue_id = Number(req.params.id);
    // mark status to "return_requested" if user owns it and not yet returned
    const { rowCount } = await pool.query(
      `UPDATE book_issues SET status = 'return_requested'
       WHERE issue_id = $1 AND user_id = $2 AND actual_return_date IS NULL`,
      [issue_id, req.user.user_id]
    );
    if (!rowCount) return res.status(404).json({ error: "Not found or already returned" });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ADMIN: POST /issues/issue (manual issue without request)
router.post("/issue", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const { user_id, book_id, loan_days = Number(process.env.DEFAULT_LOAN_DAYS || 14) } =
      validate(schemas.issueManual, req.body);

    const result = await withTx(async (client) => {
      const copy_id = await pickAvailableCopy(client, book_id);
      if (!copy_id) throw Object.assign(new Error("No copies available"), { status: 409 });

      const { rows: iRows } = await client.query(
        `INSERT INTO book_issues (copy_id, user_id, issue_date, due_date, status)
         VALUES ($1, $2, CURRENT_DATE, CURRENT_DATE + $3::int, 'issued')
         RETURNING issue_id, issue_date, due_date`,
        [copy_id, user_id, loan_days]
      );
      return iRows[0];
    });

    res.status(201).json(result);
  } catch (e) { next(e); }
});

// ADMIN: POST /issues/:id/mark-returned
router.post("/:id/mark-returned", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const issue_id = Number(req.params.id);

    const out = await withTx(async (client) => {
      const { rows } = await client.query(
        `SELECT bi.issue_id, bi.user_id, bi.due_date, bi.actual_return_date
         FROM book_issues bi
         WHERE bi.issue_id = $1 FOR UPDATE`,
        [issue_id]
      );
      if (!rows.length) throw Object.assign(new Error("Issue not found"), { status: 404 });
      const r = rows[0];
      if (r.actual_return_date) return { alreadyReturned: true };

      const { rows: upd } = await client.query(
        `UPDATE book_issues
         SET actual_return_date = CURRENT_DATE, status = 'returned'
         WHERE issue_id = $1
         RETURNING user_id, due_date, actual_return_date`,
        [issue_id]
      );

      await updatePointsOnReturn(client, upd[0].user_id, upd[0].due_date, upd[0].actual_return_date);

      return { alreadyReturned: false };
    });

    res.json({ ok: true, alreadyReturned: out.alreadyReturned });
  } catch (e) { next(e); }
});

// ADMIN: GET /admin/issues (all)
router.get("/admin/all", authRequired, requireAdmin, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT bi.issue_id, bi.issue_date, bi.due_date, bi.actual_return_date, bi.status,
              u.user_id, u.name, b.book_id, b.title
       FROM book_issues bi
       JOIN users u ON u.user_id = bi.user_id
       JOIN book_copies bc ON bc.copy_id = bi.copy_id
       JOIN books b ON b.book_id = bc.book_id
       ORDER BY bi.issue_id DESC`
    );
    res.json(rows);
  } catch (e) { next(e); }
});

// USER: GET /me/alerts/due-soon
router.get("/me/alerts/due-soon", authRequired, async (req, res, next) => {
  try {
    const days = Number(process.env.ALERT_DUE_IN_DAYS || 3);
    const { rows } = await pool.query(
      `SELECT bi.issue_id, bi.issue_date, bi.due_date, b.book_id, b.title
       FROM book_issues bi
       JOIN book_copies bc ON bc.copy_id = bi.copy_id
       JOIN books b ON b.book_id = bc.book_id
       WHERE bi.user_id = $1
         AND bi.actual_return_date IS NULL
         AND bi.due_date <= CURRENT_DATE + $2::int
       ORDER BY bi.due_date ASC`,
      [req.user.user_id, days]
    );
    res.json({ days, due_soon: rows });
  } catch (e) { next(e); }
});

export default router;
