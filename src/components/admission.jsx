import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, Calendar, DollarSign, Save, AlertCircle, CheckCircle } from "lucide-react";
import { useFormContext } from "../context/FormContext";
import ValidationToast from "./ValidationToast";

function Admission() {
  const { formData, updateSection, saveDraft, isSubmitting, isFieldEditable, isCorrectionMode, isFieldModified } = useFormContext();
  const admissionData = formData.admission || {};
  const navigate = useNavigate();
  const [savingDraft, setSavingDraft] = useState(false);
  const [toastFields, setToastFields] = useState(null);
  const [touched, setTouched] = useState({});

  // Real-time sanitizers per field
  const SANITIZERS = {
    academicYear: (v) => v.replace(/\D/g, "").slice(0, 4),
    branch: (v) => v.replace(/[^a-zA-Z\s]/g, ""),
    usn: (v) => v.replace(/[^a-zA-Z0-9]/g, "").toUpperCase(),
    entranceRank: (v) => v.replace(/\D/g, ""),
    feeStructure: (v) => v.replace(/\D/g, ""),
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const sanitized = SANITIZERS[name] ? SANITIZERS[name](value) : value;
    updateSection("admission", { [name]: sanitized });
    setTouched((t) => ({ ...t, [name]: true }));
  };

  const handleBlur = (e) => {
    setTouched((t) => ({ ...t, [e.target.name]: true }));
  };

  const fieldErr = (key) => touched[key] && !admissionData[key];

  const REQUIRED = [
    { key: "academicYear", label: "Academic Year" },
    { key: "course", label: "Course" },
    { key: "branch", label: "Branch" },
    { key: "usn", label: "USN / Roll No" },
    { key: "admissionType", label: "Admission Type" },
    { key: "admissionDate", label: "Admission Date" },
  ];

  const isComplete = REQUIRED.every(({ key }) => !!admissionData[key]);

  const handleSave = async (redirect = false) => {
    if (redirect) {
      const missing = REQUIRED.filter(({ key }) => !admissionData[key]).map(({ label }) => label);
      if (missing.length > 0) {
        const allTouched = {};
        REQUIRED.forEach(({ key }) => { allTouched[key] = true; });
        setTouched(allTouched);
        setToastFields(missing);
        return;
      }
    }
    setSavingDraft(true);
    try {
      await saveDraft();
      if (redirect) {
        navigate("/education");
      }
      // silent save — no alert needed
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
        <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-2">Admission Details</h2>
        <p className="text-slate-500 font-medium">Provide your course and admission information</p>
      </div>

      <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-indigo-100/50 border border-white p-8">
        <form className="space-y-8">
          {/* Course Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              Course Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Academic Year <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="academicYear"
                  value={admissionData.academicYear || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  maxLength={4}
                  inputMode="numeric"
                  disabled={!isFieldEditable("admission", "academicYear")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("academicYear")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("admission", "academicYear")
                      ? isFieldModified("admission", "academicYear")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                  placeholder="e.g., 2024"
                />
                {fieldErr("academicYear") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Academic Year is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("admission", "academicYear") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "academicYear") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.academicYear?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course <span className="text-red-500">*</span>
                </label>
                <select
                  name="course"
                  value={admissionData.course || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  disabled={!isFieldEditable("admission", "course")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("course")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("admission", "course")
                      ? isFieldModified("admission", "course")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                >
                  <option value="">Select Course</option>
                  <option value="BTech">BTech</option>
                  <option value="BE">BE</option>
                  <option value="BSc">BSc</option>
                  <option value="MSc">MSc</option>
                  <option value="Other">Other</option>
                </select>
                {fieldErr("course") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Please select a Course
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("admission", "course") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "course") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.course?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {admissionData.course === 'Other' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Other Course
                  </label>
                  <input
                    type="text"
                    name="otherCourse"
                    value={admissionData.otherCourse || ""}
                    onChange={handleChange}
                    disabled={!isFieldEditable("admission", "otherCourse")}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500"
                    placeholder="Specify course"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Branch <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="branch"
                  value={admissionData.branch || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  maxLength={60}
                  disabled={!isFieldEditable("admission", "branch")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("branch")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("admission", "branch")
                      ? isFieldModified("admission", "branch")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                  placeholder="e.g., Computer Science"
                />
                {fieldErr("branch") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Branch is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("admission", "branch") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "branch") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.branch?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  USN / Roll No <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="usn"
                  value={admissionData.usn || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  maxLength={20}
                  style={{ textTransform: 'uppercase' }}
                  disabled={!isFieldEditable("admission", "usn")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("usn")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("admission", "usn")
                      ? isFieldModified("admission", "usn")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                  placeholder="Enter USN/Roll No"
                />
                {fieldErr("usn") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> USN / Roll No is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("admission", "usn") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "usn") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.usn?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Admission Details */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              Admission Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admission Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="admissionType"
                  value={admissionData.admissionType || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  disabled={!isFieldEditable("admission", "admissionType")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("admissionType")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("admission", "admissionType")
                      ? isFieldModified("admission", "admissionType")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                >
                  <option value="">Select Type</option>
                  <option value="CET">CET</option>
                  <option value="Management">Management</option>
                  <option value="Direct">Direct</option>
                  <option value="Other">Other</option>
                </select>
                {fieldErr("admissionType") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Please select an Admission Type
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("admission", "admissionType") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "admissionType") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.admissionType?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {admissionData.admissionType === 'Other' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Other Admission Type
                  </label>
                  <input
                    type="text"
                    name="otherAdmissionType"
                    value={admissionData.otherAdmissionType || ""}
                    onChange={handleChange}
                    disabled={!isFieldEditable("admission", "otherAdmissionType")}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500"
                    placeholder="Specify admission type"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admission Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="admissionDate"
                  value={admissionData.admissionDate || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  disabled={!isFieldEditable("admission", "admissionDate")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("admissionDate")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("admission", "admissionDate")
                      ? isFieldModified("admission", "admissionDate")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                />
                {fieldErr("admissionDate") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Admission Date is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("admission", "admissionDate") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "admissionDate") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.admissionDate?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Entrance Exam
                </label>
                <input
                  type="text"
                  name="entranceExam"
                  value={admissionData.entranceExam || ""}
                  onChange={handleChange}
                  disabled={!isFieldEditable("admission", "entranceExam")}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500"
                  placeholder="e.g., JEE, KCET"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Entrance Rank
                </label>
                <input
                  type="text"
                  name="entranceRank"
                  value={admissionData.entranceRank || ""}
                  onChange={handleChange}
                  inputMode="numeric"
                  disabled={!isFieldEditable("admission", "entranceRank")}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500"
                  placeholder="Enter rank (numbers only)"
                />
              </div>
            </div>
          </div>

          {/* Financial Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <DollarSign className="w-5 h-5 text-indigo-600" />
              Financial Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fee Structure
                </label>
                <input
                  type="text"
                  name="feeStructure"
                  value={admissionData.feeStructure || ""}
                  onChange={handleChange}
                  inputMode="numeric"
                  disabled={!isFieldEditable("admission", "feeStructure")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("admission", "feeStructure")
                    ? isFieldModified("admission", "feeStructure")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                  placeholder="Annual fee amount"
                />
                {isCorrectionMode && isFieldEditable("admission", "feeStructure") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("admission", "feeStructure") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.admission?.feeStructure?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scholarship
                </label>
                <select
                  name="scholarship"
                  value={admissionData.scholarship || "No"}
                  onChange={handleChange}
                  disabled={!isFieldEditable("admission", "scholarship")}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-8 border-t border-slate-100">
            <Link
              to="/"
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
              className={`flex-1 px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg text-center flex items-center justify-center gap-2 hover:-translate-y-0.5 ${isComplete
                ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-indigo-200/50"
                : "bg-gradient-to-r from-rose-500 to-red-500 text-white hover:shadow-rose-200/50 cursor-pointer"
                }`}
            >
              {savingDraft ? "Saving..." : isComplete ? "Save & Continue to Education →" : "⚠ Fill all required fields to continue"}
            </button>
          </div>
          {!isComplete && (
            <p className="text-xs text-center text-amber-600 mt-2 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {REQUIRED.filter(({ key }) => !admissionData[key]).length} required field(s) still empty
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default Admission;
