import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(null);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    const [, err] = await login(username, password);
    if (err) setMsg(err);
    else navigate("/");
  };

  return (
    <div className="max-w-md mx-auto mt-10 bg-white p-6 rounded shadow">
      <h1 className="text-lg font-semibold mb-4">Login</h1>
      <form className="space-y-3" onSubmit={onSubmit}>
        <input className="border rounded px-3 py-2 w-full" placeholder="Username"
               value={username} onChange={e => setUsername(e.target.value)} />
        <input className="border rounded px-3 py-2 w-full" placeholder="Password" type="password"
               value={password} onChange={e => setPassword(e.target.value)} />
        {msg && <div className="text-sm text-red-600">{msg}</div>}
        <button className="px-3 py-2 bg-gray-900 text-white rounded w-full">Login</button>
      </form>
    </div>
  );
}
