import React, { useState } from "react";
import API from "../src/api";
import { UserRole } from "../src/types";

interface LoginPageProps {
  onLogin: (name: string, role: UserRole) => void;
  onGoToRegister: () => void;
}

const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  onGoToRegister,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ SINGLE SOURCE OF TRUTH LOGIN
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);

      const res = await API.post("/auth/login", {
        email,
        password,
      });

      /**
       * EXPECTED BACKEND RESPONSE:
       * {
       *   token: string,
       *   user: { id, name, role }
       * }
       */
      const { token, user } = res.data;

      // Validate response structure
      if (!token || !user || !user.name || !user.role) {
        throw new Error("Invalid response from server");
      }

      // 🔐 Store auth
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      // 🔁 Notify App.tsx - validate and cast role properly
      const validRoles = Object.values(UserRole);
      if (!validRoles.includes(user.role as UserRole)) {
        throw new Error(`Invalid user role: ${user.role}`);
      }
      
      onLogin(user.name, user.role as UserRole);
    } catch (err: any) {
      console.error("Login error:", err);
      alert(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-600 to-indigo-800 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
        <h1 className="text-2xl font-bold text-gray-800 text-center mb-6">
          SmartHealth Monitor
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            required
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 border rounded-xl"
          />

          <input
            required
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 border rounded-xl"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={onGoToRegister}
            className="text-indigo-600 font-bold hover:underline"
          >
            Register Hospital Admin
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
