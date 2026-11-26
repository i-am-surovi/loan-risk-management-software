import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(
    sessionStorage.getItem("active_role") || null,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (!role) {
        setLoading(false);
        return;
      }

      const token = localStorage.getItem(`${role}_token`);

      if (!token) {
        setUser(null);
        setRole(null);
        sessionStorage.removeItem("active_role");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/api/v1/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Authentication failed");
        }

        const userData = await response.json();
        setUser(userData);
      } catch {
        localStorage.removeItem(`${role}_token`);
        sessionStorage.removeItem("active_role");
        setUser(null);
        setRole(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  async function refreshUser() {
    if (!role) return;

    const token = localStorage.getItem(`${role}_token`);

    if (!token) return;

    const response = await fetch("http://127.0.0.1:8000/api/v1/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to refresh user information.");
    }

    const userData = await response.json();
    setUser(userData);

    return userData;
  }

  function login(userData, token, userRole) {
    localStorage.setItem(`${userRole}_token`, token);
    sessionStorage.setItem("active_role", userRole);

    setUser(userData);
    setRole(userRole);
  }

  function logout() {
    if (role) {
      localStorage.removeItem(`${role}_token`);
    }

    sessionStorage.removeItem("active_role");
    setUser(null);
    setRole(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
