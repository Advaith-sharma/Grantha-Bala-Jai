// Pick 1 available copy FOR UPDATE SKIP LOCKED to avoid race conditions
export async function pickAvailableCopy(client, book_id) {
  const { rows } = await client.query(
    `
    SELECT bc.copy_id
    FROM book_copies bc
    WHERE bc.book_id = $1
      AND NOT EXISTS (
        SELECT 1 FROM book_issues bi
        WHERE bi.copy_id = bc.copy_id
          AND bi.actual_return_date IS NULL
      )
    FOR UPDATE SKIP LOCKED
    LIMIT 1
    `,
    [book_id]
  );
  return rows[0]?.copy_id || null;
}
