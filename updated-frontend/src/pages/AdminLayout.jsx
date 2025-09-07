import { Outlet, NavLink } from "react-router-dom";

export default function AdminLayout() {
  return (
    <div className="grid md:grid-cols-5 gap-4">
      <aside className="md:col-span-1 bg-white rounded p-4 h-fit sticky top-4">
        <div className="font-semibold mb-2">Admin</div>
        <nav className="flex flex-col gap-2 text-sm">
          <NavLink to="/admin" end>Overview</NavLink>
          <NavLink to="/admin/books">Books</NavLink>
          <NavLink to="/admin/requests">Requests</NavLink>
          <NavLink to="/admin/issues">Issues</NavLink>
          <NavLink to="/admin/users">Users</NavLink>
        </nav>
      </aside>
      <main className="md:col-span-4">
        <Outlet />
      </main>
    </div>
  );
}
