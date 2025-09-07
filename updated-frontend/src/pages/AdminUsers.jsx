import { useState } from "react";
import { api, handle } from "../api";

export default function AdminUsers() {
  const [uid, setUid] = useState("");
  const [makeAdmin, setMakeAdmin] = useState(false);
  const [msg, setMsg] = useState(null);

  const promote = async (e) => {
    e.preventDefault();
    const [, err] = await handle(api.patch(`/admin/users/${uid}/admin`, { is_admin: makeAdmin }));
    if (err) setMsg(err); else setMsg(`User #${uid} admin = ${makeAdmin}`);
  };

  const del = async (e) => {
    e.preventDefault();
    const [, err] = await handle(api.delete(`/admin/users/${uid}`));
    if (err) setMsg(err); else setMsg(`Deleted user #${uid}`);
  };

  return (
    <div className="space-y-4 max-w-lg">
      <h2 className="font-semibold">User Management</h2>
      <div className="bg-white p-4 rounded shadow space-y-3">
        <div className="text-sm text-gray-600">Use actions by ID (simple admin tools).</div>
        <form className="grid sm:grid-cols-3 gap-2" onSubmit={promote}>
          <input className="border rounded px-3 py-2" placeholder="User ID"
                 value={uid} onChange={e => setUid(e.target.value)} />
          <select className="border rounded px-3 py-2" value={makeAdmin} onChange={e => setMakeAdmin(e.target.value === "true")}>
            <option value="true">Make Admin</option>
            <option value="false">Remove Admin</option>
          </select>
          <button className="px-3 py-2 bg-gray-900 text-white rounded">Apply</button>
        </form>
        <form className="flex gap-2" onSubmit={del}>
          <input className="border rounded px-3 py-2 flex-1" placeholder="User ID"
                 value={uid} onChange={e => setUid(e.target.value)} />
          <button className="px-3 py-2 bg-red-600 text-white rounded">Delete User</button>
        </form>
        {msg && <div className="text-sm text-blue-700">{msg}</div>}
      </div>
    </div>
  );
}
