// // import { Router } from "express";
// // import { pool } from "../config/db.js";
// // import { authRequired } from "../middleware/auth.js";
// // import { requireAdmin } from "../middleware/requireAdmin.js";

// // const router = Router();

// // // ADMIN: GET /admin/overview
// // router.get("/overview", authRequired, requireAdmin, async (_req, res, next) => {
// //   try {
// //     const [books, users, issued, requests] = await Promise.all([
// //       pool.query(`SELECT COUNT(*)::int AS count FROM books`),
// //       pool.query(`SELECT COUNT(*)::int AS count FROM users`),
// //       pool.query(`SELECT COUNT(*)::int AS count
// //                   FROM book_issues WHERE actual_return_date IS NULL`),
// //       pool.query(`SELECT COUNT(*)::int AS count
// //                   FROM book_requests WHERE status = 'pending'`)
// //     ]);
// //     res.json({
// //       books: books.rows[0].count,
// //       users: users.rows[0].count,
// //       currently_issued: issued.rows[0].count,
// //       pending_requests: requests.rows[0].count,
// //     });
// //   } catch (e) { next(e); }
// // });

// // // ADMIN: DELETE /admin/users/:id (cascade via FK)
// // // This will remove credentials and allow history to remain (issues are kept).
// // router.delete("/users/:id", authRequired, requireAdmin, async (req, res, next) => {
// //   try {
// //     const user_id = Number(req.params.id);
// //     // block delete if user has active issues
// //     const { rows: active } = await pool.query(
// //       `SELECT 1 FROM book_issues WHERE user_id = $1 AND actual_return_date IS NULL LIMIT 1`,
// //       [user_id]
// //     );
// //     if (active.length) return res.status(409).json({ error: "User has active issues" });

// //     const { rowCount } = await pool.query(`DELETE FROM users WHERE user_id = $1`, [user_id]);
// //     if (!rowCount) return res.status(404).json({ error: "User not found" });
// //     res.json({ ok: true });
// //   } catch (e) { next(e); }
// // });

// // export default router;

// // routes/admin.routes.js
// import { Router } from "express";
// import { pool } from "../config/db.js";
// import { authRequired } from "../middleware/auth.js";
// import { requireAdmin } from "../middleware/requireAdmin.js";

// const router = Router();

// // ======================= ADMIN DASHBOARD =======================
// // GET /admin/overview
// router.get("/overview", authRequired, requireAdmin, async (_req, res, next) => {
//   try {
//     const [books, users, issued, requests] = await Promise.all([
//       pool.query(`SELECT COUNT(*)::int AS count FROM books`),
//       pool.query(`SELECT COUNT(*)::int AS count FROM users`),
//       pool.query(`SELECT COUNT(*)::int AS count
//                   FROM book_issues WHERE actual_return_date IS NULL`),
//       pool.query(`SELECT COUNT(*)::int AS count
//                   FROM book_requests WHERE status = 'pending'`)
//     ]);
//     res.json({
//       books: books.rows[0].count,
//       users: users.rows[0].count,
//       currently_issued: issued.rows[0].count,
//       pending_requests: requests.rows[0].count,
//     });
//   } catch (e) { next(e); }
// });

// // ======================= USER MANAGEMENT =======================
// // DELETE /admin/users/:id
// router.delete("/users/:id", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const user_id = Number(req.params.id);
//     const { rows: active } = await pool.query(
//       `SELECT 1 FROM book_issues WHERE user_id = $1 AND actual_return_date IS NULL LIMIT 1`,
//       [user_id]
//     );
//     if (active.length) return res.status(409).json({ error: "User has active issues" });

//     const { rowCount } = await pool.query(`DELETE FROM users WHERE user_id = $1`, [user_id]);
//     if (!rowCount) return res.status(404).json({ error: "User not found" });
//     res.json({ ok: true });
//   } catch (e) { next(e); }
// });

// // PATCH /admin/users/:id/promote → make admin
// router.patch("/users/:id/promote", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const { rowCount } = await pool.query(
//       `UPDATE users SET is_admin = true WHERE user_id = $1`,
//       [req.params.id]
//     );
//     if (!rowCount) return res.status(404).json({ error: "User not found" });
//     res.json({ ok: true, message: "User promoted to admin" });
//   } catch (e) { next(e); }
// });

// // ======================= BOOK MANAGEMENT =======================
// // POST /admin/books (add new book)
// router.post("/books", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const { title, total_copies, authors } = req.body;
//     const { rows: bookRows } = await pool.query(
//       `INSERT INTO books (title, total_copies) VALUES ($1,$2) RETURNING *`,
//       [title, total_copies]
//     );
//     const book = bookRows[0];

