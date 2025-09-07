import { useEffect, useState } from "react";
import { api, handle } from "../api";
import { Link } from "react-router-dom";

export default function UserDashboard() {
  const [current, setCurrent] = useState([]);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    (async () => {
      const [c] = await handle(api.get("/issues/me/current"));
      if (c) setCurrent(c);
      const [h] = await handle(api.get("/issues/me/history"));
      if (h) setHistory(h);
      const [a] = await handle(api.get("/issues/me/alerts/due-soon"));
      if (a?.due_soon) setAlerts(a.due_soon);
    })();
  }, []);

  const informReturn = async (issue_id) => {
    const [, err] = await handle(api.post(`/issues/${issue_id}/inform-return`));
    if (err) setMsg(err); else setMsg("Return informed. Admin will confirm.");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">My Account</h1>
      {msg && <div className="text-blue-700 text-sm">{msg}</div>}

      <section>
        <h2 className="font-medium mb-2">Due Soon</h2>
        <ul className="space-y-2">
          {alerts.length === 0 && <li className="text-sm text-gray-600">No upcoming dues.</li>}
          {alerts.map(x => (
            <li key={x.issue_id} className="border rounded p-3 bg-white">
              <div className="font-medium">{x.title}</div>
              <div className="text-sm">Due: {x.due_date}</div>
              <Link to={`/issues/${x.issue_id}`} className="text-sm text-blue-700 underline">Details</Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-medium mb-2">Currently Issued</h2>
        <ul className="space-y-2">
          {current.length === 0 && <li className="text-sm text-gray-600">No current issues.</li>}
          {current.map(x => (
            <li key={x.issue_id} className="border rounded p-3 bg-white">
              <div className="font-medium">{x.title}</div>
              <div className="text-sm">Issued: {x.issue_date} | Due: {x.due_date}</div>
              <div className="flex gap-3 mt-2">
                <Link to={`/issues/${x.issue_id}`} className="text-sm text-blue-700 underline">Details</Link>
                <button
                  onClick={() => informReturn(x.issue_id)}
                  className="text-sm px-2 py-1 rounded bg-amber-600 text-white"
                >
                  Inform Return
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-medium mb-2">History</h2>
        <ul className="space-y-2">
          {history.length === 0 && <li className="text-sm text-gray-600">No history.</li>}
          {history.map(x => (
            <li key={x.issue_id} className="border rounded p-3 bg-white">
              <div className="font-medium">{x.title}</div>
              <div className="text-sm">Issued: {x.issue_date} | Due: {x.due_date}</div>
              <div className="text-sm">Returned: {x.actual_return_date || "—"}</div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
