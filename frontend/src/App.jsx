import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import ProtectedRoute from "./components/shared/ProtectedRoute";
import LoginPage from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";

import ApplicantDashboard from "./pages/ApplicantDashboard";
import RegisterPage from "./pages/Register";

function AppRoutes() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F7FF]">
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={role === "admin" ? "/admin" : "/applicant"} replace />
          ) : (
            <LoginPage />
          )
        }
      />

      <Route
        path="/register"
        element={
          user ? (
            <Navigate to={role === "admin" ? "/admin" : "/applicant"} replace />
          ) : (
            <RegisterPage />
          )
        }
      />

      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route path="/admin/*" element={<AdminDashboard />} />
      </Route>

      <Route element={<ProtectedRoute allowedRole="applicant" />}>
        <Route path="/applicant" element={<ApplicantDashboard />} />
      </Route>

      <Route
        path="/"
        element={
          <Navigate
            to={user ? (role === "admin" ? "/admin" : "/applicant") : "/login"}
            replace
          />
        }
      />

      <Route
        path="*"
        element={
          <Navigate
            to={user ? (role === "admin" ? "/admin" : "/applicant") : "/login"}
            replace
          />
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
