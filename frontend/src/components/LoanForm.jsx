import { apiFetch } from "../services/api";
import { useEffect, useState } from "react";

const inputClass =
  "w-full rounded-xl border border-[#DCE6F5] bg-white px-4 py-3 text-sm text-[#193B70] outline-none transition focus:border-[#4776E6] focus:ring-4 focus:ring-blue-100 placeholder:text-[#A7B5CA]";

const labelClass = "block text-sm font-semibold text-[#405879] mb-2";

function LoanForm({ onPredictionSuccess }) {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  const [product, setProduct] = useState(null);
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState("");

  const [calculation, setCalculation] = useState(null);
  const [calculationLoading, setCalculationLoading] = useState(false);
  const [calculationError, setCalculationError] = useState("");

  const [formData, setFormData] = useState({
    Age: "",
    Income: "",
    LoanAmount: "",
    CreditScore: "",
    MonthsEmployed: "",
    NumCreditLines: "",
    InterestRate: "",
    LoanTerm: "",
    ExistingMonthlyDebt: "",
    HasCreditHistory: "Yes",
    Education: "Bachelor's",
    EmploymentType: "Full-time",
    MaritalStatus: "Single",
    HasMortgage: "No",
    HasDependents: "No",
    LoanPurpose: "Other",
    HasCoSigner: "No",
  });

  // Load active Personal Loan product
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setProductLoading(true);
        setProductError("");

        const response = await apiFetch("/api/v1/products");

        if (!response.ok) {
          throw new Error("Could not load loan products.");
        }

        const data = await response.json();

        const personalLoan = (data.products || []).find(
          (item) =>
            item.product_name === "Personal Loan" && item.is_active === true,
        );

        if (!personalLoan) {
          throw new Error("No active Personal Loan product found.");
        }

        setProduct(personalLoan);

        setFormData((prev) => ({
          ...prev,
          InterestRate: String(personalLoan.annual_interest_rate),
        }));
      } catch (error) {
        console.error("Product Loading Error:", error);
        setProductError(error.message);
      } finally {
        setProductLoading(false);
      }
    };

    fetchProduct();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setCalculation(null);
    setCalculationError("");
    setPrediction(null);
  };

  // Calculate EMI and DTI
  const handleCalculate = async () => {
    if (
      !product ||
      !formData.Income ||
      !formData.LoanAmount ||
      !formData.LoanTerm ||
      formData.ExistingMonthlyDebt === ""
    ) {
      setCalculationError(
        "Please enter Annual Income, Loan Amount, Loan Term and Existing Monthly Debt.",
      );
      return;
    }

    try {
      setCalculationLoading(true);
      setCalculationError("");
      setCalculation(null);
      setPrediction(null);

      const response = await apiFetch("/api/v1/calculate-loan", {
        method: "POST",
        body: JSON.stringify({
          product_id: product.id,
          annual_income: Number(formData.Income),
          loan_amount: Number(formData.LoanAmount),
          loan_term_months: Number(formData.LoanTerm),
          existing_monthly_debt: Number(formData.ExistingMonthlyDebt),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail || data),
        );
      }

      setCalculation(data);
    } catch (error) {
      console.error("Calculation Error:", error);
      setCalculationError(error.message);
    } finally {
      setCalculationLoading(false);
    }
  };

  // AI Prediction
  const handleSubmit = async (e) => {
    e.preventDefault();
    setPrediction(null);

    if (productLoading) {
      alert("Please wait. Loading loan product...");
      return;
    }

    if (!product) {
      alert("Loan product is unavailable. Please try again later.");
      return;
    }

    if (!calculation) {
      alert("Please calculate EMI and DTI before prediction.");
      return;
    }

    if (formData.HasCreditHistory === "No") {
      setPrediction({
        manual_review: true,
        risk: "Manual Review",
        message:
          "The applicant has no credit history. Manual assessment is required because the current AI model was not trained on applicants without credit history.",
      });
      return;
    }

    if (
      !formData.Age ||
      !formData.CreditScore ||
      !formData.NumCreditLines ||
      !formData.MonthsEmployed
    ) {
      alert("Please complete all applicant information.");
      return;
    }

    try {
      setLoading(true);

      const predictionPayload = {
        Age: Number(formData.Age),
        Income: Number(formData.Income),
        LoanAmount: Number(formData.LoanAmount),
        CreditScore: Number(formData.CreditScore),
        MonthsEmployed: Number(formData.MonthsEmployed),
        NumCreditLines: Number(formData.NumCreditLines),
        InterestRate: Number(product.annual_interest_rate),
        LoanTerm: Number(formData.LoanTerm),
        Education: formData.Education,
        EmploymentType: formData.EmploymentType,
        MaritalStatus: formData.MaritalStatus,
        HasMortgage: formData.HasMortgage,
        HasDependents: formData.HasDependents,
        LoanPurpose: formData.LoanPurpose,
        HasCoSigner: formData.HasCoSigner,
      };

      const response = await apiFetch("/api/v1/predict", {
        method: "POST",
        body: JSON.stringify(predictionPayload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail || data),
        );
      }

      setPrediction(data);

      if (onPredictionSuccess) {
        await onPredictionSuccess();
      }
    } catch (error) {
      console.error("Prediction Error:", error);
      alert(error.message || "Prediction failed. Please check the backend.");
    } finally {
      setLoading(false);
    }
  };

  const getDTIWarning = (dti) => {
    if (dti <= 30) {
      return {
        level: "Low Debt Burden",
        message: "The applicant has a relatively low debt burden.",
        color: "green",
      };
    }

    if (dti <= 40) {
      return {
        level: "Moderate Debt Burden",
        message: "The applicant has a moderate debt burden.",
        color: "yellow",
      };
    }

    if (dti <= 50) {
      return {
        level: "High Debt Burden",
        message:
          "Further financial assessment is recommended due to the applicant's high debt burden.",
        color: "orange",
      };
    }

    return {
      level: "Very High Debt Burden",
      message:
        "Monthly debt obligations exceed 50% of monthly income. Careful financial assessment is strongly recommended.",
      color: "red",
    };
  };

  const fields = [
    { name: "Age", label: "Applicant Age", placeholder: "e.g. 35" },
    {
      name: "Income",
      label: "Annual Income (৳)",
      placeholder: "e.g. 720000",
    },
    {
      name: "LoanAmount",
      label: "Requested Loan Amount (৳)",
      placeholder: "e.g. 500000",
    },
    {
      name: "LoanTerm",
      label: "Loan Tenure (Months)",
      placeholder: "e.g. 36",
    },
    {
      name: "MonthsEmployed",
      label: "Employment Duration (Months)",
      placeholder: "e.g. 60",
    },
    {
      name: "ExistingMonthlyDebt",
      label: "Existing Monthly Debt (৳)",
      placeholder: "e.g. 10000",
      step: "0.01",
    },
  ];

  const dropdowns = [
    {
      name: "Education",
      label: "Education",
      options: ["Bachelor's", "High School", "Master's", "PhD"],
    },
    {
      name: "EmploymentType",
      label: "Employment Type",
      options: ["Full-time", "Part-time", "Self-employed", "Unemployed"],
    },
    {
      name: "MaritalStatus",
      label: "Marital Status",
      options: ["Divorced", "Married", "Single"],
    },
    {
      name: "HasMortgage",
      label: "Has Mortgage?",
      options: ["No", "Yes"],
    },
    {
      name: "HasDependents",
      label: "Has Dependents?",
      options: ["No", "Yes"],
    },
    {
      name: "LoanPurpose",
      label: "Loan Purpose",
      options: ["Auto", "Business", "Education", "Home", "Other"],
    },
    {
      name: "HasCoSigner",
      label: "Has Co-Signer?",
      options: ["No", "Yes"],
    },
  ];

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-BD", {
      maximumFractionDigits: 2,
    });

  const warning = calculation
    ? getDTIWarning(Number(calculation.dti_percentage))
    : null;

  const warningColors = {
    green: "bg-green-50 border-green-200 text-green-800",
    yellow: "bg-yellow-50 border-yellow-200 text-yellow-800",
    orange: "bg-orange-50 border-orange-200 text-orange-800",
    red: "bg-red-50 border-red-200 text-red-800",
  };

  return (
    <div className="space-y-6">
      {/* Page Introduction */}
      <section className="bg-gradient-to-r from-[#193B70] via-[#315FCB] to-[#5688EF] rounded-3xl p-7 md:p-9 text-white relative overflow-hidden shadow-lg shadow-blue-200">
        <div className="relative z-10">
          <p className="text-xs tracking-[2px] font-bold text-blue-100 mb-3">
            LOANAI / RISK MANAGEMENT
          </p>
          <h2 className="text-2xl md:text-3xl font-bold">
            Personal Loan Assessment
          </h2>
          <p className="text-sm text-blue-100 mt-3 max-w-2xl leading-relaxed">
            Evaluate applicant financial information, calculate loan
            installments and generate AI-powered default risk predictions.
          </p>
        </div>
        <div className="absolute -right-12 -bottom-28 w-64 h-64 rounded-full border-[35px] border-white/10" />
        <div className="absolute right-24 -top-20 w-40 h-40 rounded-full border-[22px] border-white/10" />
      </section>

      {/* Product Status */}
      <div className="bg-white border border-[#E2EAF7] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF2FF] text-[#4776E6] flex items-center justify-center text-xl">
            ◈
          </div>
          <div>
            <p className="text-xs text-[#8A9BB8] font-medium">
              Selected Loan Product
            </p>
            <p className="font-bold text-[#193B70]">
              {product?.product_name || "Personal Loan"}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs text-[#8A9BB8]">Annual Interest Rate</p>
          <p className="text-xl font-extrabold text-[#4776E6]">
            {productLoading
              ? "Loading..."
              : product
                ? `${product.annual_interest_rate}%`
                : "Unavailable"}
          </p>
        </div>
      </div>

      {productError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {productError}
        </div>
      )}

      {/* Assessment Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Loan & Financial Information */}
        <section className="bg-white rounded-2xl border border-[#E2EAF7] shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-[#EDF2FA] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#4776E6] flex items-center justify-center text-lg">
              ৳
            </div>
            <div>
              <h3 className="font-bold text-[#193B70]">
                Loan & Financial Information
              </h3>
              <p className="text-xs text-[#8A9BB8] mt-1">
                Enter loan requirements and existing financial obligations
              </p>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {fields.map((field) => (
                <div key={field.name}>
                  <label className={labelClass}>{field.label}</label>
                  <input
                    type="number"
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    step={field.step || "1"}
                    min="0"
                    required
                    placeholder={field.placeholder}
                    className={inputClass}
                  />
                </div>
              ))}

              <div>
                <label className={labelClass}>Annual Interest Rate (%)</label>
                <input
                  type="number"
                  value={product ? product.annual_interest_rate : ""}
                  readOnly
                  className={`${inputClass} bg-[#F3F7FF] cursor-not-allowed`}
                />
                <p className="text-[11px] text-[#8A9BB8] mt-2">
                  Automatically loaded from the loan product.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Applicant Assessment Information */}
        <section className="bg-white rounded-2xl border border-[#E2EAF7] shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-[#EDF2FA] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E4F7F5] text-[#159DAD] flex items-center justify-center text-lg">
              ◉
            </div>
            <div>
              <h3 className="font-bold text-[#193B70]">
                Applicant Assessment Information
              </h3>
              <p className="text-xs text-[#8A9BB8] mt-1">
                Additional information required by the AI risk model
              </p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <label className={labelClass}>
                Does the applicant have a credit history?
              </label>
              <select
                name="HasCreditHistory"
                value={formData.HasCreditHistory}
                onChange={handleChange}
                className={`${inputClass} max-w-md`}
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
              <p className="text-xs text-[#8A9BB8] mt-2">
                Applicants without credit history will require manual review.
              </p>
            </div>

            {formData.HasCreditHistory === "Yes" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5 rounded-xl bg-[#F5F8FF] border border-[#E2EAF7]">
                <div>
                  <label className={labelClass}>
                    Credit Score (Credit Bureau)
                  </label>
                  <input
                    type="number"
                    name="CreditScore"
                    value={formData.CreditScore}
                    onChange={handleChange}
                    min="300"
                    max="849"
                    required
                    placeholder="e.g. 650"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Number of Credit Lines</label>
                  <input
                    type="number"
                    name="NumCreditLines"
                    value={formData.NumCreditLines}
                    onChange={handleChange}
                    min="1"
                    required
                    placeholder="e.g. 2"
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {dropdowns.map((field) => (
                <div key={field.name}>
                  <label className={labelClass}>{field.label}</label>
                  <select
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {field.options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Calculation Button */}
        <section className="bg-white rounded-2xl border border-[#E2EAF7] shadow-sm p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <h3 className="font-bold text-[#193B70]">Loan Calculation</h3>
              <p className="text-xs text-[#8A9BB8] mt-1">
                Calculate the monthly installment and debt-to-income ratio
                before AI prediction.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCalculate}
              disabled={calculationLoading || productLoading || !product}
              className="px-6 py-3 rounded-xl bg-[#193B70] hover:bg-[#315FCB] disabled:bg-slate-400 text-white text-sm font-bold shadow-lg shadow-blue-100 transition"
            >
              {calculationLoading ? "Calculating..." : "Calculate EMI & DTI →"}
            </button>
          </div>

          {calculationError && (
            <p className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {calculationError}
            </p>
          )}

          {/* Calculation Summary */}
          {calculation && (
            <div className="mt-6 pt-6 border-t border-[#EDF2FA]">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h4 className="font-bold text-[#193B70]">
                    Calculation Summary
                  </h4>
                  <p className="text-xs text-[#8A9BB8] mt-1">
                    Calculated loan repayment overview
                  </p>
                </div>
                <span className="text-xs font-bold text-green-700 bg-green-50 px-3 py-2 rounded-full">
                  ✓ Calculated
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[
                  {
                    label: "Monthly Income",
                    value: `৳${formatMoney(calculation.monthly_income)}`,
                  },
                  {
                    label: "Monthly EMI",
                    value: `৳${formatMoney(calculation.monthly_installment)}`,
                  },
                  {
                    label: "Existing Monthly Debt",
                    value: `৳${formatMoney(calculation.existing_monthly_debt)}`,
                  },
                  {
                    label: "Total Monthly Debt",
                    value: `৳${formatMoney(calculation.total_monthly_debt)}`,
                  },
                  {
                    label: "Debt-to-Income Ratio",
                    value: `${calculation.dti_percentage}%`,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#F5F8FF] border border-[#E2EAF7] p-4"
                  >
                    <p className="text-xs text-[#8A9BB8]">{item.label}</p>
                    <p className="text-lg font-bold text-[#193B70] mt-2">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {warning && (
                <div
                  className={`mt-5 p-5 rounded-xl border ${warningColors[warning.color]}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">⚠</span>
                    <h4 className="font-bold">{warning.level}</h4>
                  </div>
                  <p className="text-sm leading-relaxed">{warning.message}</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* AI Prediction */}
        <section className="bg-white rounded-2xl border border-[#E2EAF7] shadow-sm p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <h3 className="font-bold text-[#193B70]">AI Risk Assessment</h3>
              <p className="text-xs text-[#8A9BB8] mt-1">
                Generate a default probability prediction using the trained
                CatBoost model.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || productLoading || !product || !calculation}
              className="px-7 py-3 rounded-xl bg-gradient-to-r from-[#4776E6] to-[#315FCB] hover:from-[#315FCB] hover:to-[#193B70] disabled:bg-slate-400 disabled:from-slate-400 disabled:to-slate-400 text-white text-sm font-bold shadow-lg shadow-blue-200 transition"
            >
              {loading ? "Analyzing..." : "✦ Predict Loan Risk"}
            </button>
          </div>

          {!calculation && (
            <p className="text-xs text-[#9AAAC2] mt-4">
              Calculate EMI & DTI first to enable AI prediction.
            </p>
          )}

          {/* Prediction Result */}
          {prediction && (
            <div className="mt-6 pt-6 border-t border-[#EDF2FA]">
              {prediction.manual_review ? (
                <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-2xl">⚠</span>
                    <h4 className="text-lg font-bold text-amber-800">
                      Manual Review Required
                    </h4>
                  </div>
                  <p className="text-sm text-amber-800 leading-relaxed">
                    {prediction.message}
                  </p>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-[#F5F8FF] border border-[#DCE9FF]">
                  <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                    <div>
                      <p className="text-xs text-[#8A9BB8] font-bold tracking-wider">
                        AI ASSESSMENT RESULT
                      </p>
                      <h4 className="text-xl font-bold text-[#193B70] mt-1">
                        Prediction Completed
                      </h4>
                    </div>

                    <span
                      className={`px-4 py-2 rounded-full text-sm font-bold ${
                        prediction.risk === "High Risk"
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {prediction.risk}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white rounded-xl p-5 border border-[#E2EAF7]">
                      <p className="text-xs text-[#8A9BB8]">
                        Default Probability
                      </p>
                      <p className="text-3xl font-extrabold text-[#193B70] mt-2">
                        {(prediction.default_probability * 100).toFixed(2)}%
                      </p>
                    </div>

                    <div className="bg-white rounded-xl p-5 border border-[#E2EAF7]">
                      <p className="text-xs text-[#8A9BB8]">Prediction ID</p>
                      <p className="text-3xl font-extrabold text-[#4776E6] mt-2">
                        #{prediction.id}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#71829F] mt-5 leading-relaxed">
                    This is an AI-generated risk assessment, not a final loan
                    approval or rejection. The bank manager must make the final
                    decision separately.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </form>
    </div>
  );
}

export default LoanForm;
