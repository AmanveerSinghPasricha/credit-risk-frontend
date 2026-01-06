import { useState } from "react";
import { predictCreditRisk } from "../api/creditRiskApi";

/* -------------------------------------------------
   Initial Form State
-------------------------------------------------- */
const initialState = {
  person_age: 30,
  person_income: 60000,
  person_emp_length: 5,
  loan_amnt: 10000,
  loan_int_rate: 11.2,
  cb_person_cred_hist_length: 10,
  cb_person_default_on_file: "N",
  loan_grade: "C",
  person_home_ownership: "RENT",
  loan_intent: "PERSONAL"
};

/* -------------------------------------------------
   Select Options
-------------------------------------------------- */
const selectOptions = {
  loan_intent: [
    { label: "Personal", value: "PERSONAL" },
    { label: "Education", value: "EDUCATION" },
    { label: "Medical", value: "MEDICAL" },
    { label: "Business Venture", value: "VENTURE" },
    { label: "Home Improvement", value: "HOMEIMPROVEMENT" },
    { label: "Debt Consolidation", value: "DEBTCONSOLIDATION" }
  ],
  person_home_ownership: [
    { label: "Rent", value: "RENT" },
    { label: "Own", value: "OWN" },
    { label: "Mortgage", value: "MORTGAGE" },
    { label: "Other", value: "OTHER" }
  ],
  loan_grade: ["A", "B", "C", "D", "E", "F", "G"],
  cb_person_default_on_file: ["Y", "N"]
};

/* -------------------------------------------------
   Labels
-------------------------------------------------- */
const labels = {
  person_age: "Age",
  person_income: "Annual Income",
  person_emp_length: "Employment Length (Years)",
  loan_amnt: "Loan Amount",
  loan_int_rate: "Interest Rate (%)",
  cb_person_cred_hist_length: "Credit History Length",
  cb_person_default_on_file: "Previous Default",
  loan_grade: "Loan Grade",
  person_home_ownership: "Home Ownership",
  loan_intent: "Loan Purpose"
};

/* -------------------------------------------------
   Risk Interpretation
-------------------------------------------------- */
const getRiskMeta = (prob) => {
  if (prob <= 0.15)
    return {
      label: "LOW RISK",
      color: "green",
      message:
        "This applicant is very likely to repay the loan on time with minimal risk."
    };

  if (prob <= 0.35)
    return {
      label: "MODERATE RISK",
      color: "orange",
      message:
        "There is some risk involved. Additional checks may be required."
    };

  return {
    label: "HIGH RISK",
    color: "red",
    message:
      "There is a high likelihood of repayment issues. Approval is risky."
  };
};

export default function CreditRiskForm() {
  const [formData, setFormData] = useState(initialState);
  const [fieldErrors, setFieldErrors] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showExplanation, setShowExplanation] = useState(false);

  const handleChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
  };

  /* -------------------------------
     Derived field (display only)
  -------------------------------- */
  const loanPercentIncome =
    formData.person_income > 0
      ? Number(formData.loan_amnt) / Number(formData.person_income)
      : 0;

  /* -------------------------------
     Validation (frontend guard)
  -------------------------------- */
  const validateForm = () => {
    const errors = {};
    const age = Number(formData.person_age);
    const maxYears = age - 18;

    if (age < 18 || age > 100)
      errors.person_age = "Age must be between 18 and 100";

    if (formData.person_income <= 0)
      errors.person_income = "Income must be greater than 0";

    if (formData.loan_amnt <= 0)
      errors.loan_amnt = "Loan amount must be greater than 0";

    if (formData.loan_int_rate <= 0 || formData.loan_int_rate > 100)
      errors.loan_int_rate = "Interest rate must be between 0 and 100";

    if (formData.person_emp_length > maxYears)
      errors.person_emp_length =
        "Employment length cannot exceed age minus 18";

    if (formData.cb_person_cred_hist_length > maxYears)
      errors.cb_person_cred_hist_length =
        "Credit history cannot exceed age minus 18";

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /* -------------------------------
     Submit
  -------------------------------- */
  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setError("");
    setFieldErrors({});
    setResult(null);
    setShowExplanation(false);

    try {
      const payload = {
        person_age: Number(formData.person_age),
        person_income: Number(formData.person_income),
        person_emp_length: Number(formData.person_emp_length),
        loan_amnt: Number(formData.loan_amnt),
        loan_int_rate: Number(formData.loan_int_rate),
        cb_person_cred_hist_length: Number(
          formData.cb_person_cred_hist_length
        ),
        cb_person_default_on_file:
          formData.cb_person_default_on_file === "Y" ? 1 : 0,
        loan_grade: formData.loan_grade,
        person_home_ownership: formData.person_home_ownership,
        loan_intent: formData.loan_intent
      };

      const response = await predictCreditRisk(payload);
      setResult(response.data);

    } catch (err) {
      if (err.type === "RATE_LIMIT") {
        setError(err.message);
        return;
      }

      setError(err.message || "Prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  /* -------------------------------
     UI
  -------------------------------- */
  return (
    <div className="container">
      <h2>Credit Risk Prediction</h2>

      <div className="form">
        {Object.keys(formData).map((key) => (
          <div className="field" key={key}>
            <label>{labels[key]}</label>

            {selectOptions[key] ? (
              <select
                value={formData[key]}
                onChange={(e) => handleChange(key, e.target.value)}
              >
                {selectOptions[key].map((opt) =>
                  typeof opt === "string" ? (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ) : (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  )
                )}
              </select>
            ) : (
              <input
                type="number"
                value={formData[key]}
                onChange={(e) => handleChange(key, e.target.value)}
              />
            )}

            {fieldErrors[key] && (
              <span className="error">{fieldErrors[key]}</span>
            )}
          </div>
        ))}

        <div className="field">
          <label>Loan % of Income (auto)</label>
          <input type="text" value={loanPercentIncome.toFixed(2)} disabled />
        </div>
      </div>

      <button onClick={handleSubmit} disabled={loading}>
        {loading ? "Predicting..." : "Predict"}
      </button>

      {error && <p className="error">{error}</p>}

      {result && (() => {
        const prob = result.default_probability;
        const risk = getRiskMeta(prob);

        return (
          <div className="result">
            <h3>Prediction Result</h3>

            <p>
              <strong>Risk of Non-Repayment:</strong>{" "}
              <span style={{ color: risk.color, fontWeight: "bold" }}>
                {(prob * 100).toFixed(2)}%
              </span>
            </p>

            <p>
              <strong>Risk Level:</strong>{" "}
              <span style={{ color: risk.color, fontWeight: "bold" }}>
                {risk.label}
              </span>
            </p>

            <p>{risk.message}</p>

            {result.explanation?.length > 0 && (
              <>
                <button
                  style={{ marginTop: "10px" }}
                  onClick={() => setShowExplanation(!showExplanation)}
                >
                  {showExplanation ? "Hide reasoning" : "Why this decision?"}
                </button>

                {showExplanation && (
                  <ul style={{ marginTop: "10px" }}>
                    {result.explanation.map((text, idx) => (
                      <li key={idx}>{text}</li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        );
      })()}
    </div>
  );
}
