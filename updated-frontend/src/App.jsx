import { Routes, Route, Navigate } from "react-router-dom";
import NavBar from "./components/NavBar";
import PublicBooks from "./pages/PublicBooks";
import Login from "./pages/Login";
import UserDashboard from "./pages/UserDashboard";
import IssueDetails from "./pages/IssueDetails";
import AdminLayout from "./pages/AdminLayout";
import AdminOverview from "./pages/AdminOverview";
import AdminBooks from "./pages/AdminBooks";
import AdminRequests from "./pages/AdminRequests";
import AdminIssues from "./pages/AdminIssues";
import AdminUsers from "./pages/AdminUsers";
import { useAuth } from "./auth/AuthContext";

export default function App() {
  const { user } = useAuth();
  const isAdmin = !!user?.is_admin;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <NavBar />
      <div className="max-w-6xl mx-auto p-4">
        <Routes>
          <Route path="/" element={<PublicBooks />} />
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />

          {/* user */}
          <Route path="/me" element={user ? <UserDashboard /> : <Navigate to="/login" />} />
          <Route path="/issues/:issueId" element={user ? <IssueDetails /> : <Navigate to="/login" />} />

          {/* admin */}
          <Route
            path="/admin"
            element={isAdmin ? <AdminLayout /> : <Navigate to="/login" />}
          >
            <Route index element={<AdminOverview />} />
            <Route path="books" element={<AdminBooks />} />
            <Route path="requests" element={<AdminRequests />} />
            <Route path="issues" element={<AdminIssues />} />
            <Route path="users" element={<AdminUsers />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
    </div>
  );
}
