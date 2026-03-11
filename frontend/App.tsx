import React, { useState, useEffect } from "react";
import { UserRole } from "./src/types";

import NurseDashboard from "./components/NurseDashboard";
import AdminDashboard from "./components/AdminDashboard";
import SuperAdminDashboard from "./components/SuperAdminDashboard";
import LoginPage from "./components/LoginPage";
import RegisterPage from "./components/RegisterPage";

interface CurrentUser {
  name: string;
  role: UserRole;
}

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [view, setView] = useState<"login" | "register">("login");

  // 🔑 Restore session
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        // Ensure the role is properly typed and valid
        if (parsedUser && parsedUser.name && parsedUser.role) {
          const validRoles = Object.values(UserRole);
          if (validRoles.includes(parsedUser.role as UserRole)) {
            setCurrentUser({
              name: parsedUser.name,
              role: parsedUser.role as UserRole
            });
          } else {
            console.error("Invalid saved user role:", parsedUser.role);
            localStorage.removeItem("user");
            localStorage.removeItem("token");
          }
        }
      } catch (error) {
        console.error("Error parsing saved user:", error);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
      }
    }
  }, []);

  // 🔐 Login handler (called from LoginPage)
  const handleLogin = (name: string, role: UserRole) => {
    const user: CurrentUser = { name, role };
    setCurrentUser(user);
    localStorage.setItem("user", JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setView("login");
  };

  // 🔐 AUTH SCREENS
  if (!currentUser) {
    return view === "register" ? (
      <RegisterPage
        onBackToLogin={() => setView("login")}
      />
    ) : (
      <LoginPage
        onLogin={handleLogin}
        onGoToRegister={() => setView("register")}
      />
    );
  }

  // 🧭 ROLE-BASED DASHBOARDS
  return (
    <div className="min-h-screen bg-slate-50">
      {currentUser.role === UserRole.ADMIN && (
        <AdminDashboard
          userName={currentUser.name}
          onLogout={handleLogout}
        />
      )}

      {currentUser.role === UserRole.NURSE && (
        <NurseDashboard
          userName={currentUser.name}
          onLogout={handleLogout}
        />
      )}

      {currentUser.role === UserRole.SUPER_ADMIN && (
        <SuperAdminDashboard
          userName={currentUser.name}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
};

export default App;
