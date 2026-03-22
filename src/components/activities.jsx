import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Award, Briefcase, Trophy, Upload, Loader2, Check, Save, AlertCircle, CheckCircle } from "lucide-react";
import { useFormContext } from "../context/FormContext";
import { useAuth } from "../context/AuthContext";
import { uploadFile } from "../services/upload";
import ValidationToast from "./ValidationToast";

function Activities() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formData, updateSection, submitApplication, saveDraft, isSubmitting, submitError, applicationId, isFieldEditable, isCorrectionMode, isFieldModified } =
    useFormContext();
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [toastFields, setToastFields] = useState(null);

  // Required across all prior sections — checked before going to Review
  const ALL_REQUIRED = [
    // Personal
    { section: "studentDetails", key: "fullName", label: "Full Name (Personal)" },
    { section: "studentDetails", key: "gender", label: "Gender (Personal)" },
    { section: "studentDetails", key: "dob", label: "Date of Birth (Personal)" },
    { section: "studentDetails", key: "mobile", label: "Mobile Number (Personal)" },
    { section: "studentDetails", key: "address", label: "Address (Personal)" },
    { section: "studentDetails", key: "parentName", label: "Parent Name (Personal)" },
    { section: "studentDetails", key: "parentContact", label: "Parent Contact (Personal)" },
    { section: "studentDetails", key: "birthCertificateUrl", label: "Birth Certificate (Personal)" },
    { section: "studentDetails", key: "aadhaarUrl", label: "Aadhaar / Govt ID (Personal)" },
    // Admission
    { section: "admission", key: "academicYear", label: "Academic Year (Admission)" },
    { section: "admission", key: "course", label: "Course (Admission)" },
    { section: "admission", key: "branch", label: "Branch (Admission)" },
    { section: "admission", key: "usn", label: "USN / Roll No (Admission)" },
    { section: "admission", key: "admissionType", label: "Admission Type (Admission)" },
    { section: "admission", key: "admissionDate", label: "Admission Date (Admission)" },
    // Education
    { section: "education", key: "school10", label: "10th School Name (Education)" },
    { section: "education", key: "board10", label: "10th Board (Education)" },
    { section: "education", key: "year10", label: "10th Year of Passing (Education)" },
    { section: "education", key: "percentage10", label: "10th Percentage (Education)" },
    { section: "education", key: "college12", label: "12th College Name (Education)" },
    { section: "education", key: "stream12", label: "12th Stream (Education)" },
    { section: "education", key: "year12", label: "12th Year of Passing (Education)" },
    { section: "education", key: "percentage12", label: "12th Percentage (Education)" },
  ];

  const activitiesData = formData.activities || {};
  const documentUrls = Array.isArray(activitiesData.documentUrls) ? activitiesData.documentUrls : [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    updateSection("activities", { [name]: value });
  };

  /* New handler with category support */
  const handleFilesUpload = (category) => async (e) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const newDocs = [];
      for (const file of files) {
        const url = await uploadFile(file);
        if (url) {
          // Store object with metadata
          newDocs.push({ url, name: file.name, type: file.type });
        }
      }

      if (newDocs.length) {
        // Appending to specific list (e.g. 'certificationFiles')
        const currentList = activitiesData[category] || [];
        // Also update legacy documentUrls for backward compatibility if needed, 
        // but let's stick to new fields to avoid duplication in UI
        updateSection("activities", {
          [category]: [...currentList, ...newDocs]
        });
      }
      e.target.value = "";
    } catch (err) {
      setUploadError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all required fields from prior sections before going to Review
    const missing = ALL_REQUIRED
      .filter(({ section, key }) => !formData[section]?.[key])
      .map(({ label }) => label);
    if (missing.length > 0) {
      setToastFields(missing);
      return;
    }

    // Save draft first so data is persisted, then go to review
    try {
      await saveDraft();
    } catch (_) {
      // ignore draft save error, student can still review
    }
    navigate('/review');
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      await saveDraft();
      alert("Draft saved successfully!");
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
          message="Please complete all required fields before submitting"
          fields={toastFields}
          onClose={() => setToastFields(null)}
        />
      )}
      <div className="mb-6 animate-slide-down">
        <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-2">Activities & Professional Growth</h2>
        <p className="text-slate-500 font-medium">Share your achievements, certifications, and extracurricular activities</p>
      </div>

      <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-indigo-100/50 border border-white p-8">
        <form className="space-y-8" onSubmit={handleSubmit}>
          {/* Certifications */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Certifications
            </h3>

            <div className="space-y-4">
              <textarea
                rows="4"
                name="certifications"
                value={activitiesData.certifications || ""}
                onChange={handleChange}
                disabled={!isFieldEditable("activities", "certifications")}
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("activities", "certifications")
                  ? isFieldModified("activities", "certifications")
                    ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                    : "border-red-500 ring-1 ring-red-500 bg-red-50"
                  : "border-gray-300"
                  }`}
                placeholder="List your certifications (e.g., AWS Certified Cloud Practitioner, Python Bootcamp)..."
              ></textarea>
              {isCorrectionMode && isFieldEditable("activities", "certifications") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "certifications") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.certifications?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}

              {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}

              {/* Display uploaded files for this section */}
              {activitiesData.certificationFiles?.length > 0 && (
                <div className="mb-2 space-y-1">
                  {activitiesData.certificationFiles.map((doc, idx) => (
                    <div key={idx} className="text-sm text-green-600 flex items-center gap-2">
                      <Check className="w-3 h-3" /> {doc.name || "Uploaded File"}
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                {uploading ? (
                  <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                ) : (
                  <Upload className="w-5 h-5 text-gray-500" />
                )}
                <span className="text-sm text-gray-600">
                  {uploading ? "Uploading..." : "Upload Certification Documents"}
                </span>
                <input type="file" multiple className="hidden"
                  onChange={handleFilesUpload("certificationFiles")}
                  disabled={uploading || hasSubmitted || !isFieldEditable("activities", "certificationFiles")}
                />
              </label>
              {isCorrectionMode && isFieldEditable("activities", "certificationFiles") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "certificationFiles") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.certificationFiles?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Further sections omitted for brevity in search block, but represented in replacement content... */}
          {/* Re-writing only the changed parts would be complex due to context. I will assume the user has the file open or I have the content. */}
          {/* I have the content from previous view. */}

          {/* ... (Workshops, Internships, Projects, Sports sections identical to previous) ... */}

          {/* Actually I can just replace the top and bottom parts using multiple chunks if needed, or replace the whole file content I have. */}
          {/* I will use the whole file content I have cached to ensure consistency. */}

          {/* Workshops / Seminars */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Workshops / Seminars
            </h3>

            <div className="space-y-4">
              <textarea
                rows="4"
                name="workshops"
                value={activitiesData.workshops || ""}
                onChange={handleChange}
                disabled={!isFieldEditable("activities", "workshops")}
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("activities", "workshops")
                  ? isFieldModified("activities", "workshops")
                    ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                    : "border-red-500 ring-1 ring-red-500 bg-red-50"
                  : "border-gray-300"
                  }`}
                placeholder="Describe workshops or seminars you've attended..."
              ></textarea>
              {isCorrectionMode && isFieldEditable("activities", "workshops") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "workshops") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.workshops?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* Display uploaded files for this section */}
              {activitiesData.workshopFiles?.length > 0 && (
                <div className="mb-2 space-y-1">
                  {activitiesData.workshopFiles.map((doc, idx) => (
                    <div key={idx} className="text-sm text-green-600 flex items-center gap-2">
                      <Check className="w-3 h-3" /> {doc.name || "Uploaded File"}
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                {uploading ? <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" /> : <Upload className="w-5 h-5 text-gray-500" />}
                <span className="text-sm text-gray-600">{uploading ? "Uploading..." : "Upload Supporting Documents"}</span>
                <input type="file" multiple className="hidden"
                  onChange={handleFilesUpload("workshopFiles")}
                  disabled={uploading || !isFieldEditable("activities", "workshopFiles")}
                />
              </label>
              {isCorrectionMode && isFieldEditable("activities", "workshopFiles") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "workshopFiles") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.workshopFiles?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Internships */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Internships
            </h3>

            <div className="space-y-4">
              <textarea
                rows="4"
                name="internships"
                value={activitiesData.internships || ""}
                onChange={handleChange}
                disabled={!isFieldEditable("activities", "internships")}
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("activities", "internships")
                  ? isFieldModified("activities", "internships")
                    ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                    : "border-red-500 ring-1 ring-red-500 bg-red-50"
                  : "border-gray-300"
                  }`}
                placeholder="Describe your internship experiences..."
              ></textarea>
              {isCorrectionMode && isFieldEditable("activities", "internships") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "internships") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.internships?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}

              {activitiesData.internshipFiles?.length > 0 && (
                <div className="mb-2 space-y-1">
                  {activitiesData.internshipFiles.map((doc, idx) => (
                    <div key={idx} className="text-sm text-green-600 flex items-center gap-2">
                      <Check className="w-3 h-3" /> {doc.name || "Uploaded File"}
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                {uploading ? <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" /> : <Upload className="w-5 h-5 text-gray-500" />}
                <span className="text-sm text-gray-600">{uploading ? "Uploading..." : "Upload Internship Certificates"}</span>
                <input type="file" multiple className="hidden"
                  onChange={handleFilesUpload("internshipFiles")}
                  disabled={uploading || !isFieldEditable("activities", "internshipFiles")}
                />
              </label>
              {isCorrectionMode && isFieldEditable("activities", "internshipFiles") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "internshipFiles") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.internshipFiles?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Projects */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Projects
            </h3>

            <div className="space-y-4">
              <textarea
                rows="4"
                name="projects"
                value={activitiesData.projects || ""}
                onChange={handleChange}
                disabled={!isFieldEditable("activities", "projects")}
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("activities", "projects")
                  ? isFieldModified("activities", "projects")
                    ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                    : "border-red-500 ring-1 ring-red-500 bg-red-50"
                  : "border-gray-300"
                  }`}
                placeholder="Describe your projects and achievements..."
              ></textarea>
              {isCorrectionMode && isFieldEditable("activities", "projects") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "projects") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.projects?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}

              {activitiesData.projectFiles?.length > 0 && (
                <div className="mb-2 space-y-1">
                  {activitiesData.projectFiles.map((doc, idx) => (
                    <div key={idx} className="text-sm text-green-600 flex items-center gap-2">
                      <Check className="w-3 h-3" /> {doc.name || "Uploaded File"}
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                {uploading ? <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" /> : <Upload className="w-5 h-5 text-gray-500" />}
                <span className="text-sm text-gray-600">{uploading ? "Uploading..." : "Upload Project Documentation"}</span>
                <input type="file" multiple className="hidden"
                  onChange={handleFilesUpload("projectFiles")}
                  disabled={uploading || !isFieldEditable("activities", "projectFiles")}
                />
              </label>
              {isCorrectionMode && isFieldEditable("activities", "projectFiles") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "projectFiles") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.projectFiles?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sports / Cultural Activities */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2 border-b pb-2">
              <Trophy className="w-5 h-5 text-indigo-600" />
              Sports / Cultural Activities
            </h3>

            <div className="space-y-4">
              <textarea
                rows="4"
                name="sports"
                value={activitiesData.sports || ""}
                onChange={handleChange}
                disabled={!isFieldEditable("activities", "sports")}
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all disabled:bg-gray-100 disabled:text-gray-500 ${isCorrectionMode && isFieldEditable("activities", "sports")
                  ? isFieldModified("activities", "sports")
                    ? "border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30"
                    : "border-red-500 ring-1 ring-red-500 bg-red-50"
                  : "border-gray-300"
                  }`}
                placeholder="Describe your sports or cultural activities..."
              ></textarea>
              {isCorrectionMode && isFieldEditable("activities", "sports") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "sports") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.sports?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}

              {activitiesData.sportFiles?.length > 0 && (
                <div className="mb-2 space-y-1">
                  {activitiesData.sportFiles.map((doc, idx) => (
                    <div key={idx} className="text-sm text-green-600 flex items-center gap-2">
                      <Check className="w-3 h-3" /> {doc.name || "Uploaded File"}
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                {uploading ? <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" /> : <Upload className="w-5 h-5 text-gray-500" />}
                <span className="text-sm text-gray-600">{uploading ? "Uploading..." : "Upload Certificates/Photos"}</span>
                <input type="file" multiple className="hidden"
                  onChange={handleFilesUpload("sportFiles")}
                  disabled={uploading || !isFieldEditable("activities", "sportFiles")}
                />
              </label>
              {isCorrectionMode && isFieldEditable("activities", "sportFiles") && (
                <div className="mt-1.5 flex items-start gap-1.5">
                  {isFieldModified("activities", "sportFiles") ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5" />
                      <p className="text-xs text-emerald-700 font-medium">Correction updated.</p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                      <p className="text-xs text-red-600 font-medium">
                        <span className="font-bold">Admin Remark:</span> {formData.verification_status?.activities?.sportFiles?.remark || "Correction Required"}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-4 pt-8 border-t border-slate-100 sm:flex-row">
            <Link
              to="/education"
              className="px-6 py-3 border-2 border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 hover:border-slate-300 transition-all text-center flex items-center justify-center hover:-translate-y-0.5"
            >
              Previous
            </Link>

            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSubmitting || savingDraft}
              className="px-6 py-3 border-2 border-slate-200 rounded-xl text-slate-700 font-bold hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-2 hover:-translate-y-0.5"
            >
              <Save className="w-5 h-5 text-slate-500" />
              {savingDraft ? "Saving..." : "Save as Draft"}
            </button>

            <button
              type="submit"
              disabled={isSubmitting || uploading}
              className="flex-1 px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg text-center flex items-center justify-center gap-2 hover:-translate-y-0.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-indigo-200/50 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              Review & Submit →
            </button>
          </div>
          {hasSubmitted && !applicationId && (
            <p className="text-sm text-emerald-700 mt-3 font-semibold text-center">
              You have already submitted an application for this account.
            </p>
          )}

          {submitError && (
            <p className="text-sm text-red-600 mt-3 font-semibold text-center">
              {submitError}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default Activities;
