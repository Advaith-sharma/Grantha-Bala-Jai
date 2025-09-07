export async function updatePointsOnReturn(client, user_id, due_date, actual_return_date) {
  // Simple rule: +5 on-time, -2 if late
  const late = new Date(actual_return_date) > new Date(due_date);
  const delta = late ? -2 : 5;
  await client.query(
    `UPDATE users SET points = COALESCE(points,0) + $1 WHERE user_id = $2`,
    [delta, user_id]
  );
}
