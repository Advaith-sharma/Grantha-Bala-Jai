export const SQL = {
  // Availability = total copies - issued (no actual_return_date)
  BOOKS_WITH_AVAILABILITY: `
    SELECT
      b.book_id,
      b.title,
      b.total_copies,
      COALESCE(issued_counts.issued_count, 0) AS issued_count,
      (b.total_copies - COALESCE(issued_counts.issued_count, 0)) AS available_copies
    FROM books b
    LEFT JOIN (
      SELECT bc.book_id, COUNT(*) AS issued_count
      FROM book_issues bi
      JOIN book_copies bc ON bc.copy_id = bi.copy_id
      WHERE bi.actual_return_date IS NULL
      GROUP BY bc.book_id
    ) issued_counts ON issued_counts.book_id = b.book_id
  `,

  BOOK_AUTHORS: `
    SELECT a.author_name
    FROM book_authors ba
    JOIN authors a ON a.author_id = ba.author_id
    WHERE ba.book_id = $1
    ORDER BY a.author_name;
  `,

  USER_CURRENT_ISSUES: `
    SELECT bi.issue_id, bi.issue_date, bi.due_date, bi.actual_return_date,
           b.book_id, b.title
    FROM book_issues bi
    JOIN book_copies bc ON bc.copy_id = bi.copy_id
    JOIN books b ON b.book_id = bc.book_id
    WHERE bi.user_id = $1 AND bi.actual_return_date IS NULL
    ORDER BY bi.issue_date DESC;
  `,

  USER_ISSUE_HISTORY: `
    SELECT bi.issue_id, bi.issue_date, bi.due_date, bi.actual_return_date,
           b.book_id, b.title
    FROM book_issues bi
    JOIN book_copies bc ON bc.copy_id = bi.copy_id
    JOIN books b ON b.book_id = bc.book_id
    WHERE bi.user_id = $1
    ORDER BY bi.issue_date DESC;
  `,

  ISSUE_DETAILS: `
    SELECT bi.issue_id, bi.issue_date, bi.due_date, bi.actual_return_date, bi.status,
           u.user_id, u.name,
           b.book_id, b.title
    FROM book_issues bi
    JOIN users u ON u.user_id = bi.user_id
    JOIN book_copies bc ON bc.copy_id = bi.copy_id
    JOIN books b ON b.book_id = bc.book_id
    WHERE bi.issue_id = $1;
  `,

  DUE_SOON_FOR_USER: `
    SELECT bi.issue_id, bi.issue_date, bi.due_date,
           b.book_id, b.title
    FROM book_issues bi
    JOIN book_copies bc ON bc.copy_id = bi.copy_id
    JOIN books b ON b.book_id = bc.book_id
    WHERE bi.user_id = $1
      AND bi.actual_return_date IS NULL
      AND bi.due_date <= (CURRENT_DATE + ($2 || ' days')::interval)
    ORDER BY bi.due_date ASC;
  `,

  ADMIN_REQUESTS: `
    SELECT r.request_id, r.request_date, r.status,
           u.user_id, u.name,
           b.book_id, b.title
    FROM book_requests r
    JOIN users u ON u.user_id = r.user_id
    JOIN books b ON b.book_id = r.book_id
    ORDER BY r.request_date DESC, r.request_id DESC;
  `,

  ADMIN_ISSUED: `
    SELECT bi.issue_id, bi.issue_date, bi.due_date, bi.actual_return_date, bi.status,
           u.user_id, u.name, b.book_id, b.title
    FROM book_issues bi
    JOIN users u ON u.user_id = bi.user_id
    JOIN book_copies bc ON bc.copy_id = bi.copy_id
    JOIN books b ON b.book_id = bc.book_id
    ORDER BY bi.issue_date DESC;
  `,
};