//     // insert authors
//     if (authors?.length) {
//       for (let author_name of authors) {
//         let { rows: a } = await pool.query(
//           `INSERT INTO authors (author_name)
//            VALUES ($1)
//            ON CONFLICT (author_name) DO UPDATE SET author_name=EXCLUDED.author_name
//            RETURNING author_id`,
//           [author_name]
//         );
//         await pool.query(
//           `INSERT INTO book_authors (book_id, author_id)
//            VALUES ($1,$2) ON CONFLICT DO NOTHING`,
//           [book.book_id, a[0].author_id]
//         );
//       }
//     }

//     // insert copies
//     for (let i = 0; i < total_copies; i++) {
//       await pool.query(
//         `INSERT INTO book_copies (book_id, status) VALUES ($1, 'available')`,
//         [book.book_id]
//       );
//     }

//     res.status(201).json(book);
//   } catch (e) { next(e); }
// });

// // DELETE /admin/books/:id (optional → mark unavailable instead)
// router.delete("/books/:id", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const { rowCount } = await pool.query(`DELETE FROM books WHERE book_id = $1`, [req.params.id]);
//     if (!rowCount) return res.status(404).json({ error: "Book not found" });
//     res.json({ ok: true });
//   } catch (e) { next(e); }
// });

// // ======================= REQUEST MANAGEMENT =======================
// // PATCH /admin/requests/:id/accept → accept & issue
// router.patch("/requests/:id/accept", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const { id } = req.params;

//     // get request
//     const { rows: reqRows } = await pool.query(
//       `SELECT * FROM book_requests WHERE request_id=$1 AND status='pending'`,
//       [id]
//     );
//     if (!reqRows.length) return res.status(404).json({ error: "Request not found" });
//     const request = reqRows[0];

//     // find available copy
//     const { rows: copies } = await pool.query(
//       `SELECT copy_id FROM book_copies WHERE book_id=$1 AND status='available' LIMIT 1`,
//       [request.book_id]
//     );
//     if (!copies.length) return res.status(409).json({ error: "No available copies" });
//     const copy = copies[0];

//     const issue_date = new Date();
//     const due_date = new Date();
//     due_date.setDate(issue_date.getDate() + 14);

//     await pool.query(
//       `INSERT INTO book_issues (copy_id, user_id, issue_date, due_date, status)
//        VALUES ($1,$2,$3,$4,'issued')`,
//       [copy.copy_id, request.user_id, issue_date, due_date]
//     );

//     await pool.query(`UPDATE book_copies SET status='issued' WHERE copy_id=$1`, [copy.copy_id]);
//     await pool.query(`UPDATE book_requests SET status='accepted' WHERE request_id=$1`, [id]);

//     res.json({ ok: true, message: "Book issued" });
//   } catch (e) { next(e); }
// });

// // PATCH /admin/requests/:id/reject
// router.patch("/requests/:id/reject", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const { rowCount } = await pool.query(
//       `UPDATE book_requests SET status='rejected' WHERE request_id=$1 AND status='pending'`,
//       [req.params.id]
//     );
//     if (!rowCount) return res.status(404).json({ error: "Request not found or already handled" });
//     res.json({ ok: true, message: "Request rejected" });
//   } catch (e) { next(e); }
// });

// // ======================= ISSUE/RETURN MANAGEMENT =======================
// // PATCH /admin/issues/:id/mark-returned
// router.patch("/issues/:id/mark-returned", authRequired, requireAdmin, async (req, res, next) => {
//   try {
//     const { id } = req.params;
//     const returnDate = new Date();

//     const { rows } = await pool.query(
//       `UPDATE book_issues
//        SET actual_return_date=$1, status='returned'
//        WHERE issue_id=$2 AND status='issued'
//        RETURNING copy_id`,
//       [returnDate, id]
//     );
//     if (!rows.length) return res.status(404).json({ error: "Issue not found or already returned" });

//     await pool.query(`UPDATE book_copies SET status='available' WHERE copy_id=$1`, [rows[0].copy_id]);
//     res.json({ ok: true, message: "Book marked as returned" });
//   } catch (e) { next(e); }
// });

// export default router;

import { Router } from "express";
import { pool } from "../config/db.js";
import { authRequired } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

