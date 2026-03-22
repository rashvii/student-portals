import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Upload, Phone, Users, Loader2, Check, Save, AlertCircle, CheckCircle } from "lucide-react";
import { useFormContext } from "../context/FormContext";
import { useAuth } from "../context/AuthContext";
import { uploadFile } from "../services/upload";
import ValidationToast from "./ValidationToast";

function StudentDetails() {
  const { formData, updateSection, saveDraft, isSubmitting, isFieldEditable, isCorrectionMode, isFieldModified } = useFormContext();
  const { user } = useAuth();
  const navigate = useNavigate();
  const studentData = formData.studentDetails || {};
  const [uploading, setUploading] = useState({ photo: false, birth: false, aadhaar: false });
  const [uploadError, setUploadError] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [toastFields, setToastFields] = useState(null);
  const [touched, setTouched] = useState({});
  const [saveToast, setSaveToast] = useState(null); // { type: 'success'|'error', msg: string }

  // Real-time sanitizers: block invalid chars as the user types
  const SANITIZERS = {
    fullName: (v) => v.replace(/[^a-zA-Z\s]/g, ""),
    parentName: (v) => v.replace(/[^a-zA-Z\s]/g, ""),
    mobile: (v) => v.replace(/\D/g, "").slice(0, 10),
    parentContact: (v) => v.replace(/\D/g, "").slice(0, 10),
    address: (v) => v.slice(0, 300),
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const sanitized = SANITIZERS[name] ? SANITIZERS[name](value) : value;
    updateSection("studentDetails", { [name]: sanitized });
    // Clear error as user types
    setTouched((t) => ({ ...t, [name]: true }));
  };

  const handleBlur = (e) => {
    setTouched((t) => ({ ...t, [e.target.name]: true }));
  };

  const handleFileUpload = async (field, file) => {
    if (!file) return;
    setUploadError(null);
    setUploading((u) => ({ ...u, [field]: true }));
    try {
      const url = await uploadFile(file);
      if (url) {
        updateSection("studentDetails", { [field]: url });
        setTouched((t) => ({ ...t, [field]: true }));
      }
    } catch (err) {
      setUploadError(err.message || "Upload failed");
    } finally {
      setUploading((u) => ({ ...u, [field]: false }));
    }
  };

  // Required fields for this section
  const REQUIRED = [
    { key: "fullName", label: "Full Name" },
    { key: "gender", label: "Gender" },
    { key: "dob", label: "Date of Birth" },
    { key: "mobile", label: "Mobile Number" },
    { key: "address", label: "Address" },
    { key: "parentName", label: "Parent / Guardian Name" },
    { key: "parentContact", label: "Parent Contact" },
    { key: "birthCertificateUrl", label: "Birth Certificate" },
    { key: "aadhaarUrl", label: "Aadhaar / Govt ID" },
  ];

  // Check if a field should show an error
  const fieldErr = (key) => touched[key] && !studentData[key];

  // True only when every required field has a value
  const isComplete = REQUIRED.every(({ key }) => !!studentData[key]);

  const handleSave = async (redirect = false) => {
    if (redirect) {
      const missing = REQUIRED.filter(({ key }) => !studentData[key]).map(({ label }) => label);
      if (missing.length > 0) {
        const allTouched = {};
        REQUIRED.forEach(({ key }) => { allTouched[key] = true; });
        setTouched(allTouched);
        setToastFields(missing);
        return;
      }
    }
    setSavingDraft(true);
    setSaveToast(null);
    try {
      await saveDraft();
      if (redirect) {
        navigate("/admission");
      } else {
        setSaveToast({ type: 'success', msg: '✅ Changes saved successfully!' });
        setTimeout(() => setSaveToast(null), 3500);
      }
    } catch (e) {
      setSaveToast({ type: 'error', msg: '❌ Failed to save: ' + e.message });
      setTimeout(() => setSaveToast(null), 5000);
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in-up">
      {/* Validation Toast */}
      {toastFields !== null && (
        <ValidationToast
          fields={toastFields}
          onClose={() => setToastFields(null)}
        />
      )}

      {/* Save result banner */}
      {saveToast && (
        <div className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 px-5 py-3 rounded-xl shadow-xl text-sm font-semibold text-white transition-all ${saveToast.type === 'success'
          ? 'bg-gradient-to-r from-emerald-500 to-green-600'
          : 'bg-gradient-to-r from-red-500 to-rose-600'
          }`}>
          {saveToast.msg}
        </div>
      )}
      {/* Page Header */}
      <div className="mb-6 animate-slide-down">
        <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-2">Personal Information</h2>
        <p className="text-slate-500 font-medium">Please provide your basic details and contact information</p>
      </div>

      {/* Form Card */}
      <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-indigo-100/50 border border-white p-8">
        <form className="space-y-8">
          {/* Personal Details Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <User className="w-5 h-5 text-indigo-600" />
              Personal Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Full Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={studentData.fullName || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  maxLength={80}
                  disabled={!isFieldEditable("studentDetails", "fullName")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("fullName")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("studentDetails", "fullName")
                      ? isFieldModified("studentDetails", "fullName")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                  placeholder="Enter your full name (letters only)"
                />
                {fieldErr("fullName") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Full Name is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "fullName") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "fullName") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.fullName?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Photograph */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Photograph
                </label>
                <div className="flex items-center gap-3">
                  <label className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${isCorrectionMode && isFieldEditable("studentDetails", "photoUrl")
                    ? isFieldModified("studentDetails", "photoUrl")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}>
                    {uploading.photo ? (
                      <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                    ) : studentData.photoUrl ? (
                      <Check className="w-5 h-5 text-green-600" />
                    ) : (
                      <Upload className="w-5 h-5 text-gray-500" />
                    )}
                    <span className="text-sm text-gray-600">
                      {uploading.photo ? "Uploading..." : studentData.photoUrl ? "Uploaded" : "Upload Photo"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={!isFieldEditable("studentDetails", "photoUrl")}
                      onChange={(e) => handleFileUpload("photoUrl", e.target.files?.[0])}
                    />
                  </label>
                  {isCorrectionMode && isFieldEditable("studentDetails", "photoUrl") && (
                    <div className="mt-1.5 flex items-start gap-1.5">
                      {isFieldModified("studentDetails", "photoUrl") ? (
                        <>
                          <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                          <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                          <p className="text-xs text-red-600 font-medium">
                            <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.photoUrl?.remark || "Correction Required"}
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Gender */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gender <span className="text-red-500">*</span>
                </label>
                <select
                  name="gender"
                  value={studentData.gender || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  disabled={!isFieldEditable("studentDetails", "gender")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("gender")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("studentDetails", "gender")
                      ? isFieldModified("studentDetails", "gender")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                {fieldErr("gender") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Please select your Gender
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "gender") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "gender") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.gender?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Date of Birth */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date of Birth <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name="dob"
                  value={studentData.dob || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  disabled={!isFieldEditable("studentDetails", "dob")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("dob")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("studentDetails", "dob")
                      ? isFieldModified("studentDetails", "dob")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                />
                {fieldErr("dob") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Date of Birth is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "dob") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "dob") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.dob?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Blood Group */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Blood Group
                </label>
                <select
                  name="bloodGroup"
                  value={studentData.bloodGroup || ""}
                  onChange={handleChange}
                  disabled={!isFieldEditable("studentDetails", "bloodGroup")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("studentDetails", "bloodGroup")
                    ? isFieldModified("studentDetails", "bloodGroup")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                    }`}
                >
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A−</option>
                  <option value="B+">B+</option>
                  <option value="B-">B−</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB−</option>
                  <option value="O+">O+</option>
                  <option value="O-">O−</option>
                  <option value="Other">Other</option>
                </select>
                {isCorrectionMode && isFieldEditable("studentDetails", "bloodGroup") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "bloodGroup") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.bloodGroup?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Documents Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Upload className="w-5 h-5 text-indigo-600" />
              Documents
            </h3>

            {uploadError && (
              <p className="text-sm text-red-600 mb-2">{uploadError}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Birth Certificate */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Birth Certificate <span className="text-red-500">*</span>
                </label>
                <label className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${fieldErr("birthCertificateUrl")
                  ? "border-red-400 bg-red-50"
                  : isCorrectionMode && isFieldEditable("studentDetails", "birthCertificateUrl")
                    ? isFieldModified("studentDetails", "birthCertificateUrl")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                  }`}>
                  {uploading.birth ? (
                    <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                  ) : studentData.birthCertificateUrl ? (
                    <Check className="w-5 h-5 text-green-600" />
                  ) : (
                    <Upload className="w-5 h-5 text-gray-500" />
                  )}
                  <span className="text-sm text-gray-600">
                    {uploading.birth ? "Uploading..." : studentData.birthCertificateUrl ? "Uploaded ✓" : "Upload Document"}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    disabled={!isFieldEditable("studentDetails", "birthCertificateUrl")}
                    onChange={(e) => handleFileUpload("birthCertificateUrl", e.target.files?.[0])}
                  />
                </label>
                {fieldErr("birthCertificateUrl") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Birth Certificate is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "birthCertificateUrl") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "birthCertificateUrl") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.birthCertificateUrl?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Aadhaar / Govt ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Aadhaar / Govt ID <span className="text-red-500">*</span>
                </label>
                <label className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${fieldErr("aadhaarUrl")
                  ? "border-red-400 bg-red-50"
                  : isCorrectionMode && isFieldEditable("studentDetails", "aadhaarUrl")
                    ? isFieldModified("studentDetails", "aadhaarUrl")
                      ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                      : "border-red-500 ring-1 ring-red-500 bg-red-50"
                    : "border-gray-300"
                  }`}>
                  {uploading.aadhaar ? (
                    <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                  ) : studentData.aadhaarUrl ? (
                    <Check className="w-5 h-5 text-green-600" />
                  ) : (
                    <Upload className="w-5 h-5 text-gray-500" />
                  )}
                  <span className="text-sm text-gray-600">
                    {uploading.aadhaar ? "Uploading..." : studentData.aadhaarUrl ? "Uploaded ✓" : "Upload Document"}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    disabled={!isFieldEditable("studentDetails", "aadhaarUrl")}
                    onChange={(e) => handleFileUpload("aadhaarUrl", e.target.files?.[0])}
                  />
                </label>
                {fieldErr("aadhaarUrl") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Aadhaar / Govt ID is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "aadhaarUrl") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "aadhaarUrl") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.aadhaarUrl?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Contact Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Phone className="w-5 h-5 text-indigo-600" />
              Contact Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Mobile Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none border-r border-gray-200 pr-2">
                    <span className="text-sm font-semibold text-gray-500">+91</span>
                  </div>
                  <input
                    type="tel"
                    name="mobile"
                    value={studentData.mobile || ""}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    maxLength={10}
                    inputMode="numeric"
                    disabled={!isFieldEditable("studentDetails", "mobile")}
                    className={`w-full pl-14 pr-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("mobile")
                      ? "border-red-400 bg-red-50"
                      : isCorrectionMode && isFieldEditable("studentDetails", "mobile")
                        ? isFieldModified("studentDetails", "mobile")
                          ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                          : "border-red-500 ring-1 ring-red-500 bg-red-50"
                        : "border-gray-300"
                      }`}
                    placeholder="10-digit mobile number"
                  />
                </div>
                {studentData.mobile && studentData.mobile.length < 10 && studentData.mobile.length > 0 && (
                  <p className="mt-1 text-xs text-amber-500">{10 - studentData.mobile.length} more digit(s) required</p>
                )}
                {fieldErr("mobile") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Mobile Number is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "mobile") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "mobile") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.mobile?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Email ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email ID <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={user ? user.email : studentData.email || ""}
                  onChange={handleChange}
                  required
                  disabled={!!user || !isFieldEditable("studentDetails", "email")}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:opacity-70 disabled:bg-gray-100"
                  placeholder="student@example.com"
                />
              </div>

              {/* Address */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="address"
                  value={studentData.address || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  rows="3"
                  disabled={!isFieldEditable("studentDetails", "address")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("address")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("studentDetails", "address")
                      ? isFieldModified("studentDetails", "address")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                  placeholder="Enter your complete address"
                ></textarea>
                {fieldErr("address") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Address is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "address") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "address") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.address?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Parent/Guardian Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Users className="w-5 h-5 text-indigo-600" />
              Parent/Guardian Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Parent Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Parent / Guardian Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="parentName"
                  value={studentData.parentName || ""}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  required
                  maxLength={80}
                  disabled={!isFieldEditable("studentDetails", "parentName")}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("parentName")
                    ? "border-red-400 bg-red-50"
                    : isCorrectionMode && isFieldEditable("studentDetails", "parentName")
                      ? isFieldModified("studentDetails", "parentName")
                        ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                        : "border-red-500 ring-1 ring-red-500 bg-red-50"
                      : "border-gray-300"
                    }`}
                  placeholder="Enter parent/guardian name (letters only)"
                />
                {fieldErr("parentName") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Parent / Guardian Name is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "parentName") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "parentName") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.parentName?.remark || "Correction Required"}
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Parent Contact */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Parent Contact <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none border-r border-gray-200 pr-2">
                    <span className="text-sm font-semibold text-gray-500">+91</span>
                  </div>
                  <input
                    type="tel"
                    name="parentContact"
                    value={studentData.parentContact || ""}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    required
                    maxLength={10}
                    inputMode="numeric"
                    disabled={!isFieldEditable("studentDetails", "parentContact")}
                    className={`w-full pl-14 pr-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${fieldErr("parentContact")
                      ? "border-red-400 bg-red-50"
                      : isCorrectionMode && isFieldEditable("studentDetails", "parentContact")
                        ? isFieldModified("studentDetails", "parentContact")
                          ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                          : "border-red-500 ring-1 ring-red-500 bg-red-50"
                        : "border-gray-300"
                      }`}
                    placeholder="10-digit contact number"
                  />
                </div>
                {studentData.parentContact && studentData.parentContact.length < 10 && studentData.parentContact.length > 0 && (
                  <p className="mt-1 text-xs text-amber-500">{10 - studentData.parentContact.length} more digit(s) required</p>
                )}
                {fieldErr("parentContact") && (
                  <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Parent Contact is required
                  </p>
                )}
                {isCorrectionMode && isFieldEditable("studentDetails", "parentContact") && (
                  <div className="mt-1.5 flex items-start gap-1.5">
                    {isFieldModified("studentDetails", "parentContact") ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                        <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                        <p className="text-xs text-red-600 font-medium">
                          <span className="font-bold">Admin Remark:</span> {formData.verification_status?.studentDetails?.parentContact?.remark || "Correction Required"}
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
              disabled={savingDraft}
              className={`flex-1 px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg text-center flex items-center justify-center gap-2 hover:-translate-y-0.5 ${isComplete
                ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-indigo-200/50"
                : "bg-gradient-to-r from-rose-500 to-red-500 text-white hover:shadow-rose-200/50 cursor-pointer"
                }`}
            >
              {savingDraft ? "Saving..." : isComplete ? "Save & Continue to Admission →" : "⚠ Complete Required Fields to Continue"}
            </button>
          </div>
          {!isComplete && (
            <p className="text-xs text-center text-amber-600 mt-2 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {REQUIRED.filter(({ key }) => !studentData[key]).length} required field(s) still empty
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default StudentDetails;

