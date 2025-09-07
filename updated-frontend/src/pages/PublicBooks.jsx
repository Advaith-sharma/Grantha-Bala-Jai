import { useEffect, useMemo, useState } from "react";
import { api, handle } from "../api";
import { useAuth } from "../auth/AuthContext";

export default function PublicBooks() {
  const [books, setBooks] = useState([]);
  const [q, setQ] = useState("");
  const [author, setAuthor] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const [data] = await handle(api.get("/books"));
      if (mounted && data) setBooks(data);
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    const a = author.toLowerCase();
    return books.filter(b =>
      (!s || b.title.toLowerCase().includes(s)) &&
      (!a || b.authors.some(x => x.toLowerCase().includes(a)))
    );
  }, [books, q, author]);

  const requestBook = async (book_id) => {
    if (!user) {
      setMsg("Please login to request a book.");
      return;
    }
    const [data, err] = await handle(api.post("/requests", { book_id }));
    if (err) return setMsg(err);
    // store last request id locally so user can cancel later
    const key = `req_${user.user_id}`;
    localStorage.setItem(key, String(data.request_id));
    setMsg(`Requested! (request_id=${data.request_id})`);
  };

  const cancelLastRequest = async () => {
    if (!user) return setMsg("Please login.");
    const key = `req_${user.user_id}`;
    const rid = localStorage.getItem(key);
    if (!rid) return setMsg("No stored request id. Create a new request first.");
    const [, err] = await handle(api.delete(`/requests/${rid}`));
    if (err) return setMsg(err);
    localStorage.removeItem(key);
    setMsg("Request canceled.");
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">All Books</h1>

      <div className="flex gap-2">
        <input
          placeholder="Search title..."
          value={q}
          onChange={e => setQ(e.target.value)}
          className="border rounded px-3 py-2 w-full"
        />
        <input
          placeholder="Filter author..."
          value={author}
          onChange={e => setAuthor(e.target.value)}
          className="border rounded px-3 py-2 w-64"
        />
        {user && (
          <button
            onClick={cancelLastRequest}
            className="px-3 py-2 rounded bg-amber-600 text-white"
            title="Cancel your most recent stored request"
          >
            Cancel Last Request
          </button>
        )}
      </div>

      {msg && <div className="text-sm text-blue-700">{msg}</div>}
      {loading ? <div>Loading...</div> : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(b => (
            <li key={b.book_id} className="border rounded p-3 bg-white shadow-sm">
              <div className="font-medium">{b.title}</div>
              <div className="text-sm text-gray-600">Authors: {b.authors.join(", ") || "—"}</div>
              <div className="mt-1 text-sm">
                Total: {b.total_copies} | Issued: {b.issued_count} | <span className="font-semibold">Available: {b.available_copies}</span>
              </div>
              {user && (
                <button
                  className="mt-2 px-3 py-1 rounded bg-gray-900 text-white text-sm disabled:opacity-50"
                  onClick={() => requestBook(b.book_id)}
                  disabled={b.available_copies <= 0}
                >
                  {b.available_copies > 0 ? "Request" : "Unavailable"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
