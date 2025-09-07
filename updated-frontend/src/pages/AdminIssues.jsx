import { useEffect, useState } from "react";
import { api, handle } from "../api";

export default function AdminIssues() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    const [data, err] = await handle(api.get("/issues/admin/all"));
    if (err) setMsg(err);
    if (data) setRows(data);
  };
  useEffect(() => { load(); }, []);

  const markReturned = async (id) => {
    // use the admin route you added: POST /admin/issues/:id/return
    const [, err] = await handle(api.post(`/admin/issues/${id}/return`));
    if (err) setMsg(err); else setMsg("Marked returned.");
    load();
  };

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">All Issues</h2>
      {msg && <div className="text-sm text-blue-700">{msg}</div>}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 text-left">
              <th className="p-2">Issue</th><th className="p-2">User</th><th className="p-2">Book</th><th className="p-2">Dates</th><th className="p-2">Status</th><th className="p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.issue_id} className="border-t">
                <td className="p-2">{r.issue_id}</td>
                <td className="p-2">{r.name} (#{r.user_id})</td>
                <td className="p-2">{r.title} (#{r.book_id})</td>
                <td className="p-2">
                  <div>Issued: {r.issue_date}</div>
                  <div>Due: {r.due_date}</div>
                  <div>Returned: {r.actual_return_date || "—"}</div>
                </td>
                <td className="p-2">{r.status}</td>
                <td className="p-2">
                  <button
                    onClick={() => markReturned(r.issue_id)}
                    className="px-2 py-1 rounded bg-emerald-700 text-white disabled:opacity-50"
                    disabled={!!r.actual_return_date}
                  >
                    Mark Returned
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="p-3 text-gray-600" colSpan={6}>No issues yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
