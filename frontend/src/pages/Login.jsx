import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(e) {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiFetch("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Invalid email or password.");
      }

      if (!data.access_token || !data.role) {
        throw new Error("Invalid login response from server.");
      }

      const userResponse = await fetch("http://127.0.0.1:8000/api/v1/auth/me", {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      });

      const userData = await userResponse.json();

      if (!userResponse.ok) {
        throw new Error(
          userData.detail || "Unable to load account information.",
        );
      }

      login(userData, data.access_token, data.role);

      navigate(data.role === "admin" ? "/admin" : "/applicant", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#F3F7FF] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-64 w-64 rounded-full border-[35px] border-blue-100/50 sm:h-80 sm:w-80 sm:border-[40px]" />

      <div className="pointer-events-none absolute -bottom-40 -right-24 h-72 w-72 rounded-full border-[35px] border-indigo-100/50 sm:h-96 sm:w-96 sm:border-[45px]" />

      <div className="pointer-events-none absolute right-[15%] top-[12%] hidden h-24 w-24 rounded-full border-[15px] border-blue-100/40 lg:block" />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xl shadow-blue-100/60 sm:rounded-3xl lg:max-w-[480px]">
        {/* Header */}
        <div className="bg-white">
          {/* Logo Section */}
          <div className="mx-4 mt-4 rounded-xl border-2 border-blue-600 bg-white px-4 py-5 sm:mx-5 sm:mt-5 sm:rounded-2xl sm:px-5 sm:py-6 lg:py-7">
            <div className="flex items-center justify-center gap-3 sm:gap-4">
              {/* Logo Icon */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-200 sm:h-14 sm:w-14 sm:rounded-2xl">
                <svg
                  className="h-7 w-7 text-white sm:h-8 sm:w-8"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 10.5 12 4l9 6.5" />
                  <path d="M5 10v9h14v-9" />
                  <path d="M9 19v-5h6v5" />
                  <path d="m9 10 2 2 4-4" />
                </svg>
              </div>

              {/* Brand Name */}
              <div className="text-left">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-800 sm:text-3xl">
                  Loan<span className="text-blue-600">AI</span>
                </h1>

                <p className="text-[9px] font-semibold uppercase tracking-[2px] text-slate-400 sm:text-[10px]">
                  Intelligent Banking
                </p>
              </div>
            </div>
          </div>

          {/* Welcome Section */}
          <div className="bg-white px-5 py-7 text-center sm:px-6 sm:py-9 lg:py-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-blue-600 sm:text-3xl lg:text-4xl">
              Welcome Back!
            </h2>

            <p className="mt-2 text-sm font-medium text-slate-400 sm:mt-3 sm:text-base">
              Sign in to access your LoanAI account.
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-7 lg:px-10">
          <div className="mb-6">
            <h3 className="text-lg font-bold text-slate-800 sm:text-xl">
              Sign In
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              Enter your account credentials below.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email Address
              </label>

              <div className="relative">
                <svg
                  className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                  className="w-full rounded-xl border border-blue-100 bg-slate-50/60 py-3.5 pl-12 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100/70"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Password
              </label>

              <div className="relative">
                <svg
                  className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="10" width="16" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-xl border border-blue-100 bg-slate-50/60 py-3.5 pl-12 pr-12 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100/70"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.2A11 11 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.1 2.1-2.1 3.1" />
                      <path d="M6.2 6.2C3.9 7.7 2.7 10 2.5 12c.5 1.3 1.5 2.8 3.2 4.1A10 10 0 0 0 12 19c1 0 2-.2 2.9-.5" />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700">
                <span className="font-bold">!</span>
                <p className="min-w-0 break-words">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-md shadow-blue-200 transition duration-300 hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In to LoanAI"}

              {!loading && (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              )}
            </button>
          </form>

          {/* Register Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-bold text-blue-600 transition hover:text-indigo-600"
              >
                Create Account
              </Link>
            </p>
          </div>

          {/* Footer */}
          <div className="mt-7 border-t border-blue-50 pt-5 text-center">
            <p className="text-xs leading-relaxed text-slate-400">
              Secure access to your AI-powered loan management portal.
            </p>

            <p className="mt-4 text-[10px] font-medium uppercase tracking-wider text-slate-400">
              LoanAI · Intelligent Banking · Version 1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
