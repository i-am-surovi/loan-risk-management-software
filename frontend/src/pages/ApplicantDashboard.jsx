import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";

const menuItems = [
  { name: "Dashboard", icon: "grid" },
  { name: "Loan Calculator", icon: "calculator" },
  { name: "Loan Products", icon: "bank" },
  { name: "Apply for Loan", icon: "file" },
  { name: "My Applications", icon: "list" },
  { name: "Settings", icon: "settings" },
];

function NavIcon({ type }) {
  const icons = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    list: (
      <>
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <circle cx="3.5" cy="6" r="0.8" />
        <circle cx="3.5" cy="12" r="0.8" />
        <circle cx="3.5" cy="18" r="0.8" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 3.1-.2-.1a1.7 1.7 0 0 0-1.8.2l-.2.1h-3.6l-.1-.2a1.7 1.7 0 0 0-1.5-1.1 1.7 1.7 0 0 0-1.5.8l-.1.2-3.1-1.8.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.2v-3.6l.2-.1a1.7 1.7 0 0 0 1.1-1.5 1.7 1.7 0 0 0-.8-1.5l-.2-.1 1.8-3.1.2.1a1.7 1.7 0 0 0 1.8-.2l.2-.1h3.6l.1.2a1.7 1.7 0 0 0 1.5 1.1 1.7 1.7 0 0 0 1.5-.8l.1-.2 3.1 1.8-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.2v3.6l-.2.1a1.7 1.7 0 0 0-.5 1.1Z" />
      </>
    ),
    calculator: (
      <>
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <line x1="8" y1="11" x2="10" y2="11" />
        <line x1="14" y1="11" x2="16" y2="11" />
        <line x1="8" y1="15" x2="10" y2="15" />
        <line x1="14" y1="15" x2="16" y2="15" />
        <line x1="8" y1="18" x2="10" y2="18" />
        <line x1="14" y1="18" x2="16" y2="18" />
      </>
    ),
    bank: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M4 10h16" />
        <path d="M5 10v9M9 10v9M15 10v9M19 10v9" />
        <path d="M3 21h18" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h8M8 17h8" />
      </>
    ),
  };

  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[type]}
    </svg>
  );
}

function StatCard({ title, value, description, color, icon }) {
  return (
    <div className="group rounded-2xl border border-blue-100/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-blue-100/60">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-800">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-400">{description}</p>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl border border-blue-50 bg-slate-50/70 p-3">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-700">
        {value !== null && value !== undefined && value !== ""
          ? String(value)
          : "—"}
      </p>
    </div>
  );
}

function getApplicationStatus(application) {
  return application.manager_decision || application.status || "Pending";
}

