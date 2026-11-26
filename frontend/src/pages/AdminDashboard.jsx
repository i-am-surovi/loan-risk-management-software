import { useCallback, useEffect, useState } from "react";
import LoanForm from "../components/LoanForm";
import PredictionHistory from "../components/PredictionHistory";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", icon: "grid" },
  { name: "Loan Application", icon: "list" },
  { name: "Loan Products", icon: "bank" },
  { name: "Loan Assessment", icon: "calculator" },
  { name: "Prediction History", icon: "history" },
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
    calculator: (
      <>
        <rect x="5" y="2.5" width="14" height="19" rx="2" />
        <path d="M8 6h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h2m4 0h2" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    bank: (
      <>
        <path d="M3 10h18L12 3 3 10Z" />
        <path d="M5 10v9M9 10v9M15 10v9M19 10v9M3 21h18" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 3.1-.2-.1a1.7 1.7 0 0 0-1.8.2l-.2.1h-3.6l-.1-.2a1.7 1.7 0 0 0-1.5-1.1 1.7 1.7 0 0 0-1.5.8l-.1.2-3.1-1.8.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.2v-3.6l.2-.1a1.7 1.7 0 0 0 1.1-1.5 1.7 1.7 0 0 0-.8-1.5l-.2-.1 1.8-3.1.2.1a1.7 1.7 0 0 0 1.8-.2l.2-.1h3.6l.1.2a1.7 1.7 0 0 0 1.5 1.1 1.7 1.7 0 0 0 1.5-.8l.1-.2 3.1 1.8-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.2v3.6l-.2.1a1.7 1.7 0 0 0-.5 1.1Z" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
  };

  return (
    <svg
      className="w-5 h-5"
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

function StatCard({ title, value, icon, color, description }) {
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

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return "";

  const birthDate = new Date(dateOfBirth);
  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
}

export default function AdminDashboard() {
  const { user, logout, role, refreshUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pageRoutes = {
    "/admin/dashboard": "Dashboard",
    "/admin/applications": "Loan Application",
    "/admin/products": "Loan Products",
    "/admin/assessment": "Loan Assessment",
    "/admin/predictions": "Prediction History",
    "/admin/settings": "Settings",
  };

  const activePage = pageRoutes[location.pathname] || "Dashboard";

  const [stats, setStats] = useState({
    total: 0,
    lowRisk: 0,
    highRisk: 0,
  });

  const [assessmentForm, setAssessmentForm] = useState({
    Age: "",
    Income: "",
    LoanAmount: "",
    CreditScore: "",
    MonthsEmployed: "",
    NumCreditLines: "",
    InterestRate: "",
    LoanTerm: "",
    Education: "",
    EmploymentType: "",
    MaritalStatus: "",
    HasMortgage: "",
    HasDependents: "",
    LoanPurpose: "",
    HasCoSigner: "",
  });

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productError, setProductError] = useState("");
  const [productMessage, setProductMessage] = useState("");

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productSaving, setProductSaving] = useState(false);

  const initialProductForm = {
    product_name: "",
    description: "",
    annual_interest_rate: "",
    min_loan_amount: "",
    max_loan_amount: "",
    min_tenure_months: "",
    max_tenure_months: "",
    processing_fee_percentage: "0",
  };

  const [productForm, setProductForm] = useState(initialProductForm);

  const [assessmentHistory, setAssessmentHistory] = useState([]);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentSaving, setAssessmentSaving] = useState(false);
  const [assessmentError, setAssessmentError] = useState("");
  const [assessmentMessage, setAssessmentMessage] = useState("");

  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [applicationError, setApplicationError] = useState("");

  const [profileForm, setProfileForm] = useState({
    full_name: "",
    designation: "",
    employee_id: "",
    phone_number: "",
  });

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [managerDecision, setManagerDecision] = useState("");
  const [managerRemarks, setManagerRemarks] = useState("");
  const [decisionSaving, setDecisionSaving] = useState(false);
  const [decisionMessage, setDecisionMessage] = useState("");
  const [decisionError, setDecisionError] = useState("");

  const [selectedApplication, setSelectedApplication] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [predictions, setPredictions] = useState([]);
  const [notificationPreferences, setNotificationPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem(
        "loanai_admin_notification_preferences",
      );

      return saved
        ? JSON.parse(saved)
        : {
            newApplications: true,
            assessmentUpdates: true,
            decisionUpdates: true,
          };
    } catch {
      return {
        newApplications: true,
        assessmentUpdates: true,
        decisionUpdates: true,
      };
    }
  });

  const fetchStats = useCallback(async () => {
    try {
      const response = await apiFetch("/api/v1/predictions");

      if (!response.ok) {
        throw new Error("Failed to fetch predictions");
      }

      const data = await response.json();
      const predictionRecords = data.predictions || [];

      setPredictions(predictionRecords);

      setStats({
        total: predictionRecords.length,
        lowRisk: predictionRecords.filter((item) => item.risk === "Low Risk")
          .length,
        highRisk: predictionRecords.filter((item) => item.risk === "High Risk")
          .length,
      });
    } catch (error) {
      console.error("Error fetching predictions:", error);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductError("");

    try {
      const response = await apiFetch("/api/v1/products");

      if (!response.ok) {
        throw new Error("Failed to fetch loan products.");
      }

      const data = await response.json();

      setProducts(data.products || []);
    } catch (error) {
      setProductError(error.message);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const openCreateProductForm = () => {
    setEditingProduct(null);
    setProductForm(initialProductForm);
    setProductError("");
    setProductMessage("");
    setShowProductForm(true);
  };

  const openEditProductForm = (product) => {
    setEditingProduct(product);

    setProductForm({
      product_name: product.product_name || "",
      description: product.description || "",
      annual_interest_rate: String(product.annual_interest_rate),
      min_loan_amount: String(product.min_loan_amount),
      max_loan_amount: String(product.max_loan_amount),
      min_tenure_months: String(product.min_tenure_months),
      max_tenure_months: String(product.max_tenure_months),
      processing_fee_percentage: String(product.processing_fee_percentage ?? 0),
    });

    setProductError("");
    setProductMessage("");
    setShowProductForm(true);
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      product_name: productForm.product_name.trim(),
      description: productForm.description.trim() || null,
      annual_interest_rate: Number(productForm.annual_interest_rate),
      min_loan_amount: Number(productForm.min_loan_amount),
      max_loan_amount: Number(productForm.max_loan_amount),
      min_tenure_months: Number(productForm.min_tenure_months),
      max_tenure_months: Number(productForm.max_tenure_months),
      processing_fee_percentage: Number(productForm.processing_fee_percentage),
    };

    if (
      !payload.product_name ||
      payload.annual_interest_rate <= 0 ||
      payload.min_loan_amount <= 0 ||
      payload.max_loan_amount < payload.min_loan_amount ||
      payload.min_tenure_months <= 0 ||
      payload.max_tenure_months < payload.min_tenure_months ||
      payload.processing_fee_percentage < 0
    ) {
      setProductError("Please enter valid product information.");
      return;
    }

    setProductSaving(true);
    setProductError("");
    setProductMessage("");

    try {
      const response = await apiFetch(
        editingProduct
          ? `/api/v1/products/${editingProduct.id}`
          : "/api/v1/products",
        {
          method: editingProduct ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to save product.");
      }

      setProductMessage(data.message || "Product saved successfully.");

      setShowProductForm(false);
      setEditingProduct(null);
      setProductForm(initialProductForm);

      await fetchProducts();
    } catch (error) {
      setProductError(error.message);
    } finally {
      setProductSaving(false);
    }
  };

  const handleProductStatus = async (product) => {
    const action = product.is_active ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this product?`)) {
      return;
    }

    setProductError("");
    setProductMessage("");

    try {
      const response = await apiFetch(
        `/api/v1/products/${product.id}`,
        product.is_active
          ? { method: "DELETE" }
          : {
              method: "PUT",
              body: JSON.stringify({ is_active: true }),
            },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to update product status.");
      }

      setProductMessage(data.message || "Product status updated.");

      await fetchProducts();
    } catch (error) {
      setProductError(error.message);
    }
  };

  const fetchApplications = useCallback(async () => {
    setApplicationsLoading(true);
    setApplicationError("");

    try {
      const response = await apiFetch("/api/v1/loan-applications");

      if (!response.ok) {
        throw new Error("Failed to fetch loan applications");
      }

      const data = await response.json();

      setApplications(Array.isArray(data) ? data : data.applications || []);
    } catch (error) {
      console.error("Error fetching applications:", error);
      setApplicationError(error.message);
    } finally {
      setApplicationsLoading(false);
    }
  }, []);

  const fetchAssessmentHistory = async (applicationId) => {
    setAssessmentLoading(true);
    setAssessmentError("");

    try {
      const response = await apiFetch(
        `/api/v1/loan-applications/${applicationId}/assessments`,
      );

      if (!response.ok) {
        throw new Error("Failed to load assessment history.");
      }

      const data = await response.json();

      setAssessmentHistory(data.assessments || []);
    } catch (error) {
      setAssessmentError(error.message);
    } finally {
      setAssessmentLoading(false);
    }
  };

  const fetchApplicationDetails = async (applicationId) => {
    setDetailsLoading(true);
    setDetailsError("");
    setSelectedApplication(null);

    try {
      const response = await apiFetch(
        `/api/v1/loan-applications/${applicationId}`,
      );
      if (!response.ok) {
        throw new Error("Failed to fetch application details");
      }

      const data = await response.json();

      setSelectedApplication(data);

      const applicant = data.applicants?.[0] || {};

      setAssessmentForm({
        Age: calculateAge(applicant.date_of_birth),
        Income: data.total_monthly_income
          ? Math.round(data.total_monthly_income * 12)
          : "",
        LoanAmount: data.loan_amount || "",
        CreditScore: "",
        MonthsEmployed: applicant.work_experience_months || "",
        NumCreditLines: "",
        InterestRate: "",
        LoanTerm: data.loan_term_months || "",
        Education: "",
        EmploymentType: "",
        MaritalStatus: "",
        HasMortgage: "",
        HasDependents: "",
        LoanPurpose: "",
        HasCoSigner: "",
      });

      setAssessmentHistory([]);
      setAssessmentMessage("");
      setAssessmentError("");

      fetchAssessmentHistory(applicationId);

      setManagerDecision(
        data.manager_decision && data.manager_decision !== "Pending"
          ? data.manager_decision
          : "",
      );

      setManagerRemarks(data.manager_remarks || "");
      setDecisionMessage("");
      setDecisionError("");

      setSelectedApplication(data);

      setManagerDecision(
        data.manager_decision && data.manager_decision !== "Pending"
          ? data.manager_decision
          : "",
      );

      setManagerRemarks(data.manager_remarks || "");
      setDecisionMessage("");
      setDecisionError("");
    } catch (error) {
      console.error("Error fetching application details:", error);
      setDetailsError(error.message);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleSubmitDecision = async () => {
    if (!managerDecision) {
      setDecisionError("Please select a decision.");
      return;
    }

    if (!selectedApplication?.application_id) {
      setDecisionError("Application ID not found.");
      return;
    }

    setDecisionSaving(true);
    setDecisionError("");
    setDecisionMessage("");

    try {
      const response = await apiFetch(
        `/api/v1/loan-applications/${selectedApplication.application_id}/decision`,
        {
          method: "PUT",
          body: JSON.stringify({
            decision: managerDecision,
            remarks: managerRemarks,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to update decision.");
      }

      setSelectedApplication((previous) => ({
        ...previous,
        status: data.status,
        manager_decision: data.manager_decision,
        manager_remarks: data.manager_remarks,
      }));

      setDecisionMessage("Manager decision updated successfully!");

      await fetchApplications();
    } catch (error) {
      setDecisionError(error.message);
    } finally {
      setDecisionSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    const newPassword = passwordForm.new_password;

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters long.");
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      setPasswordError("Password must contain at least one uppercase letter.");
      return;
    }

    if (!/[a-z]/.test(newPassword)) {
      setPasswordError("Password must contain at least one lowercase letter.");
      return;
    }

    if (!/[0-9]/.test(newPassword)) {
      setPasswordError("Password must contain at least one number.");
      return;
    }

    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      setPasswordError("Password must contain at least one special character.");
      return;
    }

    setPasswordSaving(true);

    try {
      const token = localStorage.getItem(`${role}_token`);

      const response = await fetch(
        "http://127.0.0.1:8000/api/v1/auth/change-password",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            current_password: passwordForm.current_password,
            new_password: passwordForm.new_password,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to change password.");
      }

      setPasswordMessage(data.message || "Password changed successfully!");

      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleRunAssessment = async (e) => {
    e.preventDefault();

    if (!selectedApplication) return;

    const applicant = selectedApplication.applicants?.[0];

    if (!applicant?.id) {
      setAssessmentError("Applicant ID not found.");
      return;
    }

    const numericFields = [
      "Age",
      "Income",
      "LoanAmount",
      "CreditScore",
      "MonthsEmployed",
      "NumCreditLines",
      "InterestRate",
      "LoanTerm",
    ];

    for (const field of numericFields) {
      if (
        assessmentForm[field] === "" ||
        !Number.isFinite(Number(assessmentForm[field]))
      ) {
        setAssessmentError(`Please enter a valid ${field}.`);
        return;
      }
    }

    if (
      Number(assessmentForm.Age) <= 0 ||
      Number(assessmentForm.Income) <= 0 ||
      Number(assessmentForm.LoanAmount) <= 0 ||
      Number(assessmentForm.CreditScore) <= 0 ||
      Number(assessmentForm.LoanTerm) <= 0 ||
      Number(assessmentForm.NumCreditLines) < 0 ||
      Number(assessmentForm.MonthsEmployed) < 0 ||
      Number(assessmentForm.InterestRate) < 0
    ) {
      setAssessmentError("Please check the numeric input values.");
      return;
    }

    const requiredSelections = [
      "Education",
      "EmploymentType",
      "MaritalStatus",
      "HasMortgage",
      "HasDependents",
      "LoanPurpose",
      "HasCoSigner",
    ];

    for (const field of requiredSelections) {
      if (!assessmentForm[field]) {
        setAssessmentError(`Please select ${field}.`);
        return;
      }
    }

    const payload = {
      applicant_id: applicant.id,
      Age: Number(assessmentForm.Age),
      Income: Number(assessmentForm.Income),
      LoanAmount: Number(assessmentForm.LoanAmount),
      CreditScore: Number(assessmentForm.CreditScore),
      MonthsEmployed: Number(assessmentForm.MonthsEmployed),
      NumCreditLines: Number(assessmentForm.NumCreditLines),
      InterestRate: Number(assessmentForm.InterestRate),
      LoanTerm: Number(assessmentForm.LoanTerm),
      Education: assessmentForm.Education,
      EmploymentType: assessmentForm.EmploymentType,
      MaritalStatus: assessmentForm.MaritalStatus,
      HasMortgage: assessmentForm.HasMortgage,
      HasDependents: assessmentForm.HasDependents,
      LoanPurpose: assessmentForm.LoanPurpose,
      HasCoSigner: assessmentForm.HasCoSigner,
    };

    setAssessmentSaving(true);
    setAssessmentError("");
    setAssessmentMessage("");

    try {
      const response = await apiFetch(
        `/api/v1/loan-applications/${selectedApplication.application_id}/assessments`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "AI assessment failed.");
      }

      setAssessmentMessage("AI assessment completed successfully!");

      await fetchAssessmentHistory(selectedApplication.application_id);
    } catch (error) {
      setAssessmentError(error.message);
    } finally {
      setAssessmentSaving(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || "",
        designation: user.profile?.designation || "",
        employee_id: user.profile?.employee_id || "",
        phone_number: user.profile?.phone_number || "",
      });
    }
  }, [user]);

  useEffect(() => {
    if (activePage === "Loan Products") {
      fetchProducts();
    }
  }, [activePage, fetchProducts]);

  useEffect(() => {
    if (activePage === "Dashboard") {
      fetchApplications();
      fetchStats();
    }
  }, [activePage, fetchApplications, fetchStats]);

  useEffect(() => {
    if (location.pathname === "/admin") {
      navigate("/admin/dashboard", { replace: true });
    } else if (!pageRoutes[location.pathname]) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (activePage === "Loan Application") {
      fetchApplications();
    }
  }, [activePage, fetchApplications]);

  useEffect(() => {
    localStorage.setItem(
      "loanai_admin_notification_preferences",
      JSON.stringify(notificationPreferences),
    );
  }, [notificationPreferences]);

  const handleNavigation = (page) => {
    const routes = {
      Dashboard: "/admin/dashboard",
      "Loan Application": "/admin/applications",
      "Loan Products": "/admin/products",
      "Loan Assessment": "/admin/assessment",
      "Prediction History": "/admin/predictions",
      Settings: "/admin/settings",
    };

    navigate(routes[page] || "/admin/dashboard");
    setMobileMenuOpen(false);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    setProfileSaving(true);
    setProfileMessage("");
    setProfileError("");

    try {
      const token = localStorage.getItem(`${role}_token`);

      const response = await fetch(
        "http://127.0.0.1:8000/api/v1/profile/admin",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(profileForm),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to update profile.");
      }

      await refreshUser();

      setProfileMessage(data.message || "Profile updated successfully!");
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileSaving(false);
    }
  };

  const getStatusStyle = (status) => {
    switch ((status || "Pending").toLowerCase()) {
      case "approved":
        return "bg-emerald-50 text-emerald-700";
      case "rejected":
        return "bg-rose-50 text-rose-700";
      case "further review required":
        return "bg-amber-50 text-amber-700";
      default:
        return "bg-blue-50 text-blue-700";
    }
  };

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
          AI-powered loan risk assessment is ready.
        </p>
        <p className="mt-3 text-[10px] font-medium text-slate-400">
          LoanAI · Version 1.0
        </p>
      </div>
    </>
  );

  const totalApplications = applications.length;

  const pendingApplications = applications.filter(
    (app) => (app.status || "Pending").toLowerCase() === "pending",
  ).length;

  const approvedApplications = applications.filter(
    (app) => (app.status || "").toLowerCase() === "approved",
  ).length;

  const rejectedApplications = applications.filter(
    (app) => (app.status || "").toLowerCase() === "rejected",
  ).length;

  const approvedAmount = applications
    .filter((app) => (app.status || "").toLowerCase() === "approved")
    .reduce((total, app) => total + Number(app.loan_amount || 0), 0);

  const applicationStatusData = [
    { label: "Approved", count: approvedApplications, color: "#2563EB" },
    { label: "Pending", count: pendingApplications, color: "#E9A23B" },
    { label: "Rejected", count: rejectedApplications, color: "#E45B68" },
  ];

  const recentApplications = [...applications]
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 5);

  const monthlyApplications = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));

    const count = applications.filter((app) => {
      if (!app.created_at) return false;

      const appDate = new Date(app.created_at);

      return (
        appDate.getFullYear() === date.getFullYear() &&
        appDate.getMonth() === date.getMonth()
      );
    }).length;

    return {
      label: date.toLocaleString("en-US", { month: "short" }),
      count,
    };
  });

  const maxMonthlyApplications = Math.max(
    ...monthlyApplications.map((item) => item.count),
    1,
  );

  const riskTotal = stats.lowRisk + stats.highRisk;

  const lowRiskPercentage = riskTotal ? (stats.lowRisk / riskTotal) * 100 : 0;

  const highRiskPercentage = riskTotal ? (stats.highRisk / riskTotal) * 100 : 0;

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
                      {user?.full_name || user?.name || "Admin"}
                    </p>
                    <p className="text-[10px] text-slate-400">Administrator</p>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="bg-red-600 hover:bg-red-700 !text-white !font-extrabold px-4 py-2 rounded-lg transition"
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
            <div className="space-y-6">
              {/* Dashboard Header */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-2xl font-bold text-[#17365F]">
                    Analytics Overview
                  </h2>
                  <p className="mt-1 text-sm text-[#8292A9]">
                    Monitor loan applications and AI risk assessment performance
                  </p>
                </div>

                <button
                  onClick={() => {
                    fetchApplications();
                    fetchStats();
                  }}
                  className="rounded-xl border border-[#DCE6F5] bg-white px-4 py-2.5 text-sm font-semibold text-[#315FAD] shadow-sm transition hover:bg-blue-50"
                >
                  ↻ Refresh Data
                </button>
              </div>

              {/* KPI Cards */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {/* Total Applications */}
                <div className="rounded-2xl border border-[#E6EDF7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#8292A9]">
                      Total Applications
                    </p>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                      📋
                    </div>
                  </div>
                  <h3 className="mt-4 text-3xl font-bold text-[#17365F]">
                    {totalApplications.toLocaleString()}
                  </h3>
                  <p className="mt-2 text-xs text-[#91A0B5]">
                    All submitted loan applications
                  </p>
                </div>

                {/* Approved Amount */}
                <div className="rounded-2xl border border-[#E6EDF7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#8292A9]">
                      Approved Loan Amount
                    </p>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                      ৳
                    </div>
                  </div>
                  <h3 className="mt-4 break-words text-2xl font-bold text-[#2563EB]">
                    ৳{approvedAmount.toLocaleString("en-BD")}
                  </h3>
                  <p className="mt-2 text-xs text-[#91A0B5]">
                    Total amount of approved applications
                  </p>
                </div>

                {/* Pending Applications */}
                <div className="rounded-2xl border border-[#E6EDF7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#8292A9]">
                      Pending Applications
                    </p>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-xl">
                      ⏳
                    </div>
                  </div>
                  <h3 className="mt-4 text-3xl font-bold text-[#E9A23B]">
                    {pendingApplications.toLocaleString()}
                  </h3>
                  <p className="mt-2 text-xs text-[#91A0B5]">
                    Awaiting administrative decision
                  </p>
                </div>

                {/* AI Predictions */}
                <div className="rounded-2xl border border-[#E6EDF7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-[#8292A9]">
                      AI Predictions
                    </p>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-xl">
                      🤖
                    </div>
                  </div>
                  <h3 className="mt-4 text-3xl font-bold text-[#7655C8]">
                    {stats.total.toLocaleString()}
                  </h3>
                  <p className="mt-2 text-xs text-[#91A0B5]">
                    Total AI risk assessments
                  </p>
                </div>
              </section>

              {/* Application Analytics */}
              <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                {/* Application Status */}
                <div className="rounded-2xl border border-[#E6EDF7] bg-white p-5 sm:p-6">
                  <div className="mb-6">
                    <h3 className="font-bold text-[#17365F]">
                      Application Status Distribution
                    </h3>
                    <p className="mt-1 text-xs text-[#91A0B5]">
                      Breakdown of all loan applications
                    </p>
                  </div>

                  <div className="space-y-5">
                    {applicationStatusData.map((item) => {
                      const percentage = totalApplications
                        ? (item.count / totalApplications) * 100
                        : 0;

                      return (
                        <div key={item.label}>
                          <div className="mb-2 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="text-sm font-medium text-[#536781]">
                                {item.label}
                              </span>
                            </div>

                            <span className="text-sm font-bold text-[#17365F]">
                              {item.count}{" "}
                              <span className="font-normal text-[#91A0B5]">
                                ({percentage.toFixed(1)}%)
                              </span>
                            </span>
                          </div>

                          <div className="h-3 overflow-hidden rounded-full bg-[#F0F3F8]">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: item.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-7 grid grid-cols-3 gap-2 border-t border-[#EDF1F7] pt-5 text-center">
                    <div>
                      <p className="text-xl font-bold text-[#2563EB]">
                        {approvedApplications}
                      </p>
                      <p className="mt-1 text-xs text-[#91A0B5]">Approved</p>
                    </div>
                    <div>
                      <p className="text-xl font-bold text-[#E9A23B]">
                        {pendingApplications}
                      </p>
                      <p className="mt-1 text-xs text-[#91A0B5]">Pending</p>
                    </div>
                    <div>
                      <p className="text-xl font-bold text-[#E45B68]">
                        {rejectedApplications}
                      </p>
                      <p className="mt-1 text-xs text-[#91A0B5]">Rejected</p>
                    </div>
                  </div>
                </div>

                {/* AI Risk Distribution */}
                <div className="rounded-2xl border border-[#E6EDF7] bg-white p-5 sm:p-6">
                  <div className="mb-6">
                    <h3 className="font-bold text-[#17365F]">
                      AI Risk Distribution
                    </h3>
                    <p className="mt-1 text-xs text-[#91A0B5]">
                      Risk classification from AI predictions
                    </p>
                  </div>

                  <div className="flex flex-col items-center justify-center gap-7 sm:flex-row sm:gap-10">
                    <div
                      className="relative flex h-44 w-44 shrink-0 items-center justify-center rounded-full"
                      style={{
                        background:
                          riskTotal > 0
                            ? `conic-gradient(#2563EB 0% ${lowRiskPercentage}%, #E45B68 ${lowRiskPercentage}% 100%)`
                            : "#EDF1F7",
                      }}
                    >
                      <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-3xl font-bold text-[#17365F]">
                          {riskTotal}
                        </span>
                        <span className="text-xs text-[#91A0B5]">
                          Predictions
                        </span>
                      </div>
                    </div>

                    <div className="w-full space-y-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-medium text-[#536781]">
                            <span className="h-3 w-3 rounded-full bg-[#2563EB]" />
                            Low Risk
                          </span>
                          <span className="font-bold text-[#17365F]">
                            {stats.lowRisk}
                          </span>
                        </div>
                        <p className="mt-1 pl-5 text-xs text-[#91A0B5]">
                          {lowRiskPercentage.toFixed(1)}% of predictions
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-medium text-[#536781]">
                            <span className="h-3 w-3 rounded-full bg-[#E45B68]" />
                            High Risk
                          </span>
                          <span className="font-bold text-[#17365F]">
                            {stats.highRisk}
                          </span>
                        </div>
                        <p className="mt-1 pl-5 text-xs text-[#91A0B5]">
                          {highRiskPercentage.toFixed(1)}% of predictions
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 rounded-xl bg-[#F6F8FC] p-4">
                    <p className="text-xs leading-5 text-[#8292A9]">
                      This chart represents AI-generated risk classifications.
                      It does not represent final loan approval decisions.
                    </p>
                  </div>
                </div>
              </section>

              {/* Monthly Application Trend */}
              <section className="rounded-2xl border border-[#E6EDF7] bg-white p-5 sm:p-6">
                <div className="mb-7">
                  <h3 className="font-bold text-[#17365F]">
                    Monthly Application Trend
                  </h3>
                  <p className="mt-1 text-xs text-[#91A0B5]">
                    Application volume over the last six months
                  </p>
                </div>

                <div className="flex h-52 items-end justify-around gap-3 border-b border-l border-[#E8EDF5] px-2 sm:px-6">
                  {monthlyApplications.map((item) => {
                    const height = item.count
                      ? Math.max((item.count / maxMonthlyApplications) * 100, 5)
                      : 0;

                    return (
                      <div
                        key={item.label}
                        className="flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <span className="mb-2 text-xs font-semibold text-[#536781]">
                          {item.count}
                        </span>

                        <div
                          className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-[#315FAD] to-[#6D9EF0] transition-all duration-500"
                          style={{ height: `${height}%` }}
                        />

                        <span className="mt-3 text-xs font-medium text-[#8292A9]">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Recent Applications */}
              <section className="overflow-hidden rounded-2xl border border-[#E6EDF7] bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-[#EDF1F7] p-5 sm:flex-row sm:items-center sm:px-6">
                  <div>
                    <h3 className="font-bold text-[#17365F]">
                      Recent Applications
                    </h3>
                    <p className="mt-1 text-xs text-[#91A0B5]">
                      Latest submitted loan applications
                    </p>
                  </div>

                  <button
                    onClick={() => handleNavigation("Loan Application")}
                    className="text-sm font-semibold text-[#315FAD] hover:underline"
                  >
                    View All Applications →
                  </button>
                </div>

                {applicationsLoading ? (
                  <div className="p-8 text-center text-sm text-[#8292A9]">
                    Loading applications...
                  </div>
                ) : recentApplications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#8292A9]">
                    No applications available yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left">
                      <thead className="bg-[#F8FAFD]">
                        <tr className="text-xs text-[#8292A9]">
                          <th className="px-6 py-4 font-semibold">Applicant</th>
                          <th className="px-6 py-4 font-semibold">
                            Loan Amount
                          </th>
                          <th className="px-6 py-4 font-semibold">Date</th>
                          <th className="px-6 py-4 font-semibold">Status</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#EDF1F7]">
                        {recentApplications.map((app, index) => {
                          const status = app.status || "Pending";
                          const normalizedStatus = status.toLowerCase();

                          const statusStyle =
                            normalizedStatus === "approved"
                              ? "bg-blue-50 text-blue-700"
                              : normalizedStatus === "rejected"
                                ? "bg-rose-50 text-rose-700"
                                : normalizedStatus === "further review required"
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-slate-100 text-slate-600";

                          const applicantName =
                            app.applicant_name ||
                            app.full_name ||
                            app.applicant?.full_name ||
                            app.applicant?.name ||
                            "Applicant";

                          return (
                            <tr key={app.application_id || app.id || index}>
                              <td className="px-6 py-4">
                                <p className="text-sm font-semibold text-[#17365F]">
                                  {applicantName}
                                </p>
                                <p className="mt-1 text-xs text-[#91A0B5]">
                                  ID: {app.application_id || app.id || "—"}
                                </p>
                              </td>

                              <td className="px-6 py-4 text-sm font-semibold text-[#315FAD]">
                                ৳
                                {Number(app.loan_amount || 0).toLocaleString(
                                  "en-BD",
                                )}
                              </td>

                              <td className="px-6 py-4 text-sm text-[#536781]">
                                {app.created_at
                                  ? new Date(
                                      app.created_at,
                                    ).toLocaleDateString()
                                  : "—"}
                              </td>

                              <td className="px-6 py-4">
                                <span
                                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle}`}
                                >
                                  {status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Loan Application */}
          {activePage === "Loan Application" && (
            <section>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    All Loan Applications
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Review applications submitted by applicants
                  </p>
                </div>

                <button
                  onClick={fetchApplications}
                  disabled={applicationsLoading}
                  className="rounded-xl border border-blue-100 bg-white px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
                >
                  {applicationsLoading ? "Loading..." : "↻ Refresh"}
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
                    {
                      applications.filter(
                        (app) =>
                          (app.status || "Pending").toLowerCase() === "pending",
                      ).length
                    }
                  </h3>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-white p-5">
                  <p className="text-xs text-slate-400">Approved</p>
                  <h3 className="mt-2 text-2xl font-bold text-blue-600">
                    {
                      applications.filter(
                        (app) =>
                          (app.status || "").toLowerCase() === "approved",
                      ).length
                    }
                  </h3>
                </div>
              </div>

              {applicationError && (
                <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                  {applicationError}
                </div>
              )}

              <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                {applicationsLoading ? (
                  <div className="p-12 text-center text-slate-500">
                    Loading applications...
                  </div>
                ) : applications.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="mb-3 text-4xl text-blue-200">▤</div>
                    <h4 className="font-bold text-slate-800">
                      No Applications Found
                    </h4>
                    <p className="mt-2 text-xs text-slate-400">
                      Submitted loan applications will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] text-left">
                      <thead className="bg-blue-50/70 text-xs text-slate-500">
                        <tr>
                          <th className="px-5 py-4 font-semibold">
                            Application ID
                          </th>
                          <th className="px-5 py-4 font-semibold">Applicant</th>
                          <th className="px-5 py-4 font-semibold">
                            Loan Amount
                          </th>
                          <th className="px-5 py-4 font-semibold">Tenure</th>
                          <th className="px-5 py-4 font-semibold">Status</th>
                          <th className="px-5 py-4 font-semibold">Decision</th>
                          <th className="px-5 py-4 font-semibold">Action</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-blue-50">
                        {applications.map((app) => {
                          const applicant =
                            app.applicants?.[0] || app.applicant || {};
                          const applicationId = app.application_id ?? app.id;

                          return (
                            <tr
                              key={applicationId}
                              className="transition hover:bg-blue-50/40"
                            >
                              <td className="px-5 py-4 text-sm font-semibold text-blue-600">
                                #{applicationId}
                              </td>

                              <td className="px-5 py-4">
                                <p className="text-sm font-semibold text-slate-700">
                                  {app.applicant_name ||
                                    applicant.full_name ||
                                    applicant.name ||
                                    "Applicant"}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {applicant.email || applicant.mobile || ""}
                                </p>
                              </td>

                              <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                                ৳{" "}
                                {Number(app.loan_amount || 0).toLocaleString(
                                  "en-BD",
                                )}
                              </td>

                              <td className="px-5 py-4 text-sm text-slate-500">
                                {app.loan_term_months ?? app.loan_term ?? "—"}{" "}
                                months
                              </td>

                              <td className="px-5 py-4">
                                <span
                                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(app.status)}`}
                                >
                                  {app.status || "Pending"}
                                </span>
                              </td>

                              <td className="px-5 py-4 text-sm text-slate-500">
                                {app.manager_decision || "Pending"}
                              </td>

                              <td className="px-5 py-4">
                                <button
                                  onClick={() =>
                                    fetchApplicationDetails(applicationId)
                                  }
                                  className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-600 transition hover:bg-blue-600 hover:text-white"
                                >
                                  View Details →
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Application Details Modal */}
          {(detailsLoading || selectedApplication || detailsError) && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
              <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-blue-100 bg-white px-6 py-5">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">
                      Application Details
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Complete applicant and loan information
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedApplication(null);
                      setDetailsError("");
                    }}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    ✕
                  </button>
                </div>

                {detailsLoading ? (
                  <div className="p-16 text-center text-slate-500">
                    Loading application details...
                  </div>
                ) : detailsError ? (
                  <div className="p-8">
                    <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                      {detailsError}
                    </p>
                  </div>
                ) : selectedApplication ? (
                  <div className="space-y-7 p-6">
                    {(() => {
                      const app = selectedApplication;
                      const applicant = app.applicants?.[0] || {};

                      return (
                        <>
                          <section>
                            <h4 className="mb-4 font-bold text-blue-700">
                              Loan Requirements
                            </h4>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <DetailItem
                                label="Application ID"
                                value={app.application_id}
                              />
                              <DetailItem
                                label="Loan Product ID"
                                value={app.loan_product_id}
                              />
                              <DetailItem
                                label="Loan Amount"
                                value={
                                  app.loan_amount != null
                                    ? `৳ ${Number(app.loan_amount).toLocaleString("en-BD")}`
                                    : null
                                }
                              />
                              <DetailItem
                                label="Loan Tenure"
                                value={
                                  app.loan_term_months != null
                                    ? `${app.loan_term_months} months`
                                    : null
                                }
                              />
                              <DetailItem
                                label="Application Status"
                                value={app.status}
                              />
                              <DetailItem
                                label="Manager Decision"
                                value={app.manager_decision}
                              />
                              <DetailItem
                                label="Submitted At"
                                value={
                                  app.created_at
                                    ? new Date(app.created_at).toLocaleString()
                                    : null
                                }
                              />
                            </div>
                          </section>

                          <section>
                            <h4 className="mb-4 font-bold text-blue-700">
                              Applicant Personal Information
                            </h4>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <DetailItem
                                label="Full Name"
                                value={applicant.full_name || applicant.name}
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
                                label="Mobile"
                                value={applicant.mobile_number}
                              />
                              <DetailItem
                                label="Email"
                                value={applicant.email}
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
                            </div>
                          </section>

                          <section>
                            <h4 className="mb-4 font-bold text-blue-700">
                              Address Information
                            </h4>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <DetailItem
                                label="House / Apartment"
                                value={applicant.house_number}
                              />
                              <DetailItem
                                label="Road"
                                value={applicant.road_number}
                              />
                              <DetailItem label="Area" value={applicant.area} />
                              <DetailItem
                                label="City / District"
                                value={applicant.city}
                              />
                              <DetailItem
                                label="Country"
                                value={applicant.country}
                              />
                            </div>
                          </section>

                          <section>
                            <h4 className="mb-4 font-bold text-blue-700">
                              Financial Information
                            </h4>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              <DetailItem
                                label="Monthly Income"
                                value={
                                  app.total_monthly_income != null
                                    ? `৳ ${Number(app.total_monthly_income).toLocaleString("en-BD")}`
                                    : null
                                }
                              />
                              <DetailItem
                                label="Other Monthly Income"
                                value={
                                  app.other_monthly_income != null
                                    ? `৳ ${Number(app.other_monthly_income).toLocaleString("en-BD")}`
                                    : null
                                }
                              />
                              <DetailItem
                                label="Existing Monthly Installments"
                                value={
                                  app.existing_monthly_installments != null
                                    ? `৳ ${Number(app.existing_monthly_installments).toLocaleString("en-BD")}`
                                    : null
                                }
                              />
                              <DetailItem
                                label="Credit Card Limit"
                                value={
                                  app.credit_card_limit != null
                                    ? `৳ ${Number(app.credit_card_limit).toLocaleString("en-BD")}`
                                    : null
                                }
                              />
                              <DetailItem
                                label="Has Existing Loan"
                                value={
                                  app.has_existing_loan == null
                                    ? null
                                    : app.has_existing_loan
                                      ? "Yes"
                                      : "No"
                                }
                              />
                            </div>
                          </section>

                          {/* AI Risk Assessment */}
                          <section>
                            <div className="mb-4">
                              <h4 className="font-bold text-blue-700">
                                AI Risk Assessment
                              </h4>
                              <p className="mt-1 text-xs text-slate-400">
                                Evaluate the applicant using the trained
                                CatBoost model.
                              </p>
                            </div>

                            <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5">
                              <form onSubmit={handleRunAssessment}>
                                <h5 className="mb-4 text-sm font-bold text-slate-700">
                                  Applicant Assessment Information
                                </h5>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                  {[
                                    {
                                      key: "Age",
                                      label: "Age",
                                      type: "number",
                                    },
                                    {
                                      key: "Income",
                                      label: "Annual Income",
                                      type: "number",
                                    },
                                    {
                                      key: "LoanAmount",
                                      label: "Loan Amount",
                                      type: "number",
                                    },
                                    {
                                      key: "CreditScore",
                                      label: "Credit Score",
                                      type: "number",
                                    },
                                    {
                                      key: "MonthsEmployed",
                                      label: "Months Employed",
                                      type: "number",
                                    },
                                    {
                                      key: "NumCreditLines",
                                      label: "Number of Credit Lines",
                                      type: "number",
                                    },
                                    {
                                      key: "InterestRate",
                                      label: "Interest Rate (%)",
                                      type: "number",
                                    },
                                    {
                                      key: "LoanTerm",
                                      label: "Loan Term (Months)",
                                      type: "number",
                                    },
                                  ].map((field) => (
                                    <div key={field.key}>
                                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                        {field.label}
                                      </label>

                                      <input
                                        type={field.type}
                                        min="0"
                                        step={
                                          field.key === "InterestRate"
                                            ? "0.01"
                                            : "1"
                                        }
                                        value={assessmentForm[field.key]}
                                        onChange={(e) =>
                                          setAssessmentForm((prev) => ({
                                            ...prev,
                                            [field.key]: e.target.value,
                                          }))
                                        }
                                        className="w-full rounded-xl border border-blue-100 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                      />
                                    </div>
                                  ))}

                                  {[
                                    {
                                      key: "Education",
                                      label: "Education",
                                      options: [
                                        "Bachelor's",
                                        "High School",
                                        "Master's",
                                        "PhD",
                                      ],
                                    },
                                    {
                                      key: "EmploymentType",
                                      label: "Employment Type",
                                      options: [
                                        "Full-time",
                                        "Part-time",
                                        "Self-employed",
                                        "Unemployed",
                                      ],
                                    },
                                    {
                                      key: "MaritalStatus",
                                      label: "Marital Status",
                                      options: [
                                        "Divorced",
                                        "Married",
                                        "Single",
                                      ],
                                    },
                                    {
                                      key: "HasMortgage",
                                      label: "Has Mortgage",
                                      options: ["No", "Yes"],
                                    },
                                    {
                                      key: "HasDependents",
                                      label: "Has Dependents",
                                      options: ["No", "Yes"],
                                    },
                                    {
                                      key: "LoanPurpose",
                                      label: "Loan Purpose",
                                      options: [
                                        "Auto",
                                        "Business",
                                        "Education",
                                        "Home",
                                        "Other",
                                      ],
                                    },
                                    {
                                      key: "HasCoSigner",
                                      label: "Has Co-Signer",
                                      options: ["No", "Yes"],
                                    },
                                  ].map((field) => (
                                    <div key={field.key}>
                                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                        {field.label}
                                      </label>

                                      <select
                                        value={assessmentForm[field.key]}
                                        onChange={(e) =>
                                          setAssessmentForm((prev) => ({
                                            ...prev,
                                            [field.key]: e.target.value,
                                          }))
                                        }
                                        className="w-full rounded-xl border border-blue-100 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                                      >
                                        <option value="">
                                          Select {field.label}
                                        </option>

                                        {field.options.map((option) => (
                                          <option key={option} value={option}>
                                            {option}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  ))}
                                </div>

                                <p className="mt-4 text-xs leading-relaxed text-slate-400">
                                  Verify all information using reliable
                                  applicant documents. Do not use estimated or
                                  unverified values for an actual assessment.
                                </p>

                                {assessmentError && (
                                  <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                                    {assessmentError}
                                  </p>
                                )}

                                {assessmentMessage && (
                                  <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                                    {assessmentMessage}
                                  </p>
                                )}

                                <button
                                  type="submit"
                                  disabled={assessmentSaving}
                                  className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
                                >
                                  {assessmentSaving
                                    ? "Running AI Assessment..."
                                    : "Run AI Assessment"}
                                </button>
                              </form>
                            </div>
                          </section>

                          {/* Assessment History */}
                          <section>
                            <div className="mb-4 flex items-center justify-between">
                              <div>
                                <h4 className="font-bold text-blue-700">
                                  Assessment History
                                </h4>
                                <p className="mt-1 text-xs text-slate-400">
                                  Previous AI assessments for this application
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  fetchAssessmentHistory(
                                    selectedApplication.application_id,
                                  )
                                }
                                className="rounded-lg border border-blue-100 bg-white px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                              >
                                ↻ Refresh
                              </button>
                            </div>

                            {assessmentLoading ? (
                              <p className="rounded-xl bg-blue-50 p-5 text-center text-sm text-slate-500">
                                Loading assessment history...
                              </p>
                            ) : assessmentHistory.length === 0 ? (
                              <p className="rounded-xl border border-dashed border-blue-200 bg-slate-50 p-6 text-center text-sm text-slate-400">
                                No AI assessments have been performed yet.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                {assessmentHistory.map((item) => (
                                  <div
                                    key={item.assessment_id}
                                    className="rounded-xl border border-blue-100 bg-white p-4"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                      <div>
                                        <p className="text-sm font-bold text-slate-700">
                                          Assessment #{item.assessment_id}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                          {item.created_at
                                            ? new Date(
                                                item.created_at,
                                              ).toLocaleString()
                                            : "—"}
                                        </p>
                                      </div>

                                      <span
                                        className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                                          item.risk === "High Risk"
                                            ? "bg-rose-50 text-rose-700"
                                            : "bg-emerald-50 text-emerald-700"
                                        }`}
                                      >
                                        {item.risk}
                                      </span>
                                    </div>

                                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                      <DetailItem
                                        label="Default Probability"
                                        value={`${(item.default_probability * 100).toFixed(2)}%`}
                                      />

                                      <DetailItem
                                        label="Threshold"
                                        value={`${(item.threshold * 100).toFixed(2)}%`}
                                      />

                                      <DetailItem
                                        label="Prediction"
                                        value={item.prediction}
                                      />

                                      <DetailItem
                                        label="Applicant ID"
                                        value={item.applicant_id}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </section>

                          <section>
                            <h4 className="mb-4 font-bold text-blue-700">
                              Manager Remarks
                            </h4>
                            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-sm text-slate-600">
                              {app.manager_remarks || "No remarks added yet."}
                            </div>
                          </section>
                        </>
                      );
                    })()}

                    {/* Manager Decision */}
                    <section>
                      <h4 className="mb-4 font-bold text-blue-700">
                        Manager Decision
                      </h4>

                      <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5">
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Select Final Decision
                        </label>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          {[
                            {
                              value: "Approved",
                              color: "emerald",
                            },
                            {
                              value: "Rejected",
                              color: "rose",
                            },
                            {
                              value: "Further Review Required",
                              color: "amber",
                            },
                          ].map((item) => (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => {
                                setManagerDecision(item.value);
                                setDecisionError("");
                                setDecisionMessage("");
                              }}
                              className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${
                                managerDecision === item.value
                                  ? item.color === "emerald"
                                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                                    : item.color === "rose"
                                      ? "border-rose-500 bg-rose-50 text-rose-700"
                                      : "border-amber-500 bg-amber-50 text-amber-700"
                                  : "border-blue-100 bg-white text-slate-500 hover:border-blue-300"
                              }`}
                            >
                              {item.value}
                            </button>
                          ))}
                        </div>

                        <label className="mb-2 mt-5 block text-sm font-semibold text-slate-700">
                          Manager Remarks
                        </label>

                        <textarea
                          value={managerRemarks}
                          onChange={(e) => {
                            setManagerRemarks(e.target.value);
                            setDecisionMessage("");
                          }}
                          rows={4}
                          placeholder="Write your decision remarks..."
                          className="w-full rounded-xl border border-blue-100 bg-white p-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                        />

                        {decisionError && (
                          <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
                            {decisionError}
                          </p>
                        )}

                        {decisionMessage && (
                          <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                            {decisionMessage}
                          </p>
                        )}

                        <button
                          onClick={handleSubmitDecision}
                          disabled={decisionSaving || !managerDecision}
                          className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {decisionSaving
                            ? "Saving Decision..."
                            : "Submit Final Decision"}
                        </button>
                      </div>
                    </section>
                  </div>
                ) : null}

                <div className="flex justify-end border-t border-blue-100 px-6 py-4">
                  <button
                    onClick={() => {
                      setSelectedApplication(null);
                      setDetailsError("");
                    }}
                    className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Loan Products */}
          {activePage === "Loan Products" && (
            <div className="space-y-7">
              {/* Header */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    Loan Products
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Create, update and manage all banking loan products.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={fetchProducts}
                    disabled={productsLoading}
                    className="rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:opacity-50"
                  >
                    {productsLoading ? "Refreshing..." : "↻ Refresh"}
                  </button>

                  <button
                    type="button"
                    onClick={openCreateProductForm}
                    className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    + Add New Product
                  </button>
                </div>
              </div>

              {/* Messages */}
              {productError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                  {productError}
                </div>
              )}

              {productMessage && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
                  {productMessage}
                </div>
              )}

              {/* Summary Cards */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {[
                  {
                    title: "Total Products",
                    value: products.length,
                    color: "text-blue-700",
                    bg: "bg-blue-50",
                  },
                  {
                    title: "Active Products",
                    value: products.filter((p) => p.is_active).length,
                    color: "text-emerald-700",
                    bg: "bg-emerald-50",
                  },
                  {
                    title: "Inactive Products",
                    value: products.filter((p) => !p.is_active).length,
                    color: "text-red-700",
                    bg: "bg-red-50",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                  >
                    <p className="text-sm font-medium text-slate-500">
                      {item.title}
                    </p>
                    <h3 className={`mt-3 text-3xl font-bold ${item.color}`}>
                      {item.value}
                    </h3>
                  </div>
                ))}
              </div>

              {/* Product Table */}
              <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 px-6 py-5">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">
                      All Loan Products
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Manage product details and availability.
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                    {products.length} Products
                  </span>
                </div>

                {productsLoading ? (
                  <div className="p-12 text-center text-base text-slate-500">
                    Loading loan products...
                  </div>
                ) : products.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-lg font-bold text-slate-700">
                      No Loan Products Found
                    </p>
                    <p className="mt-2 text-sm text-slate-400">
                      Create your first loan product to get started.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] text-left">
                      <thead className="bg-slate-50">
                        <tr className="text-sm font-bold text-slate-600">
                          <th className="px-6 py-5">Product</th>
                          <th className="px-6 py-5">Interest Rate</th>
                          <th className="px-6 py-5">Loan Amount</th>
                          <th className="px-6 py-5">Tenure</th>
                          <th className="px-6 py-5">Processing Fee</th>
                          <th className="px-6 py-5">Status</th>
                          <th className="px-6 py-5">Actions</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {products.map((product) => (
                          <tr
                            key={product.id}
                            className="transition hover:bg-blue-50/40"
                          >
                            <td className="px-6 py-5">
                              <p className="text-sm font-bold text-slate-800">
                                {product.product_name}
                              </p>
                              <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-slate-400">
                                {product.description ||
                                  "No description available"}
                              </p>
                            </td>

                            <td className="px-6 py-5 text-sm font-semibold text-slate-700">
                              {product.annual_interest_rate}%
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-sm font-medium text-slate-700">
                              ৳
                              {Number(product.min_loan_amount).toLocaleString(
                                "en-BD",
                              )}
                              <span className="mx-1 text-slate-400">–</span>৳
                              {Number(product.max_loan_amount).toLocaleString(
                                "en-BD",
                              )}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-600">
                              {product.min_tenure_months} –{" "}
                              {product.max_tenure_months} months
                            </td>

                            <td className="px-6 py-5 text-sm font-medium text-slate-700">
                              {product.processing_fee_percentage}%
                            </td>

                            <td className="px-6 py-5">
                              <span
                                className={`inline-flex rounded-full px-3 py-2 text-xs font-bold ${
                                  product.is_active
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {product.is_active ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td className="px-6 py-5">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditProductForm(product)}
                                  className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-600 hover:text-white"
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleProductStatus(product)}
                                  className={`rounded-lg px-4 py-2.5 text-sm font-bold transition ${
                                    product.is_active
                                      ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"
                                      : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                                  }`}
                                >
                                  {product.is_active
                                    ? "Deactivate"
                                    : "Activate"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Add / Edit Product Modal */}
              {showProductForm && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
                  <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
                    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-blue-100 bg-white px-6 py-5">
                      <div>
                        <h2 className="text-xl font-bold text-slate-800 sm:text-2xl">
                          {editingProduct
                            ? "Edit Loan Product"
                            : "Create Loan Product"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-400">
                          Enter the product information below.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setShowProductForm(false);
                          setProductError("");
                        }}
                        className="rounded-xl p-2 text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        ✕
                      </button>
                    </div>

                    <form
                      onSubmit={handleProductSubmit}
                      className="space-y-6 p-6"
                    >
                      {productError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                          {productError}
                        </div>
                      )}

                      <div>
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={productForm.product_name}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              product_name: e.target.value,
                            }))
                          }
                          placeholder="e.g. Personal Loan"
                          className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-base text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-bold text-slate-700">
                          Description
                        </label>
                        <textarea
                          rows={3}
                          value={productForm.description}
                          onChange={(e) =>
                            setProductForm((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                          placeholder="Describe this loan product..."
                          className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-base text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        {[
                          {
                            key: "annual_interest_rate",
                            label: "Annual Interest Rate (%)",
                            min: "0.01",
                            step: "0.01",
                          },
                          {
                            key: "processing_fee_percentage",
                            label: "Processing Fee (%)",
                            min: "0",
                            step: "0.01",
                          },
                          {
                            key: "min_loan_amount",
                            label: "Minimum Loan Amount (৳)",
                            min: "1",
                            step: "1",
                          },
                          {
                            key: "max_loan_amount",
                            label: "Maximum Loan Amount (৳)",
                            min: "1",
                            step: "1",
                          },
                          {
                            key: "min_tenure_months",
                            label: "Minimum Tenure (Months)",
                            min: "1",
                            step: "1",
                          },
                          {
                            key: "max_tenure_months",
                            label: "Maximum Tenure (Months)",
                            min: "1",
                            step: "1",
                          },
                        ].map((field) => (
                          <div key={field.key}>
                            <label className="mb-2 block text-sm font-bold text-slate-700">
                              {field.label} *
                            </label>
                            <input
                              type="number"
                              required
                              min={field.min}
                              step={field.step}
                              value={productForm[field.key]}
                              onChange={(e) =>
                                setProductForm((prev) => ({
                                  ...prev,
                                  [field.key]: e.target.value,
                                }))
                              }
                              className="w-full rounded-xl border border-slate-200 px-4 py-3.5 text-base text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setShowProductForm(false);
                            setProductError("");
                          }}
                          className="rounded-xl border border-slate-200 px-6 py-3.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          disabled={productSaving}
                          className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-3.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {productSaving
                            ? "Saving..."
                            : editingProduct
                              ? "Save Changes"
                              : "Create Product"}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Loan Assessment */}
          {activePage === "Loan Assessment" && (
            <LoanForm onPredictionSuccess={fetchStats} />
          )}

          {/* Prediction History */}
          {activePage === "Prediction History" && <PredictionHistory />}

          {/* Settings */}
          {activePage === "Settings" && (
            <div className="space-y-6">
              {/* Page Header */}
              <div>
                <h2 className="text-2xl font-bold text-[#17365F]">
                  System Settings
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage your account preferences and system information.
                </p>
              </div>

              {/* Admin Profile */}
              <div className="rounded-2xl border border-[#E6EDF7] bg-white p-6 shadow-sm">
                <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <NavIcon type="user" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#17365F]">
                        Admin Profile
                      </h3>
                      <p className="text-xs text-slate-500">
                        Manage your account information
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                    {role || "Admin"}
                  </span>
                </div>

                <form onSubmit={handleProfileUpdate}>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={profileForm.full_name}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            full_name: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm text-[#193B70] outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Email Address
                      </label>
                      <input
                        type="email"
                        value={user?.email || ""}
                        readOnly
                        className="w-full rounded-xl border border-[#E6EDF7] bg-slate-50 px-4 py-3 text-sm text-slate-500 outline-none"
                      />
                      <p className="mt-1 text-xs text-slate-400">
                        Email cannot be changed here.
                      </p>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Designation
                      </label>
                      <input
                        type="text"
                        value={profileForm.designation}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            designation: e.target.value,
                          }))
                        }
                        placeholder="e.g. Loan Manager"
                        className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm text-[#193B70] outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Employee ID
                      </label>
                      <input
                        type="text"
                        value={profileForm.employee_id}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            employee_id: e.target.value,
                          }))
                        }
                        placeholder="Enter employee ID"
                        className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm text-[#193B70] outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={profileForm.phone_number}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            phone_number: e.target.value,
                          }))
                        }
                        placeholder="Enter phone number"
                        className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm text-[#193B70] outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Account Status
                      </label>
                      <div className="flex h-[46px] items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 text-sm font-semibold text-blue-700">
                        <span className="h-2 w-2 rounded-full bg-blue-600" />
                        {user?.is_active ? "Active" : "Inactive"}
                      </div>
                    </div>
                  </div>

                  {profileMessage && (
                    <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
                      {profileMessage}
                    </div>
                  )}

                  {profileError && (
                    <div className="mt-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                      {profileError}
                    </div>
                  )}

                  <div className="mt-6 flex justify-end">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {profileSaving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Notification Preferences */}
              <div className="rounded-2xl border border-[#E6EDF7] bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <NavIcon type="bell" />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#17365F]">
                      Notification Preferences
                    </h3>
                    <p className="text-xs text-slate-500">
                      Manage your notification preferences
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  {[
                    {
                      key: "newApplications",
                      title: "New Loan Applications",
                      description:
                        "Receive notifications when a new application is submitted.",
                    },
                    {
                      key: "assessmentUpdates",
                      title: "Loan Assessment Updates",
                      description:
                        "Receive updates when an AI loan assessment is completed.",
                    },
                    {
                      key: "decisionUpdates",
                      title: "Loan Decision Updates",
                      description:
                        "Receive notifications about approval or rejection decisions.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-5 last:border-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-700">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.description}
                        </p>
                      </div>

                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          checked={notificationPreferences[item.key]}
                          onChange={(e) =>
                            setNotificationPreferences((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                          className="peer sr-only"
                        />

                        <div className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-blue-600 after:absolute after:left-[3px] after:top-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:shadow-sm after:transition-all peer-checked:after:translate-x-5" />
                      </label>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3">
                  <span className="h-2 w-2 rounded-full bg-blue-600" />
                  <p className="text-xs font-medium text-blue-700">
                    Preferences are saved automatically on this device.
                  </p>
                </div>
              </div>

              {/* Security */}
              <div className="rounded-2xl border border-[#E6EDF7] bg-white p-6 shadow-sm">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <NavIcon type="shield" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#17365F]">
                      Account Security
                    </h3>
                    <p className="text-xs text-slate-500">
                      Keep your account secure
                    </p>
                  </div>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Current Password
                    </label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={passwordForm.current_password}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          current_password: e.target.value,
                        })
                      }
                      placeholder="Enter current password"
                      className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      New Password
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={passwordForm.new_password}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          new_password: e.target.value,
                        })
                      }
                      placeholder="Enter new password (minimum 8 characters)"
                      className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={passwordForm.confirm_password}
                      onChange={(e) =>
                        setPasswordForm({
                          ...passwordForm,
                          confirm_password: e.target.value,
                        })
                      }
                      placeholder="Confirm new password"
                      className="w-full rounded-xl border border-[#E6EDF7] bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  {passwordError && (
                    <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-600">
                      {passwordError}
                    </p>
                  )}

                  {passwordMessage && (
                    <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                      {passwordMessage}
                    </p>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {passwordSaving ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <footer className="mt-10 border-t border-blue-100 pt-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} LoanAI. AI-Powered Loan Risk Assessment
            System.
          </footer>
        </div>
      </main>
    </div>
  );
}
