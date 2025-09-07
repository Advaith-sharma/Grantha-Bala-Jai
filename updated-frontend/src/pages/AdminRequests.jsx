import { useEffect, useState } from "react";
import { api, handle } from "../api";

export default function AdminRequests() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    const [data, err] = await handle(api.get("/requests/admin"));
    if (err) setMsg(err);
    if (data) setRows(data);
  };
  useEffect(() => { load(); }, []);

  const acceptReq = async (id) => {
    const [, err] = await handle(api.post(`/requests/${id}/accept`));
    if (err) setMsg(err); else setMsg("Accepted & issued.");
    load();
  };
  const rejectReq = async (id) => {
    const [, err] = await handle(api.post(`/requests/${id}/reject`));
    if (err) setMsg(err); else setMsg("Rejected.");
    load();
  };

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">Requests</h2>
      {msg && <div className="text-sm text-blue-700">{msg}</div>}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 text-left">
              <th className="p-2">ID</th><th className="p-2">User</th><th className="p-2">Book</th><th className="p-2">Status</th><th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.request_id} className="border-t">
                <td className="p-2">{r.request_id}</td>
                <td className="p-2">{r.name} (#{r.user_id})</td>
                <td className="p-2">{r.title} (#{r.book_id})</td>
                <td className="p-2">{r.status}</td>
                <td className="p-2">
                  <div className="flex gap-2">
                    <button onClick={() => acceptReq(r.request_id)} className="px-2 py-1 rounded bg-green-600 text-white disabled:opacity-50" disabled={r.status !== "pending"}>Accept</button>
                    <button onClick={() => rejectReq(r.request_id)} className="px-2 py-1 rounded bg-red-600 text-white disabled:opacity-50" disabled={r.status !== "pending"}>Reject</button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="p-3 text-gray-600" colSpan={5}>No requests.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
