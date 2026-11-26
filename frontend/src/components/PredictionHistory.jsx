import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../services/api";

const inputClass =
  "w-full rounded-xl border border-[#DCE6F5] bg-white px-4 py-3 text-sm text-[#193B70] outline-none transition focus:border-[#4776E6] focus:ring-4 focus:ring-blue-100 placeholder:text-[#A7B5CA]";

function PredictionHistory() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [selectedPrediction, setSelectedPrediction] = useState(null);
  const [detailLoadingId, setDetailLoadingId] = useState(null);
  const [detailError, setDetailError] = useState("");

  // Fetch prediction history
  const fetchPredictions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch("/api/v1/predictions");

      if (!response.ok) {
        throw new Error("Failed to load prediction history.");
      }

      const data = await response.json();
      setPredictions(data.predictions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
  }, []);

  // Fetch individual prediction details
  const handleViewDetails = async (id) => {
    try {
      setDetailLoadingId(id);
      setDetailError("");
      setSelectedPrediction(null);

      const response = await apiFetch(`/api/v1/predictions/${id}`);

      if (!response.ok) {
        throw new Error("Failed to load prediction details.");
      }

      const data = await response.json();
      setSelectedPrediction(data);
    } catch (err) {
      setDetailError(err.message);
    } finally {
      setDetailLoadingId(null);
    }
  };

  // Filter predictions
  const filteredPredictions = useMemo(() => {
    return predictions.filter((item) => {
      const matchesSearch = String(item.id).includes(searchTerm.trim());

      const matchesRisk = riskFilter === "All" || item.risk === riskFilter;

      const predictionDate = new Date(item.created_at);

      const matchesStartDate =
        !startDate || predictionDate >= new Date(`${startDate}T00:00:00`);

      const matchesEndDate =
        !endDate || predictionDate <= new Date(`${endDate}T23:59:59.999`);

      return matchesSearch && matchesRisk && matchesStartDate && matchesEndDate;
    });
  }, [predictions, searchTerm, riskFilter, startDate, endDate]);

  const lowRiskCount = predictions.filter(
    (item) => item.risk === "Low Risk",
  ).length;

  const highRiskCount = predictions.filter(
    (item) => item.risk === "High Risk",
  ).length;

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-BD", {
      maximumFractionDigits: 2,
    });

  const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "N/A";

  const clearFilters = () => {
    setSearchTerm("");
    setRiskFilter("All");
    setStartDate("");
    setEndDate("");
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="bg-gradient-to-r from-[#193B70] via-[#315FCB] to-[#5688EF] rounded-3xl p-7 md:p-9 text-white relative overflow-hidden shadow-lg shadow-blue-200">
        <div className="relative z-10">
          <p className="text-xs tracking-[2px] font-bold text-blue-100 mb-3">
            LOANAI / RECORD MANAGEMENT
          </p>

          <h2 className="text-2xl md:text-3xl font-bold">Prediction History</h2>

          <p className="text-sm text-blue-100 mt-3 max-w-2xl leading-relaxed">
            Review previous AI loan risk assessments, examine prediction results
            and track historical records.
          </p>
        </div>

        <div className="absolute -right-12 -bottom-28 w-64 h-64 rounded-full border-[35px] border-white/10" />
        <div className="absolute right-24 -top-20 w-40 h-40 rounded-full border-[22px] border-white/10" />
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <SummaryCard
          title="Total Predictions"
          value={predictions.length}
          icon="◈"
          color="blue"
          description="All assessment records"
        />

        <SummaryCard
          title="Low Risk"
          value={lowRiskCount}
          icon="✓"
          color="green"
          description="Lower predicted default risk"
        />

        <SummaryCard
          title="High Risk"
          value={highRiskCount}
          icon="⚠"
          color="red"
          description="Higher predicted default risk"
        />
      </section>

      {/* Main History Panel */}
      <section className="bg-white rounded-2xl border border-[#E2EAF7] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-[#EDF2FA] flex flex-wrap justify-between items-center gap-3">
          <div>
            <h3 className="font-bold text-[#193B70] text-lg">
              Assessment Records
            </h3>

            <p className="text-xs text-[#8A9BB8] mt-1">
              Search and review previously generated predictions
            </p>
          </div>

          <button
            onClick={fetchPredictions}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-[#EAF2FF] text-[#4776E6] text-sm font-bold hover:bg-[#DCE9FF] disabled:opacity-50 transition"
          >
            ↻ Refresh
          </button>
        </div>

        <div className="p-6">
          {/* Loading */}
          {loading && (
            <div className="py-16 text-center">
              <div className="w-10 h-10 border-4 border-[#DCE9FF] border-t-[#4776E6] rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-[#71829F]">
                Loading prediction history...
              </p>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-red-700">
              <p className="font-semibold">Unable to load records</p>
              <p className="text-sm mt-1">{error}</p>

              <button
                onClick={fetchPredictions}
                className="mt-3 text-sm font-bold underline"
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && (
            <>
              {/* Search & Filters */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#405879] mb-2">
                    Search by Prediction ID
                  </label>

                  <input
                    type="number"
                    min="1"
                    placeholder="Enter prediction ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#405879] mb-2">
                    Risk Category
                  </label>

                  <select
                    value={riskFilter}
                    onChange={(e) => setRiskFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="All">All Risks</option>
                    <option value="Low Risk">Low Risk</option>
                    <option value="High Risk">High Risk</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#405879] mb-2">
                    From Date
                  </label>

                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    max={endDate || undefined}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#405879] mb-2">
                    To Date
                  </label>

                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    min={startDate || undefined}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Filter Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 mt-5 mb-5">
                <p className="text-sm text-[#71829F]">
                  Showing{" "}
                  <strong className="text-[#193B70]">
                    {filteredPredictions.length}
                  </strong>{" "}
                  of{" "}
                  <strong className="text-[#193B70]">
                    {predictions.length}
                  </strong>{" "}
                  records
                </p>

                <button
                  onClick={clearFilters}
                  className="px-4 py-2 rounded-lg bg-[#F0F6FF] text-[#4776E6] text-xs font-bold hover:bg-[#DCE9FF] transition"
                >
                  Clear Filters
                </button>
              </div>

              {/* Table */}
              <div className="overflow-x-auto rounded-xl border border-[#E2EAF7]">
                <table className="w-full text-sm text-left whitespace-nowrap">
                  <thead className="bg-[#F0F6FF] text-[#405879]">
                    <tr>
                      {[
                        "ID",
                        "Age",
                        "Annual Income",
                        "Loan Amount",
                        "Credit Score",
                        "Default Probability",
                        "Risk",
                        "Assessment Date",
                        "Action",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="px-4 py-4 text-xs font-bold"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EDF2FA]">
                    {filteredPredictions.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F8FAFF] transition"
                      >
                        <td className="px-4 py-4 font-bold text-[#4776E6]">
                          #{item.id}
                        </td>

                        <td className="px-4 py-4 text-[#405879]">{item.age}</td>

                        <td className="px-4 py-4 text-[#405879]">
                          ৳{formatMoney(item.income)}
                        </td>

                        <td className="px-4 py-4 text-[#405879]">
                          ৳{formatMoney(item.loan_amount)}
                        </td>

                        <td className="px-4 py-4 font-semibold text-[#193B70]">
                          {item.credit_score}
                        </td>

                        <td className="px-4 py-4 font-bold text-[#193B70]">
                          {(item.default_probability * 100).toFixed(2)}%
                        </td>

                        <td className="px-4 py-4">
                          <RiskBadge risk={item.risk} />
                        </td>

                        <td className="px-4 py-4 text-xs text-[#71829F]">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="px-4 py-4">
                          <button
                            onClick={() => handleViewDetails(item.id)}
                            disabled={detailLoadingId === item.id}
                            className="px-4 py-2 rounded-lg bg-[#EAF2FF] text-[#4776E6] text-xs font-bold hover:bg-[#4776E6] hover:text-white disabled:opacity-50 transition"
                          >
                            {detailLoadingId === item.id
                              ? "Loading..."
                              : "View Details →"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredPredictions.length === 0 && (
                  <div className="py-14 text-center">
                    <div className="text-4xl text-[#A7B5CA] mb-3">◈</div>

                    <h4 className="font-bold text-[#193B70]">
                      No Records Found
                    </h4>

                    <p className="text-sm text-[#8A9BB8] mt-2">
                      No prediction records match your current filters.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Details Modal */}
      {selectedPrediction && (
        <div
          className="fixed inset-0 bg-[#193B70]/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedPrediction(null);
            }
          }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-[#E2EAF7] p-6 flex justify-between items-center z-10">
              <div>
                <p className="text-[10px] tracking-[2px] font-bold text-[#8A9BB8]">
                  LOANAI / ASSESSMENT
                </p>

                <h3 className="text-xl font-bold text-[#193B70] mt-1">
                  Prediction Details #{selectedPrediction.id}
                </h3>
              </div>

              <button
                onClick={() => setSelectedPrediction(null)}
                className="w-9 h-9 rounded-full bg-[#F0F6FF] text-[#4776E6] hover:bg-red-50 hover:text-red-600 text-xl transition"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Risk Overview */}
              <div className="bg-gradient-to-r from-[#193B70] to-[#4776E6] rounded-2xl p-6 text-white">
                <p className="text-xs text-blue-100 font-bold tracking-wider">
                  AI RISK ASSESSMENT
                </p>

                <div className="flex flex-wrap justify-between items-center gap-4 mt-3">
                  <div>
                    <h4 className="text-2xl font-bold">
                      {(selectedPrediction.default_probability * 100).toFixed(
                        2,
                      )}
                      %
                    </h4>
                    <p className="text-xs text-blue-100 mt-1">
                      Default Probability
                    </p>
                  </div>

                  <span
                    className={`px-4 py-2 rounded-full text-sm font-bold ${
                      selectedPrediction.risk === "High Risk"
                        ? "bg-red-100 text-red-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {selectedPrediction.risk}
                  </span>
                </div>

                <div className="mt-5">
                  <div className="flex justify-between text-xs text-blue-100 mb-2">
                    <span>Default Probability</span>
                    <span>
                      {(selectedPrediction.default_probability * 100).toFixed(
                        2,
                      )}
                      %
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full transition-all"
                      style={{
                        width: `${Math.min(
                          Math.max(
                            selectedPrediction.default_probability * 100,
                            0,
                          ),
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Applicant & Loan Details */}
              <section>
                <h4 className="font-bold text-[#193B70] mb-4">
                  Assessment Information
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DetailItem
                    label="Prediction ID"
                    value={`#${selectedPrediction.id}`}
                  />

                  <DetailItem
                    label="Applicant Age"
                    value={selectedPrediction.age}
                  />

                  <DetailItem
                    label="Annual Income"
                    value={`৳${formatMoney(selectedPrediction.income)}`}
                  />

                  <DetailItem
                    label="Loan Amount"
                    value={`৳${formatMoney(selectedPrediction.loan_amount)}`}
                  />

                  <DetailItem
                    label="Credit Score"
                    value={selectedPrediction.credit_score}
                  />

                  <DetailItem
                    label="Decision Threshold"
                    value={`${(selectedPrediction.threshold * 100).toFixed(2)}%`}
                  />

                  <DetailItem
                    label="Model Prediction"
                    value={
                      selectedPrediction.prediction === 1
                        ? "Default Predicted"
                        : "No Default Predicted"
                    }
                  />

                  <DetailItem
                    label="Assessment Date"
                    value={formatDate(selectedPrediction.created_at)}
                  />
                </div>
              </section>

              {/* Model Decision Explanation */}
              <section className="bg-[#F5F8FF] border border-[#E2EAF7] rounded-xl p-5">
                <h4 className="font-bold text-[#193B70] mb-2">
                  Understanding the Result
                </h4>

                <p className="text-sm text-[#71829F] leading-relaxed">
                  The AI model estimates the applicant's probability of default.
                  The probability is evaluated against the configured decision
                  threshold to generate the model prediction. This assessment is
                  decision support and does not represent final bank approval or
                  rejection.
                </p>
              </section>
            </div>

            <div className="sticky bottom-0 bg-white border-t border-[#E2EAF7] p-5 flex justify-end">
              <button
                onClick={() => setSelectedPrediction(null)}
                className="px-6 py-2.5 rounded-xl bg-[#4776E6] text-white text-sm font-bold hover:bg-[#315FCB] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Error */}
      {detailError && (
        <div className="fixed bottom-5 right-5 z-[60] max-w-sm bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 shadow-lg">
          <p className="font-bold text-sm">Could not load details</p>
          <p className="text-xs mt-1">{detailError}</p>
          <button
            onClick={() => setDetailError("")}
            className="text-xs font-bold underline mt-2"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}

// Summary Card
function SummaryCard({ title, value, icon, color, description }) {
  const styles = {
    blue: "bg-[#EAF2FF] text-[#4776E6]",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2EAF7] shadow-sm p-5 hover:shadow-md hover:-translate-y-0.5 transition">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-semibold text-[#8A9BB8]">{title}</p>

          <h3 className="text-3xl font-extrabold text-[#193B70] mt-3">
            {value}
          </h3>
        </div>

        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl ${styles[color]}`}
        >
          {icon}
        </div>
      </div>

      <p className="text-xs text-[#8A9BB8] mt-4">{description}</p>
    </div>
  );
}

// Risk Badge
function RiskBadge({ risk }) {
  const isHigh = risk === "High Risk";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
        isHigh ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${isHigh ? "bg-red-500" : "bg-green-500"}`}
      />
      {risk}
    </span>
  );
}

// Detail Item
function DetailItem({ label, value }) {
  return (
    <div className="bg-[#F5F8FF] rounded-xl p-4 border border-[#EDF2FA]">
      <p className="text-[11px] text-[#8A9BB8] font-medium mb-1">{label}</p>

      <p className="text-sm font-semibold text-[#193B70] break-words">
        {value === null || value === undefined || value === ""
          ? "—"
          : String(value)}
      </p>
    </div>
  );
}

export default PredictionHistory;
