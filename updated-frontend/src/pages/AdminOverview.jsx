import { useEffect, useState } from "react";
import { api, handle } from "../api";

export default function AdminOverview() {
  const [data, setData] = useState(null);
  useEffect(() => {
    (async () => {
      const [d] = await handle(api.get("/admin/overview"));
      if (d) setData(d);
    })();
  }, []);
  if (!data) return <div>Loading...</div>;
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {[
        ["Books", data.books],
        ["Users", data.users],
        ["Currently Issued", data.currently_issued],
        ["Pending Requests", data.pending_requests],
      ].map(([label, val]) => (
        <div key={label} className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">{label}</div>
          <div className="text-2xl font-semibold">{val}</div>
        </div>
      ))}
    </div>
  );
}