function StatusBadge({ status }) {
  const normalized = (status || "Pending").toLowerCase();

  const style =
    normalized === "approved"
      ? "bg-emerald-50 text-emerald-700"
      : normalized === "rejected"
        ? "bg-rose-50 text-rose-700"
        : normalized === "further review required"
          ? "bg-amber-50 text-amber-700"
          : "bg-blue-50 text-blue-700";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${style}`}
    >
      {status || "Pending"}
    </span>
  );
}

export default function ApplicantDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedApplication, setSelectedApplication] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch("/api/v1/my/loan-applications");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load applications.");
      }

      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleViewDetails = async (applicationId) => {
    try {
      setDetailLoading(true);
      setDetailError("");
      setSelectedApplication(null);

      const response = await apiFetch(
        `/api/v1/my/loan-applications/${applicationId}`,
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load application details.");
      }

      setSelectedApplication(data);
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleNavigation = (page) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-BD", {
      maximumFractionDigits: 2,
    });

  const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "N/A";

  const pendingCount = applications.filter(
    (item) => getApplicationStatus(item).toLowerCase() === "pending",
  ).length;

  const approvedCount = applications.filter(
    (item) => getApplicationStatus(item).toLowerCase() === "approved",
  ).length;

  const rejectedCount = applications.filter(
    (item) => getApplicationStatus(item).toLowerCase() === "rejected",
  ).length;

  const SidebarContent = () => (
    <>
      <div className="mb-12 flex items-center gap-3 px-2 pt-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-200">
          <svg
            className="h-7 w-7 text-white"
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

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-800">
            Loan<span className="text-blue-600">AI</span>
          </h1>
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-slate-400">
            Intelligent Banking
          </p>
        </div>
      </div>

      <div>
        <p className="mb-4 px-3 text-[11px] font-bold uppercase tracking-[1.8px] text-slate-400">
          Main Menu
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const isActive = activePage === item.name;

            return (
              <button
                key={item.name}
                onClick={() => handleNavigation(item.name)}
                className={`group flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-200"
                    : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                <NavIcon type={item.icon} />
                <span>{item.name}</span>

                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold text-slate-700">
            System Online
          </span>
        </div>

        <p className="text-xs leading-relaxed text-slate-500">
          Track your loan applications securely through LoanAI.
        </p>

        <p className="mt-3 text-[10px] font-medium text-slate-400">
          LoanAI · Version 1.0
        </p>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[#F3F7FF]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-blue-100 bg-white px-5 py-7 md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          <aside className="relative flex h-full w-72 flex-col bg-white px-5 py-7 shadow-2xl">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
            >
              ✕
            </button>

            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-blue-100 bg-white/90 px-5 py-4 backdrop-blur-xl md:px-9">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-blue-100 p-2 text-slate-600 hover:bg-blue-50 md:hidden"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

              <div>
                <h2 className="text-xl font-bold text-slate-800 md:text-2xl">
                  {activePage}
                </h2>
                <p className="mt-0.5 hidden text-xs text-slate-400 sm:block">
                  AI-Powered Loan Risk Assessment System
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 sm:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-emerald-700">
                  Online
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 rounded-full border border-blue-100 bg-white py-1.5 pl-1.5 pr-3 shadow-sm">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
                    {(user?.full_name || user?.name || "A")
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="hidden sm:block">
                    <p className="text-xs font-bold text-slate-700">
                      {user?.full_name || user?.name || "Applicant"}
                    </p>
                    <p className="text-[10px] text-slate-400">Applicant</p>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="rounded-lg bg-red-600 px-4 py-2 font-extrabold !text-white transition hover:bg-red-700"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-5 md:p-9">
          {/* Dashboard */}
          {activePage === "Dashboard" && (
            <>
              <section className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-[#1D4ED8] via-[#3768DB] to-[#6366F1] p-7 text-white shadow-xl shadow-blue-200/60 md:p-9">
                <div className="relative z-10 max-w-xl">
                  <p className="mb-2 text-sm font-medium text-blue-100">
                    Welcome to LoanAI
                  </p>

                  <h2 className="text-2xl font-bold leading-tight md:text-3xl">
                    Your Loan Journey,
                    <br />
                    All in One Place.
                  </h2>

                  <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100">
                    View your submitted loan applications, track their progress
                    and stay updated on bank decisions.
                  </p>

                  <button
                    onClick={() => handleNavigation("My Applications")}
                    className="mt-6 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50"
                  >
                    View My Applications →
                  </button>
                </div>

                <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-white/10" />
                <div className="absolute -bottom-32 right-28 h-64 w-64 rounded-full border-[30px] border-white/10" />

                <div className="absolute right-12 top-1/2 hidden -translate-y-1/2 lg:block">
                  <div className="flex h-36 w-36 items-center justify-center rounded-full border border-white/20 bg-white/10 backdrop-blur-sm">
                    <svg
                      className="h-20 w-20 text-white"
                      viewBox="0 0 100 100"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    >
                      <path d="M50 10 82 22v24c0 21-13 35-32 44C31 81 18 67 18 46V22L50 10Z" />
                      <path d="m34 49 11 11 22-24" />
                    </svg>
                  </div>
                </div>
              </section>

              <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-800">
                  Application Overview
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  A summary of your loan application activities
                </p>
              </div>

              {error && (
                <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Applications"
                  value={loading ? "—" : applications.length}
                  description="All your submitted applications"
                  color="bg-blue-50 text-blue-600"
                  icon={<NavIcon type="list" />}
                />

                <StatCard
                  title="Pending"
                  value={loading ? "—" : pendingCount}
                  description="Waiting for a bank decision"
                  color="bg-amber-50 text-amber-600"
                  icon={<span className="text-2xl">◷</span>}
                />

                <StatCard
                  title="Approved"
                  value={loading ? "—" : approvedCount}
                  description="Applications approved by the bank"
                  color="bg-emerald-50 text-emerald-600"
                  icon={<span className="text-2xl">✓</span>}
                />

                <StatCard
                  title="Rejected"
                  value={loading ? "—" : rejectedCount}
                  description="Applications not approved"
                  color="bg-rose-50 text-rose-600"
                  icon={<span className="text-2xl">!</span>}
                />
              </section>

              <section className="mt-8 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-800">Quick Actions</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Quickly access your applicant portal features.
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button
                    onClick={() => handleNavigation("Loan Calculator")}
                    className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Loan Calculator
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Calculate monthly installments and total repayment
                      </p>
                    </div>
                    <span className="text-xl text-blue-600">→</span>
                  </button>

                  <button
                    onClick={() => handleNavigation("Loan Products")}
                    className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Explore Loan Products
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        View available loan products and interest rates
                      </p>
                    </div>
                    <span className="text-xl text-blue-600">→</span>
                  </button>

                  <button
                    onClick={() => handleNavigation("Apply for Loan")}
                    className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Apply for Loan
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Submit a new loan application
                      </p>
                    </div>
                    <span className="text-xl text-blue-600">→</span>
                  </button>

                  <button
                    onClick={() => handleNavigation("My Applications")}
                    className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        My Applications
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Check application details and current status
                      </p>
                    </div>
                    <span className="text-xl text-blue-600">→</span>
                  </button>
                </div>
              </section>
            </>
          )}

          {/* My Applications */}
          {activePage === "My Applications" && (
            <section>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    My Loan Applications
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    View and track your submitted applications
                  </p>
                </div>

                <button
                  onClick={fetchApplications}
                  disabled={loading}
                  className="rounded-xl border border-blue-100 bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
                >
                  {loading ? "Loading..." : "↻ Refresh"}
                </button>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-blue-100 bg-white p-5">
                  <p className="text-xs text-slate-400">Total Applications</p>
                  <h3 className="mt-2 text-2xl font-bold text-slate-800">
                    {applications.length}
                  </h3>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-white p-5">
                  <p className="text-xs text-slate-400">Pending</p>
                  <h3 className="mt-2 text-2xl font-bold text-amber-600">
                    {pendingCount}
                  </h3>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-white p-5">
                  <p className="text-xs text-slate-400">Approved</p>
                  <h3 className="mt-2 text-2xl font-bold text-emerald-600">
                    {approvedCount}
                  </h3>
                </div>
              </div>

              {error && (
                <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                {loading ? (
                  <div className="p-12 text-center text-slate-500">
                    Loading your applications...
                  </div>
                ) : applications.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="mb-3 text-4xl text-blue-200">▤</div>
                    <h4 className="font-bold text-slate-800">
                      No Applications Found
                    </h4>
                    <p className="mt-2 text-xs text-slate-400">
                      Your submitted loan applications will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left">
                      <thead className="bg-blue-50/70 text-xs text-slate-500">
                        <tr>
                          {[
                            "Application ID",
                            "Applicant",
                            "Loan Amount",
                            "Tenure",
                            "Submission Date",
                            "Status",
                            "Action",
                          ].map((heading) => (
                            <th
                              key={heading}
                              className="px-5 py-4 font-semibold"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-blue-50">
                        {applications.map((item) => (
                          <tr
                            key={item.application_id}
                            className="transition hover:bg-blue-50/40"
                          >
                            <td className="px-5 py-4 text-sm font-semibold text-blue-600">
                              #{item.application_id}
                            </td>

                            <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                              {item.applicants?.[0]?.full_name || "Applicant"}
                            </td>

                            <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                              ৳ {formatMoney(item.loan_amount)}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-500">
                              {item.loan_term_months} months
                            </td>

                            <td className="px-5 py-4 text-xs text-slate-500">
                              {formatDate(item.created_at)}
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge
                                status={getApplicationStatus(item)}
                              />
                            </td>

                            <td className="px-5 py-4">
                              <button
                                onClick={() =>
                                  handleViewDetails(item.application_id)
                                }
                                disabled={detailLoading}
                                className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-600 hover:text-white disabled:opacity-50"
                              >
                                View Details →
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Settings */}
          {activePage === "Settings" && (
            <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <NavIcon type="settings" />
              </div>

              <h3 className="text-xl font-bold text-slate-800">Settings</h3>
              <p className="mt-2 text-sm text-slate-500">
                Applicant account settings will be available here.
              </p>
            </div>
          )}

          <footer className="mt-10 border-t border-blue-100 pt-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} LoanAI. AI-Powered Loan Risk Assessment
            System.
          </footer>
        </div>
      </main>

      {/* Application Details Modal */}
      {(detailLoading || selectedApplication || detailError) && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedApplication(null);
              setDetailError("");
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-blue-100 bg-white px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Application Details
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Complete loan and applicant information
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedApplication(null);
                  setDetailError("");
                }}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {detailLoading ? (
              <div className="p-16 text-center text-slate-500">
                Loading application details...
              </div>
            ) : detailError ? (
              <div className="p-8">
                <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                  {detailError}
                </p>
              </div>
            ) : selectedApplication ? (
              <div className="space-y-7 p-6">
                <section className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-400">
                        Application Status
                      </p>
                      <div className="mt-2">
                        <StatusBadge
                          status={getApplicationStatus(selectedApplication)}
                        />
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-slate-400">
                        Requested Loan Amount
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-slate-800">
                        ৳ {formatMoney(selectedApplication.loan_amount)}
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <h4 className="mb-4 font-bold text-blue-700">
                    Loan Information
                  </h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailItem
                      label="Application ID"
                      value={selectedApplication.application_id}
                    />
                    <DetailItem
                      label="Loan Product ID"
                      value={selectedApplication.loan_product_id}
                    />
                    <DetailItem
                      label="Loan Tenure"
                      value={`${selectedApplication.loan_term_months} months`}
                    />
                    <DetailItem
                      label="Monthly Income"
                      value={`৳ ${formatMoney(selectedApplication.total_monthly_income)}`}
                    />
                    <DetailItem
                      label="Other Monthly Income"
                      value={`৳ ${formatMoney(selectedApplication.other_monthly_income)}`}
                    />
                    <DetailItem
                      label="Existing Monthly Installments"
                      value={`৳ ${formatMoney(selectedApplication.existing_monthly_installments)}`}
                    />
                    <DetailItem
                      label="Credit Card Limit"
                      value={`৳ ${formatMoney(selectedApplication.credit_card_limit)}`}
                    />
                    <DetailItem
                      label="Has Existing Loan?"
                      value={
                        selectedApplication.has_existing_loan ? "Yes" : "No"
                      }
                    />
                    <DetailItem
                      label="Submission Date"
                      value={formatDate(selectedApplication.created_at)}
                    />
                  </div>
                </section>

                <section>
                  <h4 className="mb-4 font-bold text-blue-700">
                    Applicant Information
                  </h4>

                  <div className="space-y-4">
                    {(selectedApplication.applicants || []).map(
                      (applicant, index) => (
                        <div
                          key={applicant.id || index}
                          className="rounded-xl border border-blue-100 bg-blue-50/40 p-5"
                        >
                          <h5 className="mb-4 font-bold text-slate-700">
                            Applicant {index + 1}
                          </h5>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            <DetailItem
                              label="Full Name"
                              value={applicant.full_name}
                            />
                            <DetailItem label="Email" value={applicant.email} />
                            <DetailItem
                              label="Mobile Number"
                              value={applicant.mobile_number}
                            />
                            <DetailItem
                              label="Date of Birth"
                              value={applicant.date_of_birth}
                            />
                            <DetailItem
                              label="Nationality"
                              value={applicant.nationality}
                            />
                            <DetailItem
                              label="Profession"
                              value={applicant.profession}
                            />
                            <DetailItem
                              label="Organization"
                              value={applicant.organization_name}
                            />
                            <DetailItem
                              label="Work Experience"
                              value={
                                applicant.work_experience_months != null
                                  ? `${applicant.work_experience_months} months`
                                  : null
                              }
                            />
                            <DetailItem
                              label="Address"
                              value={[
                                applicant.house_number,
                                applicant.road_number,
                                applicant.area,
                                applicant.city,
                                applicant.country,
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            />
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </section>

                <section>
                  <h4 className="mb-3 font-bold text-blue-700">
                    Bank Manager's Remarks
                  </h4>

                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-5 text-sm leading-relaxed text-slate-600">
                    {selectedApplication.manager_remarks ||
                      "No remarks have been provided yet."}
                  </div>
                </section>
              </div>
            ) : null}

            <div className="flex justify-end border-t border-blue-100 px-6 py-4">
              <button
                onClick={() => {
                  setSelectedApplication(null);
                  setDetailError("");
                }}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
