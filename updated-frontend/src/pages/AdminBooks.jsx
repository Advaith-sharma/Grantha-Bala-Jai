import { useEffect, useState } from "react";
import { api, handle } from "../api";

export default function AdminBooks() {
  const [books, setBooks] = useState([]);
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [copies, setCopies] = useState(1);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    const [data] = await handle(api.get("/books"));
    if (data) setBooks(data);
  };
  useEffect(() => { load(); }, []);

  const addBook = async (e) => {
    e.preventDefault();
    const authorNames = authors.split(",").map(s => s.trim()).filter(Boolean);
    const [data, err] = await handle(api.post("/books", {
      title,
      total_copies: Number(copies),
      authors: authorNames,
    }));
    if (err) return setMsg(err);
    setMsg(`Book added (id ${data.book_id || ""})`);
    setTitle(""); setAuthors(""); setCopies(1);
    load();
  };

  const del = async (id) => {
    const [, err] = await handle(api.delete(`/books/${id}`));
    if (err) return setMsg(err);
    setMsg("Deleted.");
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded shadow">
        <h2 className="font-semibold mb-3">Add Book</h2>
        <form onSubmit={addBook} className="grid sm:grid-cols-4 gap-2">
          <input className="border rounded px-3 py-2" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
          <input className="border rounded px-3 py-2" placeholder="Authors (comma-separated)" value={authors} onChange={e => setAuthors(e.target.value)} />
          <input type="number" min={1} className="border rounded px-3 py-2" placeholder="Copies" value={copies} onChange={e => setCopies(e.target.value)} />
          <button className="px-3 py-2 bg-gray-900 text-white rounded">Add</button>
        </form>
        {msg && <div className="text-sm text-blue-700 mt-2">{msg}</div>}
      </div>

      <div>
        <h2 className="font-semibold mb-2">All Books</h2>
        <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {books.map(b => (
            <li key={b.book_id} className="bg-white p-3 rounded shadow">
              <div className="font-medium">{b.title}</div>
              <div className="text-sm text-gray-600">Authors: {b.authors.join(", ") || "—"}</div>
              <div className="text-sm">Total {b.total_copies} • Issued {b.issued_count} • Avail {b.available_copies}</div>
              <button onClick={() => del(b.book_id)} className="mt-2 text-sm px-2 py-1 rounded bg-red-600 text-white">
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
