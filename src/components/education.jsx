import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, School, Save, AlertCircle, CheckCircle } from "lucide-react";
import { useFormContext } from "../context/FormContext";
import ValidationToast from "./ValidationToast";

function Education() {
  const { formData, updateSection, saveDraft, isSubmitting, isFieldEditable, isCorrectionMode, isFieldModified } = useFormContext();
  const educationData = formData.education || {};
  const navigate = useNavigate();
  const [savingDraft, setSavingDraft] = useState(false);
  const [toastFields, setToastFields] = useState(null);

  const REQUIRED = [
    { key: "school10", label: "10th School Name" },
    { key: "board10", label: "10th Board" },
    { key: "year10", label: "10th Year of Passing" },
    { key: "percentage10", label: "10th Percentage / CGPA" },
    { key: "college12", label: "12th College Name" },
    { key: "stream12", label: "12th Stream" },
    { key: "year12", label: "12th Year of Passing" },
    { key: "percentage12", label: "12th Percentage / CGPA" },
  ];

  // Percentage validator: 0–100, max 2 dp
  const clampPercent = (v) => {
    const cleaned = v.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    const integer = parts[0].slice(0, 3);
    const decimal = parts[1] !== undefined ? "." + parts[1].slice(0, 2) : "";
    const num = parseFloat(integer + decimal);
    if (!isNaN(num) && num > 100) return "100";
    return integer + decimal;
  };

  const SANITIZERS = {
    board10: (v) => v.replace(/[^a-zA-Z\s]/g, ""),
    stream12: (v) => v.replace(/[^a-zA-Z\s]/g, ""),
    year10: (v) => v.replace(/\D/g, "").slice(0, 4),
    year12: (v) => v.replace(/\D/g, "").slice(0, 4),
    percentage10: clampPercent,
    percentage12: clampPercent,
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const sanitized = SANITIZERS[name] ? SANITIZERS[name](value) : value;
    updateSection("education", { [name]: sanitized });
  };

  const handleSave = async (redirect = false) => {
    if (redirect) {
      const missing = REQUIRED
        .filter(({ key }) => !educationData[key])
        .map(({ label }) => label);
      if (missing.length > 0) {
        setToastFields(missing);
        return;
      }
    }
    setSavingDraft(true);
    try {
      await saveDraft();
      if (redirect) {
        navigate("/activities");
      } else {
        alert("Draft saved successfully!");
      }
    } catch (e) {
      alert("Failed to save draft: " + e.message);
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in-up">
      {toastFields !== null && (
        <ValidationToast
          message="Please fill all required fields before continuing"
          fields={toastFields}
          onClose={() => setToastFields(null)}
        />
      )}
      <div className="mb-6 animate-slide-down">
        <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-2">Educational History</h2>
        <p className="text-slate-500 font-medium">Provide details about your previous education</p>
      </div>

      <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-indigo-100/50 border border-white p-8">
        <form className="space-y-8">
          {/* 10th Standard */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <School className="w-5 h-5 text-indigo-600" />
              10th Standard
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  School Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="school10"
                  value={educationData.school10 || ""}
                  onChange={handleChange}
                  required
                  maxLength={120}
                  disabled={!isFieldEditable("education", "school10")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "school10")
                    ? isFieldModified("education", "school10")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="Enter school name"
                />
                {isCorrectionMode && isFieldEditable("education", "school10") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "school10") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.school10?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Board <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="board10"
                  value={educationData.board10 || ""}
                  onChange={handleChange}
                  required
                  maxLength={60}
                  disabled={!isFieldEditable("education", "board10")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "board10")
                    ? isFieldModified("education", "board10")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="e.g., CBSE, ICSE, State Board"
                />
                {isCorrectionMode && isFieldEditable("education", "board10") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "board10") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.board10?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Year of Passing <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="year10"
                  value={educationData.year10 || ""}
                  onChange={handleChange}
                  required
                  maxLength={4}
                  inputMode="numeric"
                  disabled={!isFieldEditable("education", "year10")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "year10")
                    ? isFieldModified("education", "year10")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="e.g., 2020"
                />
                {isCorrectionMode && isFieldEditable("education", "year10") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "year10") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.year10?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Percentage / CGPA <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="percentage10"
                  value={educationData.percentage10 || ""}
                  onChange={handleChange}
                  required
                  inputMode="decimal"
                  maxLength={6}
                  disabled={!isFieldEditable("education", "percentage10")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "percentage10")
                    ? isFieldModified("education", "percentage10")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="e.g., 85.5 or 9.2"
                />
                {isCorrectionMode && isFieldEditable("education", "percentage10") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "percentage10") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.percentage10?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 12th / Diploma */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              12th Standard / Diploma
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  College Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="college12"
                  value={educationData.college12 || ""}
                  onChange={handleChange}
                  required
                  maxLength={120}
                  disabled={!isFieldEditable("education", "college12")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "college12")
                    ? isFieldModified("education", "college12")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="Enter college name"
                />
                {isCorrectionMode && isFieldEditable("education", "college12") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "college12") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.college12?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Stream <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="stream12"
                  value={educationData.stream12 || ""}
                  onChange={handleChange}
                  required
                  maxLength={60}
                  disabled={!isFieldEditable("education", "stream12")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "stream12")
                    ? isFieldModified("education", "stream12")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="e.g., Science, Commerce, Arts"
                />
                {isCorrectionMode && isFieldEditable("education", "stream12") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "stream12") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.stream12?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Year of Passing <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="year12"
                  value={educationData.year12 || ""}
                  onChange={handleChange}
                  required
                  maxLength={4}
                  inputMode="numeric"
                  disabled={!isFieldEditable("education", "year12")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "year12")
                    ? isFieldModified("education", "year12")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="e.g., 2022"
                />
                {isCorrectionMode && isFieldEditable("education", "year12") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "year12") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.year12?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Percentage / CGPA <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="percentage12"
                  value={educationData.percentage12 || ""}
                  onChange={handleChange}
                  required
                  inputMode="decimal"
                  maxLength={6}
                  disabled={!isFieldEditable("education", "percentage12")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("education", "percentage12")
                    ? isFieldModified("education", "percentage12")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="e.g., 85.5 or 9.2"
                />
                {isCorrectionMode && isFieldEditable("education", "percentage12") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("education", "percentage12") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.education?.percentage12?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-8 border-t border-slate-100">
            <Link
              to="/admission"
              className="px-6 py-3 border-2 border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center hover:-translate-y-0.5"
            >
              Previous
            </Link>
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={isSubmitting || savingDraft}
              className="px-6 py-3 border-2 border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center gap-2 hover:-translate-y-0.5"
            >
              <Save className="w-5 h-5 text-slate-500" />
              {savingDraft ? "Saving..." : "Save as Draft"}
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSubmitting || savingDraft}
              className={`flex-1 px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg text-center flex items-center justify-center gap-2 hover:-translate-y-0.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-indigo-200/50 hover:from-indigo-700 hover:to-purple-700`}
            >
              Save & Continue to Activities →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Education;
