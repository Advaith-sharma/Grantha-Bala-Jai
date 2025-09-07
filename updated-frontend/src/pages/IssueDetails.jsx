import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, handle } from "../api";

export default function IssueDetails() {
  const { issueId } = useParams();
  const [issue, setIssue] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    (async () => {
      const [data, err] = await handle(api.get(`/issues/${issueId}`));
      if (err) setMsg(err);
      if (data) setIssue(data);
    })();
  }, [issueId]);

  if (msg) return <div className="text-red-600">{msg}</div>;
  if (!issue) return <div>Loading...</div>;

  return (
    <div className="max-w-lg mx-auto bg-white p-4 rounded shadow">
      <h1 className="text-lg font-semibold mb-2">{issue.title}</h1>
      <div className="text-sm">Issue ID: {issue.issue_id}</div>
      <div className="text-sm">Borrower: {issue.name} (user #{issue.user_id})</div>
      <div className="text-sm">Issue Date: {issue.issue_date}</div>
      <div className="text-sm">Due Date: {issue.due_date}</div>
      <div className="text-sm">Returned: {issue.actual_return_date || "Not yet"}</div>
      <div className="text-sm">Status: {issue.status}</div>
    </div>
  );
}
