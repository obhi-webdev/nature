import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Leaf, LockKeyhole } from "lucide-react";
import { loginAdmin } from "../api/auth";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await loginAdmin({ email, password });
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f6ef] flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-green-100 shadow-sm">
        <div className="w-14 h-14 bg-[#234d35] text-white rounded-2xl flex items-center justify-center mb-6">
          <Leaf size={28} />
        </div>

        <h1 className="text-3xl font-bold">
          Arisha Natural
        </h1>
        <p className="text-gray-500 mt-2">
          Admin Portal
        </p>

        <form onSubmit={handleSubmit} className="space-y-5 mt-8">
          <label className="block">
            <span className="text-sm font-medium">
              Email Address
            </span>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full mt-2 p-3 border border-gray-200 rounded-xl"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium">
              Password
            </span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full mt-2 p-3 border border-gray-200 rounded-xl"
            />
          </label>

          {error && (
            <p role="alert" className="text-red-600 text-sm">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full bg-[#234d35] text-white rounded-xl p-4 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <LockKeyhole size={18} />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}
