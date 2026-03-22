import React, { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext";

const FormContext = createContext(null);

const initialFormData = {
  studentDetails: {
    fullName: "",
    gender: "",
    dob: "",
    bloodGroup: "",
    mobile: "",
    email: "",
    address: "",
    parentName: "",
    parentContact: "",
    photoUrl: "",
    birthCertificateUrl: "",
    aadhaarUrl: "",
  },
  admission: {
    academicYear: "",
    course: "",
    otherCourse: "",
    branch: "",
    admissionType: "",
    otherAdmissionType: "",
    entranceExam: "",
    entranceRank: "",
    admissionDate: "",
    usn: "",
    feeStructure: "",
    scholarship: "No",
  },
  education: {
    school10: "",
    board10: "",
    year10: "",
    percentage10: "",
    college12: "",
    stream12: "",
    year12: "",
    percentage12: "",
  },
  activities: {
    certifications: "",
    workshops: "",
    internships: "",
    projects: "",
    sports: "",
    certificationFiles: [],
    workshopFiles: [],
    internshipFiles: [],
    projectFiles: [],
    sportFiles: [],
    documentUrls: [],
  },
  // Faculty specific fields
  facultyDetails: {
    fullName: "",
    gender: "",
    dob: "",
    mobile: "",
    alternateMobile: "",
    email: "",
    address: "",
    aadhaar: "",
    pan: "",
    photoUrl: "",
    resumeUrl: "",
  },
  facultyAcademic: [],
  facultyExperience: [],
  facultyPublications: [],
  facultyResearch: [],
  facultyReferees: [],
};

export const FormProvider = ({ children }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [applicationId, setApplicationId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const { user } = useAuth();

  const [modifiedFields, setModifiedFields] = useState(new Set());

  const updateSection = (section, values) => {
    setFormData((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        ...values,
      },
    }));

    // Track modified fields
    setModifiedFields((prev) => {
      const newSet = new Set(prev);
      Object.keys(values).forEach((field) => newSet.add(`${section}.${field}`));
      return newSet;
    });
  };

  const isFieldModified = (section, field) => modifiedFields.has(`${section}.${field}`);

  const resetForm = () => {
    setFormData(initialFormData);
    setApplicationId(null);
    setModifiedFields(new Set()); // clear modified markers on reset
  };

  const loadApplication = (data) => {
    if (!data) return;
    setApplicationId(data.id);
    // Merge with initial data to ensure all fields exist
    setFormData((prev) => ({
      ...prev,
      ...data,
      // Ensure nested objects are merged correctly if API returns partials
      studentDetails: { ...prev.studentDetails, ...(data.studentDetails || {}) },
      admission: { ...prev.admission, ...(data.admission || {}) },
      education: { ...prev.education, ...(data.education || {}) },
      activities: { ...prev.activities, ...(data.activities || {}) },
      // Faculty merges
      facultyDetails: { ...prev.facultyDetails, ...(data.facultyDetails || {}) },
      facultyAcademic: data.academics || data.facultyAcademic || prev.facultyAcademic,
      facultyExperience: data.employment || data.facultyExperience || prev.facultyExperience,
      facultyPublications: data.publications || data.facultyPublications || prev.facultyPublications,
      facultyResearch: data.research || data.facultyResearch || prev.facultyResearch,
      facultyReferees: data.referees || data.facultyReferees || prev.facultyReferees,
      status: data.status || prev.status,
    }));
    // IMPORTANT: Reset modified fields so previously-corrected fields
    // don't falsely show "Correction updated" on fresh page load.
    setModifiedFields(new Set());
  };

  // Statuses that only admins can set — students must NOT send these in the payload
  const ADMIN_ONLY_STATUSES = ['approved', 'rejected', 'under_review', 'declined', 'need_correction'];

  const submitApplication = async (options = {}) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      if (!user || !user.token) {
        throw new Error("You must be logged in to submit an application.");
      }

      const apiBase = `http://${window.location.hostname}:8000`;
      const headers = {
        "Content-Type": "application/json",
        "Authorization": `Token ${user.token}`,
      };

      const isFaculty = user.role === 'faculty';
      const endpoint = isFaculty ? '/api/faculty-profiles/' : '/api/applications/';

      // Determine the real application ID — use state or auto-discover from server
      let resolvedId = applicationId;

      if (!resolvedId) {
        const checkRes = await fetch(`${apiBase}${endpoint}`, { headers });
        if (!checkRes.ok) throw new Error("Failed to validate existing application");
        const existingApps = await checkRes.json();
        if (Array.isArray(existingApps) && existingApps.length > 0) {
          resolvedId = existingApps[0].id;
          setApplicationId(resolvedId);
        }
      }

      const statusToSet = options.status || 'draft';
      // If the requested status is admin-only, omit it from the payload entirely.
      // The backend will keep the existing status in the database unchanged.
      const isAdminOnlyStatus = ADMIN_ONLY_STATUSES.includes(statusToSet);

      let payload;
      if (isFaculty) {
        payload = {
          full_name: formData.facultyDetails.fullName || "",
          mobile: formData.facultyDetails.mobile || "",
          form_data: formData.facultyDetails,
          academics: formData.facultyAcademic,
          employment: formData.facultyExperience,
          publications: formData.facultyPublications,
          research: formData.facultyResearch,
          referees: formData.facultyReferees,
        };
      } else {
        payload = {
          ...formData,
          studentDetails: {
            ...formData.studentDetails,
            email: user.email,
          },
          applicantEmail: user.email,
        };
      }

      // Only include status if it's one the user is allowed to set
      if (!isAdminOnlyStatus) {
        payload.status = statusToSet;
      }

      let response;
      if (resolvedId) {
        response = await fetch(`${apiBase}${endpoint}${resolvedId}/`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload),
        });
      } else {
        response = await fetch(`${apiBase}${endpoint}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        let errorMsg = errData.detail || 'Failed to submit application';
        if (!errData.detail && Object.keys(errData).length > 0) {
          errorMsg = Object.entries(errData)
            .map(([key, val]) => `${key}: ${val}`)
            .join(', ');
        }
        throw new Error(errorMsg);
      }

      const saved = await response.json();
      setApplicationId(saved.id);
      return saved;
    } catch (error) {
      console.error('Submit Error:', error);
      setSubmitError(error.message || 'Something went wrong');
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  // saveDraft: save the student's field edits WITHOUT changing the application status.
  // When status is admin-controlled (rejected / approved / etc.), the status
  // is intentionally omitted from the payload so the backend keeps it unchanged.
  const saveDraft = async () => {
    const existingStatus = formData.status || 'draft';
    // Pass the existing status — if it's admin-only, submitApplication will strip it
    return await submitApplication({ status: existingStatus });
  };

  const fetchApplicationData = async () => {
    if (!user || !user.token) return;

    try {
      const apiBase = `http://${window.location.hostname}:8000`;
      const isFaculty = user.role === 'faculty';
      const endpoint = isFaculty ? '/api/faculty-profiles/' : '/api/applications/';

      const response = await fetch(`${apiBase}${endpoint}`, {
        headers: {
          'Authorization': `Token ${user.token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // data might be a list or a single object depending on backend
        // Assuming list based on check logic in submitApplication
        if (Array.isArray(data) && data.length > 0) {
          loadApplication(data[0]);
        } else if (data && !Array.isArray(data) && data.id) {
          // If backend returns single object
          loadApplication(data);
        }
      }
    } catch (error) {
      console.error("Failed to fetch application data", error);
    }
  };

  const ver = formData.verification_status || {};
  let isCorrectionMode = false;
  // Only allow correction mode if status is still 'rejected' — not if corrections were already submitted
  if (formData.status !== 'correction_submitted') {
    Object.values(ver).forEach((sec) => {
      Object.values(sec).forEach((f) => {
        if (f.status === "rejected") isCorrectionMode = true;
      });
    });
  }

  const isFieldEditable = (section, field) => {
    // If no verification status, everything is editable
    if (!isCorrectionMode) return true;

    // If we are here, we are in "Correction Mode"
    const fieldStatus = ver[section]?.[field]?.status;
    return fieldStatus === "rejected";
  };

  const value = {
    formData,
    updateSection,
    resetForm,
    submitApplication,
    saveDraft,
    isSubmitting,
    submitError,
    applicationId,
    loadApplication,
    fetchApplicationData,
    isCorrectionMode,
    isFieldModified,
    isFieldEditable,
    submitCorrections: async () => {
      // Helper to submit specifically for corrections
      const saved = await submitApplication({ status: 'correction_submitted' });
      // Immediately update local status so UI shows "Correction Submitted" without needing a refresh
      if (saved) {
        setFormData((prev) => ({ ...prev, status: 'correction_submitted' }));
      }
      return saved;
    }
  };

  return <FormContext.Provider value={value}>{children}</FormContext.Provider>;
};

export const useFormContext = () => {
  const context = useContext(FormContext);
  if (!context) {
    throw new Error("useFormContext must be used within a FormProvider");
  }
  return context;
};