// ADMIN: Overview
router.get("/overview", authRequired, requireAdmin, async (_req, res, next) => {
  try {
    const [books, users, issued, requests] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM books`),
      pool.query(`SELECT COUNT(*)::int AS count FROM users`),
      pool.query(`SELECT COUNT(*)::int AS count
                  FROM book_issues WHERE actual_return_date IS NULL`),
      pool.query(`SELECT COUNT(*)::int AS count
                  FROM book_requests WHERE status = 'pending'`)
    ]);
    res.json({
      books: books.rows[0].count,
      users: users.rows[0].count,
      currently_issued: issued.rows[0].count,
      pending_requests: requests.rows[0].count,
    });
  } catch (e) { next(e); }
});

// ADMIN: Add new book
router.post("/books", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const { title, authorNames, total_copies } = req.body;
    if (!title || !authorNames?.length) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const { rows: bookRows } = await pool.query(
      `INSERT INTO books (title, total_copies)
       VALUES ($1, $2) RETURNING book_id`,
      [title, total_copies || 1]
    );
    const book_id = bookRows[0].book_id;

    // Add authors and relation
    for (const name of authorNames) {
      let { rows: author } = await pool.query(
        `SELECT author_id FROM authors WHERE author_name = $1`,
        [name]
      );
      let author_id;
      if (!author.length) {
        const { rows } = await pool.query(
          `INSERT INTO authors (author_name) VALUES ($1) RETURNING author_id`,
          [name]
        );
        author_id = rows[0].author_id;
      } else {
        author_id = author[0].author_id;
      }
      await pool.query(
        `INSERT INTO book_authors (book_id, author_id) VALUES ($1, $2)`,
        [book_id, author_id]
      );
    }

    // Create copies
    for (let i = 0; i < (total_copies || 1); i++) {
      await pool.query(
        `INSERT INTO book_copies (book_id, status) VALUES ($1, 'available')`,
        [book_id]
      );
    }

    res.status(201).json({ book_id });
  } catch (e) { next(e); }
});

// ADMIN: Delete user
router.delete("/users/:id", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const user_id = Number(req.params.id);
    const { rows: active } = await pool.query(
      `SELECT 1 FROM book_issues WHERE user_id = $1 AND actual_return_date IS NULL LIMIT 1`,
      [user_id]
    );
    if (active.length) return res.status(409).json({ error: "User has active issues" });

    const { rowCount } = await pool.query(`DELETE FROM users WHERE user_id = $1`, [user_id]);
    if (!rowCount) return res.status(404).json({ error: "User not found" });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ADMIN: Delete book (or mark unavailable)
router.delete("/books/:id", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const book_id = Number(req.params.id);
    await pool.query(`DELETE FROM books WHERE book_id = $1`, [book_id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ADMIN: Accept / Reject request
router.post("/requests/:id/accept", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const request_id = Number(req.params.id);
    const { rows: requests } = await pool.query(
      `SELECT * FROM book_requests WHERE request_id = $1 AND status = 'pending'`,
      [request_id]
    );
    if (!requests.length) return res.status(404).json({ error: "Request not found" });

    const request = requests[0];
    const { rows: copies } = await pool.query(
      `SELECT copy_id FROM book_copies
       WHERE book_id = $1 AND status = 'available'
       LIMIT 1`,
      [request.book_id]
    );
    if (!copies.length) {
      return res.status(409).json({ error: "No available copies" });
    }

    const copy_id = copies[0].copy_id;

    // mark request accepted + issue book
    await pool.query(`UPDATE book_requests SET status = 'accepted' WHERE request_id = $1`, [request_id]);
    await pool.query(
      `UPDATE book_copies SET status = 'issued' WHERE copy_id = $1`,
      [copy_id]
    );
    const due_date = new Date();
    due_date.setDate(due_date.getDate() + 14);
    await pool.query(
      `INSERT INTO book_issues (copy_id, user_id, issue_date, due_date, status)
       VALUES ($1, $2, CURRENT_DATE, $3, 'issued')`,
      [copy_id, request.user_id, due_date]
    );

    res.json({ ok: true, copy_id });
  } catch (e) { next(e); }
});

router.post("/requests/:id/reject", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const request_id = Number(req.params.id);
    const { rowCount } = await pool.query(
      `UPDATE book_requests SET status = 'rejected' WHERE request_id = $1 AND status = 'pending'`,
      [request_id]
    );
    if (!rowCount) return res.status(404).json({ error: "Request not found" });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ADMIN: Mark book as returned
router.post("/issues/:id/return", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const issue_id = Number(req.params.id);

    const { rows } = await pool.query(
      `SELECT copy_id FROM book_issues WHERE issue_id = $1 AND status = 'issued'`,
      [issue_id]
    );
    if (!rows.length) return res.status(404).json({ error: "Issue not found" });

    const copy_id = rows[0].copy_id;

    await pool.query(
      `UPDATE book_issues
       SET actual_return_date = CURRENT_DATE, status = 'returned'
       WHERE issue_id = $1`,
      [issue_id]
    );
    await pool.query(`UPDATE book_copies SET status = 'available' WHERE copy_id = $1`, [copy_id]);

    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ADMIN: PATCH /admin/users/:id/admin
router.patch("/users/:id/admin", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const user_id = Number(req.params.id);
    const { is_admin } = req.body;

    if (typeof is_admin !== "boolean") {
      return res.status(400).json({ error: "is_admin must be true or false" });
    }

    // prevent self-demotion
    if (req.user.user_id === user_id && !is_admin) {
      return res.status(403).json({ error: "You cannot remove your own admin rights" });
    }

    const { rowCount } = await pool.query(
      `UPDATE credentials SET is_admin = $1 WHERE user_id = $2`,
      [is_admin, user_id]
    );

    if (!rowCount) return res.status(404).json({ error: "User not found" });

    res.json({ ok: true, message: `User ${user_id} admin set to ${is_admin}` });
  } catch (e) { next(e); }
});



export default router;
