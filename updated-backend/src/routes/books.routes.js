import { Router } from "express";
import { pool, withTx } from "../config/db.js";
import { authOptional, authRequired } from "../middleware/auth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { schemas, validate } from "../utils/validate.js";
import { SQL } from "../utils/sql.js";

const router = Router();

// GET /books?search=&author=
router.get("/", authOptional, async (req, res, next) => {
  try {
    const { search = "", author = "" } = req.query;

    // base list
    const { rows: base } = await pool.query(SQL.BOOKS_WITH_AVAILABILITY);

    // attach authors & filter
    const withAuthors = await Promise.all(
      base.map(async b => {
        const { rows: authors } = await pool.query(SQL.BOOK_AUTHORS, [b.book_id]);
        return { ...b, authors: authors.map(a => a.author_name) };
      })
    );

    const s = String(search).toLowerCase();
    const a = String(author).toLowerCase();
    const filtered = withAuthors.filter(b =>
      (s ? b.title.toLowerCase().includes(s) : true) &&
      (a ? b.authors.some(x => x.toLowerCase().includes(a)) : true)
    );

    res.json(filtered);
  } catch (e) { next(e); }
});

// ADMIN: POST /books
router.post("/", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const { title, total_copies, authors } = validate(schemas.addBook, req.body);

    const book = await withTx(async (client) => {
      // insert book
      const { rows: bRows } = await client.query(
        `INSERT INTO books (title, total_copies) VALUES ($1, $2) RETURNING book_id, title, total_copies`,
        [title, total_copies]
      );
      const b = bRows[0];

      // ensure authors present
      for (const name of authors) {
        const { rows: a1 } = await client.query(
          `SELECT author_id FROM authors WHERE author_name = $1`,
          [name]
        );
        const author_id = a1[0]?.author_id || (
          await client.query(
            `INSERT INTO authors (author_name) VALUES ($1) RETURNING author_id`,
            [name]
          )
        ).rows[0].author_id;

        await client.query(
          `INSERT INTO book_authors (book_id, author_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [b.book_id, author_id]
        );
      }

      // create copies
      for (let i = 0; i < total_copies; i++) {
        await client.query(
          `INSERT INTO book_copies (book_id, status) VALUES ($1, 'available')`,
          [b.book_id]
        );
      }

      return b;
    });

    res.status(201).json(book);
  } catch (e) { next(e); }
});

// ADMIN: PATCH /books/:id
router.patch("/:id", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const book_id = Number(req.params.id);
    const payload = validate(schemas.updateBook, req.body);

    const result = await withTx(async (client) => {
      // update title / total_copies
      if (payload.title || payload.total_copies !== undefined) {
        const { rows: cur } = await client.query(`SELECT total_copies FROM books WHERE book_id = $1`, [book_id]);
        if (!cur.length) throw Object.assign(new Error("Book not found"), { status: 404 });

        const newTitle = payload.title ?? null;
        const newTotal = payload.total_copies ?? cur[0].total_copies;

        if (newTitle !== null) {
          await client.query(`UPDATE books SET title = $1 WHERE book_id = $2`, [payload.title, book_id]);
        }
        if (newTotal !== cur[0].total_copies) {
          const diff = newTotal - cur[0].total_copies;
          if (diff > 0) {
            // add copies
            for (let i = 0; i < diff; i++) {
              await client.query(`INSERT INTO book_copies (book_id, status) VALUES ($1,'available')`, [book_id]);
            }
          } else if (diff < 0) {
            // attempt to retire available copies
            const toRemove = -diff;
            const { rows: avail } = await client.query(
              `SELECT copy_id FROM book_copies bc
               WHERE bc.book_id = $1 AND NOT EXISTS (
                 SELECT 1 FROM book_issues bi WHERE bi.copy_id = bc.copy_id AND bi.actual_return_date IS NULL
               )
               LIMIT $2`,
              [book_id, toRemove]
            );
            if (avail.length < toRemove) {
              throw Object.assign(new Error("Not enough free copies to reduce total_copies"), { status: 409 });
            }
            // hard delete those copies
            await client.query(`DELETE FROM book_copies WHERE copy_id = ANY($1::int[])`, [avail.map(a => a.copy_id)]);
          }
          await client.query(`UPDATE books SET total_copies = $1 WHERE book_id = $2`, [newTotal, book_id]);
        }
      }

      // replace authors if provided
      if (payload.authors) {
        await client.query(`DELETE FROM book_authors WHERE book_id = $1`, [book_id]);
        for (const name of payload.authors) {
          const { rows: a1 } = await client.query(
            `SELECT author_id FROM authors WHERE author_name = $1`,
            [name]
          );
          const author_id = a1[0]?.author_id || (
            await client.query(
              `INSERT INTO authors (author_name) VALUES ($1) RETURNING author_id`,
              [name]
            )
          ).rows[0].author_id;
          await client.query(
            `INSERT INTO book_authors (book_id, author_id) VALUES ($1, $2)`,
            [book_id, author_id]
          );
        }
      }

      const { rows: out } = await client.query(
        `SELECT book_id, title, total_copies FROM books WHERE book_id = $1`,
        [book_id]
      );
      return out[0];
    });

    res.json(result);
  } catch (e) { next(e); }
});

// ADMIN: DELETE /books/:id  (hard delete)
router.delete("/:id", authRequired, requireAdmin, async (req, res, next) => {
  try {
    const book_id = Number(req.params.id);
    await withTx(async (client) => {
      // ensure no active issues
      const { rows: active } = await client.query(
        `SELECT 1
         FROM book_copies bc
         JOIN book_issues bi ON bi.copy_id = bc.copy_id
         WHERE bc.book_id = $1 AND bi.actual_return_date IS NULL
         LIMIT 1`,
        [book_id]
      );
      if (active.length) throw Object.assign(new Error("Cannot delete: active issues exist"), { status: 409 });

      await client.query(`DELETE FROM books WHERE book_id = $1`, [book_id]); // cascades cover copies & book_authors
    });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
