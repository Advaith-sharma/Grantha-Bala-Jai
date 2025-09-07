import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-semibold">📚 My Library</Link>
        <div className="flex items-center gap-4">
          <NavLink to="/" className="text-sm">Books</NavLink>
          {user && <NavLink to="/me" className="text-sm">My Account</NavLink>}
          {user?.is_admin && <NavLink to="/admin" className="text-sm">Admin</NavLink>}
          {!user ? (
            <button
              className="px-3 py-1 rounded bg-gray-900 text-white text-sm"
              onClick={() => navigate("/login")}
            >
              Login
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">{user.name}</span>
              <button
                className="px-3 py-1 rounded bg-red-600 text-white text-sm"
                onClick={() => { logout(); navigate("/"); }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
