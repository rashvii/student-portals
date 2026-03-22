import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaSave,
  FaClock,
  FaUserShield,
  FaArrowLeft,
  FaBuilding,
  FaGraduationCap,
  FaFileAlt,
  FaBook,
  FaFlask,
  FaUsers,
  FaSearch
} from "react-icons/fa";
import NeedsCorrectionModal from "./NeedsCorrectionModal";
import RequestCorrection from "./RequestCorrection";
import { useAuth } from "../../context/AuthContext";

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API = `${API_BASE}/api`;

// Helper: Get token from localStorage
const getToken = () => {
  try { return JSON.parse(localStorage.getItem('user'))?.token || ''; }
  catch { return ''; }
};
const authHeader = () => ({ 'Authorization': `Token ${getToken()}`, 'Content-Type': 'application/json' });

// --- Helper Component: Review Row ---
const ReviewRow = ({ label, value, fieldKey, sectionName, data, updateVerification, onBlurPersist, type = "text", onOpenDoc, isUpdated = false, url = null }) => {
  const rowData = data || { status: "pending", remarks: "" };
  const docUrl = url || (type === "link" || type === "image" ? value : null);

  const handleStatusChange = (e) => {
    const newStatus = e.target.value;
    updateVerification(fieldKey, "status", newStatus, sectionName);
    // ✅ UX FIX: Clear remarks when marking as "Matched"
    if (newStatus === "match") {
      updateVerification(fieldKey, "remarks", "", sectionName);
    }
  };

  const handleRemarksChange = (e) => {
    updateVerification(fieldKey, "remarks", e.target.value, sectionName);
  };

  const getStatusColor = () => {
    if (rowData.status === "match") return "border-success-subtle bg-success-subtle";
    if (rowData.status === "mismatch") return "border-danger-subtle bg-danger-subtle";
    if (rowData.status === "correction") return "border-warning-subtle bg-warning-subtle bg-opacity-25";
    if (isUpdated) return "border-info-subtle bg-info-subtle bg-opacity-10";
    return "border-0 bg-white shadow-sm";
  };

  const getBorderColor = () => {
    if (rowData.status === "match") return '#198754';
    if (rowData.status === "mismatch") return '#dc3545';
    if (rowData.status === "correction") return '#ffc107';
    if (isUpdated) return '#0dcaf0';
    return 'transparent';
  };

  return (
    <div className={`row mb-3 p-3 rounded-3 transition-all ${getStatusColor()}`}
      style={{
        borderLeft: '4px solid',
        borderColor: getBorderColor(),
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}>


      {/* Label & Value */}
      <div className="col-md-5">
        <div className="d-flex align-items-center gap-2 mb-1">
          <label className="text-secondary small fw-bold text-uppercase ls-1 mb-0">{label}</label>
        </div>
        <div className="mt-1 text-dark">
          {type === "image" ? (
            value ? (
              <div className="position-relative d-inline-block group">
                <img src={value} alt={label} className="img-thumbnail rounded-3 shadow-sm" style={{ maxWidth: "120px", maxHeight: "120px" }} />
                <button
                  onClick={() => onOpenDoc(value)}
                  className="stretched-link btn btn-link p-0 border-0"
                  style={{ opacity: 0 }}
                >
                  View Photo
                </button>
              </div>
            ) : <span className="badge bg-danger-subtle text-danger">Not Uploaded</span>
          ) : type === "link" ? (
            docUrl ? (
              <button
                onClick={() => onOpenDoc(docUrl)}
                className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2"
              >
                <FaFileAlt /> View Document
              </button>
            ) : <span className="badge bg-danger-subtle text-danger">Not Uploaded</span>
          ) : (
            <span className="fw-medium">{value || <span className="text-muted fst-italic">N/A</span>}</span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="col-md-7 border-start">
        <div className="d-flex flex-column gap-2 h-100 justify-content-center">

          <div className="d-flex gap-2 align-items-center">
            <div className="flex-grow-1">
              <select
                className={`form-select form-select-sm fw-bold border-0 ${rowData.status === 'match' ? 'text-success bg-white' : rowData.status === 'mismatch' ? 'text-danger bg-white' : rowData.status === 'correction' ? 'text-warning-emphasis bg-white' : rowData.status === 'pending_review' ? 'text-warning bg-white' : 'text-muted bg-light'}`}
                value={rowData.status}
                onChange={handleStatusChange}
              >
                <option value="pending">⏳ Pending Review</option>
                <option value="correction">⚠️ Correction Needed</option>
                <option value="match">✅ Approve</option>
                <option value="mismatch">❌ Reject</option>
              </select>
            </div>

          </div>

          {/* Remarks Field */}
          {(rowData.status === "mismatch" || rowData.status === "correction" || (rowData.remarks && rowData.remarks.trim() !== "")) && (
            <div className="mt-1 animate-fade-in">
              <input
                type="text"
                className={`form-control form-control-sm ${(rowData.status === 'mismatch' || rowData.status === 'correction') && !rowData.remarks ? 'is-invalid' : ''}`}
                placeholder={rowData.status === 'mismatch' ? "❌ Reason for Reject (Required)..." : rowData.status === 'correction' ? "⚠️ Feedback for Correction (Required)..." : "Add an optional remark..."}
                value={rowData.remarks}
                onChange={handleRemarksChange}
                onBlur={() => onBlurPersist && onBlurPersist()}
              />
              {(rowData.status === "mismatch" || rowData.status === "correction") && !rowData.remarks && (
                <div className="invalid-feedback">Remark is required for {rowData.status === "mismatch" ? "Reject" : "Correction"}.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import ConfirmationModal from "./ConfirmationModal";

// --- Helper Component: Section Header Controls ---
const SectionControls = ({ sectionId, status, onAction, disabled }) => {
  const handleAction = (action) => {
    // 🔄 TOGGLE LOGIC: If clicking the already active status, reset to pending
    if (status === action) {
      onAction('pending', "");
      return;
    }

    // 🔀 MUTUAL EXCLUSION: Just switch the status for Approve/Reject
    onAction(action, "");
  };

  const isCorrectionActive = status === 'correction';

  return (
    <div className="d-flex align-items-center gap-3 ms-auto position-relative">
      <div className="section-control-panel flex-shrink-0">
        <button
          className={`btn btn-sm rounded-pill px-3 transition-all ${status === 'approved' ? 'btn-success shadow-sm' : 'btn-light border text-secondary opacity-75'}`}
          onClick={() => handleAction('approved')}
          disabled={disabled || isCorrectionActive}
          title="Approve Section"
        >
          <FaCheckCircle className="me-1" /> Approve
        </button>
        <button
          className={`btn btn-sm rounded-pill px-3 transition-all ${status === 'rejected' ? 'btn-danger shadow-sm' : 'btn-light border text-secondary opacity-75'}`}
          onClick={() => handleAction('rejected')}
          disabled={disabled || isCorrectionActive}
          title="Reject Section"
        >
          <FaTimesCircle className="me-1" /> Reject
        </button>
      </div>

      {/* 📍 CORRECTION DROPDOWN REMOVED */}
      <div className={`section-status-badge status-${status || 'pending'} transition-all`} style={{ minWidth: '130px', textAlign: 'center' }}>
        {status === 'correction' ? 'Correction Required' :
          status === 'approved' ? 'Approved' :
            (status?.replace('_', ' ') || 'Pending')}
      </div>
    </div>
  );
};

// --- Helper Component: Section Container ---
const ReviewSection = ({ id, title, icon, colorClass, children, getSectionStatus, isFinalStatus, handleSectionAction }) => {
  const status = getSectionStatus(id);
  const isLocked = status === 'approved' || status === 'rejected';

  return (
    <div className={`card border-0 shadow-sm mb-4 overflow-hidden rounded-4 transition-all ${isLocked ? 'section-locked' : ''}`}>
      <div className="card-header bg-white p-3 border-bottom border-light d-flex align-items-center gap-2">
        <div className={`${colorClass} p-2 rounded-circle`}>{icon}</div>
        <h6 className="fw-bold mb-0 text-dark">{title}</h6>
        <SectionControls
          sectionId={id}
          status={status}
          onAction={(action, comment) => handleSectionAction(id, action, comment)}
          disabled={isFinalStatus}
        />
      </div>
      <div className="card-body bg-white p-0">
        {children}
      </div>
    </div>
  );
};

const AdminApplicationView = ({ id, onClose }) => {
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);

  const [internalNote, setInternalNote] = useState("");
  const [applicantRemark, setApplicantRemark] = useState("");
  const [verification, setVerification] = useState({});
  // const [showRequestCorrection, setShowRequestCorrection] = useState(false); // Removed

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    type: 'primary',
    title: '',
    message: '',
    action: null,
    showInput: false,
    inputValue: ''
  });

  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [auditLog, setAuditLog] = useState([]);

  const SECTION_IDS = ['personal', 'academics', 'employment', 'publications', 'research', 'referees', 'statements', 'documents'];

  const SECTION_INFO = {
    personal: { title: "Personal Information" },
    academics: { title: "Academic Records" },
    employment: { title: "Experience Verification" },
    publications: { title: "Publications" },
    research: { title: "Research Projects" },
    referees: { title: "Referees" },
    statements: { title: "Statements & Interests" },
    documents: { title: "Document Verification" }
  };

  // --- DIRTY TRACKING (Precision Guard) ---
  const isDirty = (verification && app?.verification && JSON.stringify(verification) !== JSON.stringify(app.verification)) ||
    (internalNote !== (app?.admin_note || "")) ||
    (applicantRemark !== (app?.applicant_remark || ""));

  const hasCorrectionRequired = Object.values(verification || {}).some(v => v?.status === 'correction');
  const hasErrors = Object.values(verification || {}).some(v => v?.status === 'mismatch' || v?.status === 'error' || v?.status === 'rejected');
  const hasMatches = Object.values(verification || {}).some(v => v?.status === 'match' || v?.status === 'verified' || v?.status === 'approved');
  const hasMismatches = hasCorrectionRequired || hasErrors;

  const allSectionsReviewed = SECTION_IDS.every(sectionId => {
    const status = verification[`_section_status_${sectionId}`]?.status;
    return status === 'approved' || status === 'rejected' || status === 'correction';
  });

  const allSectionsApproved = SECTION_IDS.every(sectionId => {
    return verification[`_section_status_${sectionId}`]?.status === 'approved';
  });

  const totalFields = Object.values(verification || {}).length;
  const allVerified = totalFields > 0 &&
    Object.values(verification || {}).every(v => v?.status === 'match' || v?.status === 'verified');

  const isInitialState = totalFields > 0 &&
    Object.values(verification || {}).every(v => v?.status === 'pending' || v?.status === 'pending_review');

  const fetchAuditLog = () => {
    // Audit log endpoint is not available for faculty profiles — skip silently
    setAuditLog([]);
  };

  const fetchApp = (silent = false) => {
    if (!silent) setLoading(true);
    axios
      .get(`${API}/faculty-profiles/${id}/`, { headers: authHeader() })
      .then((res) => {
        const newData = res.data;

        // 1. Data Freshness Check: Skip if absolutely nothing changed on server
        const nothingChangedOnServer = silent && app &&
          newData?.updated_at === app.updated_at &&
          newData?.status === app.status;

        if (nothingChangedOnServer) {
          setLastUpdated(new Date());
          return;
        }

        // 2. Safety: Only overwrite local state if NOT dirty and NOT in sub-view
        // This prevents "snapping shut" dropdowns or losing typed notes.
        const canSync = !isDirty;
        const statusChanged = app && newData?.status !== app.status;

        // Map API fields: backend uses form_data, verification_status, admin_note
        const mappedApp = {
          ...newData,
          formData: newData.form_data || {},
          verification: newData.verification_status || {},
        };

        if (Object.keys(verification).length === 0 || statusChanged || canSync) {
          setVerification(newData?.verification_status || {});
          setApp(mappedApp);
          setInternalNote(newData?.admin_note || "");
          setApplicantRemark(newData?.applicant_remark || "");
        } else {
          // If we are dirty, we only update the 'app' ref data but keep local state
          setApp(mappedApp);
        }

      })
      .catch((err) => {
        console.error(err);
        if (!silent) alert("Failed to load application");
      })
      .finally(() => {
        setLoading(false);
        setLastUpdated(new Date());
      });
  };

  // Initial Load
  useEffect(() => {
    fetchApp();
    fetchAuditLog();
  }, [id]);

  // Conditional Polling: Pause when dirty or in sub-view
  useEffect(() => {
    if (loading || isDirty) return; // Removed || showRequestCorrection

    const intervalId = setInterval(() => {
      fetchApp(true);
    }, 60000); // Poll every 1 minute when idle

    return () => clearInterval(intervalId);
  }, [id, loading, isDirty]); // Removed showRequestCorrection

  const updateVerification = (key, field, value, sectionName = null) => {
    const newVerification = {
      ...verification,
      [key]: {
        ...verification[key] || { status: "pending", remarks: "" },
        [field]: value,
        sectionName: sectionName || verification[key]?.sectionName,
        timestamp: new Date().toISOString(),
        adminName: "Admin"
      }
    };

    setVerification(newVerification);

    // 🚀 AUTO-PERSIST on status changes
    if (field === "status") {
      persistVerification(newVerification);
    }
  };

  const persistVerification = async (v = verification) => {
    try {
      const res = await axios.patch(`${API}/faculty-profiles/${app.id}/`, {
        verification_status: v,
        admin_note: internalNote,
        applicant_remark: applicantRemark,
        status: app.status
      }, { headers: authHeader() });

      setApp(prev => ({ ...prev, ...res.data, formData: res.data.form_data || {}, verification: res.data.verification_status || {} }));
    } catch (err) {
      console.error("Auto-save failed:", err);
    }
  };

  const handleSectionAction = async (sectionId, action, comment) => {
    const sectionKeys = getSectionKeys(sectionId);
    const timestamp = new Date().toISOString();
    const newVerification = { ...verification };

    // Update section status
    newVerification[`_section_status_${sectionId}`] = {
      status: action,
      remarks: comment || "",
      timestamp
    };

    // 🌊 Cascading updates to fields within the section
    const sectionTag = SECTION_INFO[sectionId]?.title || sectionId;

    if (action === 'approved') {
      sectionKeys.forEach(key => {
        newVerification[key] = {
          ...(newVerification[key] || {}),
          status: 'match',
          remarks: "",
          sectionName: sectionTag,
          timestamp,
          adminName: "Admin"
        };
      });
    } else if (action === 'rejected') {
      sectionKeys.forEach(key => {
        newVerification[key] = {
          ...(newVerification[key] || {}),
          status: 'mismatch',
          remarks: comment || "Section rejected by admin",
          sectionName: sectionTag,
          timestamp,
          adminName: "Admin"
        };
      });
    } else if (action === 'pending') {
      // 🔄 TOGGLE OFF: Reset all fields in the section to pending
      sectionKeys.forEach(key => {
        newVerification[key] = {
          ...(newVerification[key] || {}),
          status: 'pending',
          remarks: "",
          sectionName: sectionTag,
          timestamp,
          adminName: "Admin"
        };
      });
    }

    setVerification(newVerification);

    // 🚀 AUTO-PERSIST: Save changes to the database immediately
    try {
      const res = await axios.patch(`${API}/faculty-profiles/${app.id}/`, {
        verification_status: newVerification,
        admin_note: internalNote,
        applicant_remark: applicantRemark,
        status: app.status // Keep current application status
      }, { headers: authHeader() });

      // Refresh data to ensure UI is in sync with DB and clear isDirty flag
      setApp(prev => ({ ...prev, ...res.data, formData: res.data.form_data || {}, verification: res.data.verification_status || {} }));
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Auto-save failed:", err);
      // We don't alert here to avoid interrupting the flow,
      // but the user can always use manual "Save Review Progress" if unsure.
    }
  };

  const getSectionKeys = (sectionId) => {
    const f = app?.formData || {};
    switch (sectionId) {
      case 'personal':
        return ["fullName", "guardianName", "email", "mobile", "dob", "gender", "category", "isDisabled", "nationality", "maritalStatus", "address", "idNumber", "profilePhoto"];
      case 'academics':
        return [...(app.academics || []).map((_, i) => `academic_${i}`), "specialization", "phdTitle", "phdUniv", "phdVivaDate", "phdStatus"];
      case 'employment':
        return (app.employment || []).map((_, i) => `employment_${i}`);
      case 'publications':
        return (app.publications || []).map((_, i) => `publication_${i}`);
      case 'research':
        return (app.research || []).map((_, i) => `research_${i}`);
      case 'referees':
        return (app.referees || []).map((_, i) => `referee_${i}`);
      case 'statements':
        return ["researchInterests", "teachingStatement", "researchStatement", "suitabilityStatement"];
      case 'documents':
        return ["cv", "tenthMarksheet", "twelfthMarksheet", "ugDegree", "pgDegree", "phdDegree", "expCerts", "idProof"];
      default:
        return [];
    }
  };

  const getSectionStatus = (sectionId) => {
    return verification[`_section_status_${sectionId}`]?.status || 'pending';
  };

  const handleToggleAll = (targetStatus) => {
    // Legacy support for "Toggle All" if needed, but we now prefer section controls.
    alert("Please use section-level controls for better precision.");
  };
  // If a granular correction was requested (e.g., academics_0_degree),
  // reflect it on the row-level verification display (e.g., academic_0).
  const getRowVerification = (key) => {
    const direct = verification?.[key];

    // Only infer from children if direct status is NOT already set to something specific by the admin
    if (direct && direct.status !== 'pending' && direct.status !== 'pending_review') {
      return direct;
    }

    // Identify category and index from key (e.g., "academic_0")
    let category = '';
    let index = '';

    if (key.startsWith('academic_')) { category = 'academics'; index = key.split('_')[1]; }
    else if (key.startsWith('employment_')) { category = 'employment'; index = key.split('_')[1]; }
    else if (key.startsWith('publication_')) { category = 'publications'; index = key.split('_')[1]; }
    else if (key.startsWith('research_')) { category = 'research'; index = key.split('_')[1]; }
    else if (key.startsWith('referee_')) { category = 'referees'; index = key.split('_')[1]; }

    if (category && index !== '' && verification) {
      const prefix = `${category}_${index}_`;
      const childrenKeys = Object.keys(verification).filter(k => k.startsWith(prefix));

      if (childrenKeys.length > 0) {
        const hasMismatch = childrenKeys.some(k => verification[k]?.status === 'mismatch');
        if (hasMismatch) return { status: 'mismatch', remarks: "(Granular correction requested)" };
        const allMatch = childrenKeys.every(k => verification[k]?.status === 'match');
        if (allMatch) return { status: 'match' };
      }
    }

    return direct || { status: 'pending', remarks: '' };
  };

  const handleViewDocument = (url) => {
    if (!url) return;
    window.open(url, "_blank");
  };

  const validateReview = (targetStatus) => {
    // Check if any field marked for correction or mismatch has no remarks
    const f = app.formData || {};
    const keys = [
      "fullName", "guardianName", "email", "mobile", "dob", "gender", "category", "isDisabled", "nationality", "maritalStatus", "address", "idNumber",
      ...(f.profilePhoto ? ["profilePhoto"] : []),
      ...(app.academics || []).map((_, i) => `academic_${i}`),
      "specialization", "phdTitle", "phdUniv", "phdVivaDate", "phdStatus",
      "researchInterests", "teachingStatement", "researchStatement", "suitabilityStatement",
      ...(app.employment || []).map((_, i) => `employment_${i}`),
      ...(app.publications || []).map((_, i) => `publication_${i}`),
      ...(app.research || []).map((_, i) => `research_${i}`),
      ...(app.referees || []).map((_, i) => `referee_${i}`),
      ...(f.cv ? ["cv"] : []),
      ...(f.tenthMarksheet ? ["tenthMarksheet"] : []),
      ...(f.twelfthMarksheet ? ["twelfthMarksheet"] : []),
      ...(f.ugDegree ? ["ugDegree"] : []),
      ...(f.pgDegree ? ["pgDegree"] : []),
      ...(f.phdDegree ? ["phdDegree"] : []),
      ...(f.expCerts ? ["expCerts"] : []),
      ...(f.idProof ? ["idProof"] : [])
    ];

    for (const key of keys) {
      const val = getRowVerification(key);
      if (val.status === "correction" && !val.remarks?.trim()) {
        alert(`Remark is required for Correction Required in field: ${key}`);
        return false;
      }
    }

    if (targetStatus === 'approved') {
      if (hasCorrectionRequired || hasErrors) {
        alert("This action is restricted while there are unresolved mismatches or correction requests.");
        return false;
      }
    }
    return true;
  };

  // --- CONFIRMATION HANDLERS ---

  const handleApproveClick = () => {
    if (!validateReview("approved")) return;
    setConfirmModal({
      isOpen: true,
      type: 'success',
      title: 'Approve Application',
      message: 'Are you sure you want to approve this application? This will trigger an official email to the applicant.',
      confirmText: 'Yes, Approve',
      action: () => executeAction('approved')
    });
  };

  const handleRejectClick = () => {
    if (!validateReview("rejected")) return;
    setConfirmModal({
      isOpen: true,
      type: 'danger',
      title: 'Reject Application',
      message: 'Are you sure you want to reject this application? This action cannot be undone.',
      confirmText: 'Confirm Reject',
      showInput: true,
      inputPlaceholder: 'Enter reason for rejection (Required)...',
      inputValue: '',
      action: (reason) => executeAction('rejected', reason)
    });
  };

  const executeAction = async (status, rejectReason = null) => {
    try {
      await axios.patch(`${API}/faculty-profiles/${app.id}/`, {
        verification_status: verification,
        admin_note: internalNote,
        applicant_remark: applicantRemark,
        status: status || app.status,
      }, { headers: authHeader() });

      setConfirmModal({ isOpen: false });

      let successMsg = "Review progress saved successfully!";
      if (status === 'approved') successMsg = "✅ Application Approved Successfully! An email has been sent to the applicant.";
      else if (status === 'rejected') successMsg = "❌ Application Rejected.";
      else if (status === 'need_correction') successMsg = "⚠️ Correction Request Sent! The applicant will be notified.";

      alert(successMsg);

      // Refresh to ensure we have the latest state from DB
      fetchApp(true);

      // Close view only on terminal actions (Approved / Rejected)
      if (status === 'approved' || status === 'rejected') {
        onClose();
      }
    } catch (err) {
      alert(err.response?.data?.error || err.response?.data?.detail || "Failed to save review");
    }
  };

  const handleSaveProgress = () => executeAction(null);

  const handleSendCorrection = () => {
    setConfirmModal({
      isOpen: true,
      type: 'warning',
      title: 'Send Correction Request',
      message: 'This will notify the applicant that their application needs corrections. They will be able to edit the flagged fields and resubmit.',
      confirmText: 'Yes, Send Request',
      action: () => executeAction('need_correction')
    });
  };

  // --- RENDER ---

  if (loading) return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 text-primary">
      <div className="spinner-border" role="status"></div>
      <span className="ms-2 fw-medium">Loading Application Data...</span>
    </div>
  );

  if (!app) return <div className="p-5 text-center text-danger fw-bold">Application not found</div>;

  const f = app.formData || {};
  const isFinalStatus = ["approved", "rejected"].includes(app.status);

  // Helper to render a section
  // MOVED OUTSIDE FOR STABILITY

  return (
    <div className="container-fluid min-vh-100 bg-light">

      {/* 🔹 STICKY HEADER */}
      <div className="sticky-top bg-white border-bottom shadow-sm px-4 py-3 z-3">
        <div className="d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-3">
            <button className="btn btn-light rounded-circle shadow-sm p-2" onClick={onClose}>
              <FaArrowLeft className="text-secondary" />
            </button>
            <div>
              <h5 className="fw-bold mb-0 text-dark">
                {f.fullName || "Applicant"}
                <span className="ms-2 badge bg-primary-subtle text-primary rounded-pill fw-normal fs-6">
                  {app.application_no || `#${app.id}`}
                </span>
              </h5>
              <small className="text-muted text-uppercase ls-1" style={{ fontSize: "0.75rem" }}>Faculty Recruitment 2026</small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-3">
            <div className="text-end d-none d-md-block">
              <div className="text-muted small mb-1">Refreshed: <strong>{lastUpdated.toLocaleTimeString()}</strong></div>
              <div className="fw-bold text-dark">{app.email}</div>
              <div className="text-muted small">{app.mobile}</div>
            </div>
            <div className={`badge px-3 py-2 rounded-pill fs-6 status-${app.status}`}>
              {app.status?.replace("_", " ").toUpperCase()}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-0">

        {/* 🔹 MAIN CONTENT (SCROLLABLE) */}
        <div className="col-lg-9 p-4">
          <div className="mx-auto" style={{ maxWidth: "1000px" }}>


            {/* SECTION 1: PERSONAL */}
            <ReviewSection id="personal" title="Personal Information" icon={<FaUserShield />} colorClass="bg-primary-subtle text-primary" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              <ReviewRow label="Full Name" value={f.fullName} fieldKey="fullName" sectionName="Personal Information" data={verification?.['fullName']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Guardian Name" value={f.guardianName} fieldKey="guardianName" sectionName="Personal Information" data={verification?.['guardianName']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Email Address" value={f.email} fieldKey="email" sectionName="Personal Information" data={verification?.['email']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Mobile Number" value={`${f.mobileCode || ""} ${f.mobile}`} fieldKey="mobile" sectionName="Personal Information" data={verification?.['mobile']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Date of Birth" value={f.dob} fieldKey="dob" sectionName="Personal Information" data={verification?.['dob']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Gender" value={f.gender} fieldKey="gender" sectionName="Personal Information" data={verification?.['gender']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Category" value={f.category} fieldKey="category" sectionName="Personal Information" data={verification?.['category']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Physically Challenged" value={f.isDisabled} fieldKey="isDisabled" sectionName="Personal Information" data={verification?.['isDisabled']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Nationality" value={f.nationality} fieldKey="nationality" sectionName="Personal Information" data={verification?.['nationality']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Marital Status" value={f.maritalStatus} fieldKey="maritalStatus" sectionName="Personal Information" data={verification?.['maritalStatus']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Address" value={`${f.currentAddress} / ${f.permanentAddress}`} fieldKey="address" sectionName="Personal Information" data={verification?.['address']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Aadhar/ID Number" value={f.idNumber} fieldKey="idNumber" sectionName="Personal Information" data={verification?.['idNumber']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Profile Photo" value={f.profilePhoto} fieldKey="profilePhoto" sectionName="Personal Information" data={verification?.['profilePhoto']} updateVerification={updateVerification} type="image" onOpenDoc={handleViewDocument} />
            </ReviewSection>

            {/* SECTION 2: ACADEMICS */}
            <ReviewSection id="academics" title="Education & Qualifications" icon={<FaGraduationCap />} colorClass="bg-info-subtle text-info-emphasis" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              <div className="p-3 bg-light-subtle border-bottom small fw-bold text-secondary text-uppercase ls-1">Academic Records</div>
              {app.academics?.length > 0 ? (
                app.academics.map((a, i) => (
                  <ReviewRow
                    key={i}
                    label={`${a.degree} (${a.yearOfPassing || a.year})`}
                    value={`${a.univ || a.university} • Score: ${a.grade || a.percentage}`}
                    fieldKey={`academic_${i}`}
                    sectionName="Academic Records"
                    data={getRowVerification(`academic_${i}`)}
                    updateVerification={updateVerification}
                    onBlurPersist={persistVerification}
                  />
                ))
              ) : (
                <div className="text-muted p-2">No academic records provided.</div>
              )}<div className="p-3 bg-light-subtle border-bottom border-top small fw-bold text-secondary text-uppercase ls-1">PhD Details & Specialization</div>
              <ReviewRow label="Field of Specialization" value={f.specialization} fieldKey="specialization" sectionName="PhD Details" data={verification?.['specialization']} updateVerification={updateVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Ph.D. Thesis Title" value={f.phdTitle} fieldKey="phdTitle" sectionName="PhD Details" data={verification?.['phdTitle']} updateVerification={updateVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Ph.D. University" value={f.phdUniv} fieldKey="phdUniv" sectionName="PhD Details" data={verification?.['phdUniv']} updateVerification={updateVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Ph.D. Viva Voce Date" value={f.phdVivaDate} fieldKey="phdVivaDate" sectionName="PhD Details" data={verification?.['phdVivaDate']} updateVerification={updateVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Ph.D. Status" value={f.phdStatus} fieldKey="phdStatus" sectionName="PhD Details" data={verification?.['phdStatus']} updateVerification={updateVerification} onOpenDoc={handleViewDocument} />
            </ReviewSection>

            {/* SECTION 3: EMPLOYMENT */}
            <ReviewSection id="employment" title="Experience Verification" icon={<FaBuilding />} colorClass="bg-success-subtle text-success" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              {app.employment?.length > 0 ? (
                app.employment.map((e, i) => (
                  <ReviewRow
                    key={i}
                    label={`${e.designation} at ${e.organization || e.org}`}
                    value={`Period: ${e.period || (e.doj + ' to ' + e.dor)}`}
                    fieldKey={`employment_${i}`}
                    sectionName="Experience"
                    data={getRowVerification(`employment_${i}`)}
                    updateVerification={updateVerification}
                    onBlurPersist={persistVerification}
                  />
                ))
              ) : (
                <div className="text-muted p-2">No employment history provided.</div>
              )}</ReviewSection>

            {/* SECTION 4: PUBLICATIONS */}
            <ReviewSection id="publications" title="Publications" icon={<FaBook />} colorClass="bg-warning-subtle text-warning-emphasis" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              {app.publications?.length > 0 ? (
                app.publications.map((p, i) => (
                  <ReviewRow
                    key={i}
                    label={p.title || p.paperTitle}
                    value={`${p.journal || p.journalName} (${p.year || p.pubYear})`}
                    fieldKey={`publication_${i}`}
                    sectionName="Publications"
                    data={getRowVerification(`publication_${i}`)}
                    updateVerification={updateVerification}
                    onBlurPersist={persistVerification}
                  />
                ))
              ) : (
                <div className="text-muted p-1 small">No publications listed.</div>
              )}</ReviewSection>

            {/* SECTION 5: RESEARCH */}
            <ReviewSection id="research" title="Research Projects" icon={<FaFlask />} colorClass="bg-danger-subtle text-danger" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              {app.research?.length > 0 ? (
                app.research.map((r, i) => (
                  <ReviewRow
                    key={i}
                    label={r.title || r.projectTitle}
                    value={`Role: ${r.role} • Agency: ${r.agency || r.fundingAgency}`}
                    fieldKey={`research_${i}`}
                    sectionName="Research Projects"
                    data={getRowVerification(`research_${i}`)}
                    updateVerification={updateVerification}
                    onBlurPersist={persistVerification}
                  />
                ))
              ) : (
                <div className="text-muted p-1 small">No research projects listed.</div>
              )}</ReviewSection>

            {/* SECTION 6: REFEREES */}
            <ReviewSection id="referees" title="Referees" icon={<FaUsers />} colorClass="bg-primary-subtle text-primary" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              {app.referees?.length > 0 ? (
                app.referees.map((r, i) => (
                  <ReviewRow
                    key={i}
                    label={r.name}
                    value={`${r.designation} at ${r.org} (${r.email})`}
                    fieldKey={`referee_${i}`}
                    sectionName="Referees"
                    data={getRowVerification(`referee_${i}`)}
                    updateVerification={updateVerification}
                    onBlurPersist={persistVerification}
                  />
                ))
              ) : (
                <div className="text-muted p-2 small">No referees provided.</div>
              )}</ReviewSection>

            {/* SECTION 8: STATEMENTS */}
            <ReviewSection id="statements" title="Statements & Interests" icon={<FaFileAlt />} colorClass="bg-info-subtle text-info-emphasis" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              <ReviewRow label="Research Interests" value={f.researchInterests} fieldKey="researchInterests" sectionName="Statements" data={verification?.['researchInterests']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} />
              <ReviewRow label="Teaching Statement" value={f.teachingStatement} fieldKey="teachingStatement" sectionName="Statements" data={verification?.['teachingStatement']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.teachingStatementDoc} />
              <ReviewRow label="Research Statement" value={f.researchStatement} fieldKey="researchStatement" sectionName="Statements" data={verification?.['researchStatement']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.researchStatementDoc} />
              <ReviewRow label="Statement of Suitability" value={f.suitabilityStatement} fieldKey="suitabilityStatement" sectionName="Statements" data={verification?.['suitabilityStatement']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.suitabilityStatementDoc} />
            </ReviewSection>

            {/* SECTION 7: DOCUMENTS */}
            <ReviewSection id="documents" title="Document Verification" icon={<FaFileAlt />} colorClass="bg-secondary-subtle text-secondary" getSectionStatus={getSectionStatus} isFinalStatus={isFinalStatus} handleSectionAction={handleSectionAction}>
              <ReviewRow label="10th Marksheet" value={f.tenthMarksheet ? "See Document" : "Not Provided"} fieldKey="tenthMarksheet" sectionName="Documents" data={verification?.['tenthMarksheet']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.tenthMarksheet} type="link" />
              <ReviewRow label="12th Marksheet" value={f.twelfthMarksheet ? "See Document" : "Not Provided"} fieldKey="twelfthMarksheet" sectionName="Documents" data={verification?.['twelfthMarksheet']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.twelfthMarksheet} type="link" />
              <ReviewRow label="UG Degree" value={f.ugDegree ? "See Document" : "Not Provided"} fieldKey="ugDegree" sectionName="Documents" data={verification?.['ugDegree']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.ugDegree} type="link" />
              <ReviewRow label="PG Degree" value={f.pgDegree ? "See Document" : "Not Provided"} fieldKey="pgDegree" sectionName="Documents" data={verification?.['pgDegree']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.pgDegree} type="link" />
              <ReviewRow label="PhD Degree" value={f.phdDegree ? "See Document" : "Not Provided"} fieldKey="phdDegree" sectionName="Documents" data={verification?.['phdDegree']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.phdDegree} type="link" />
              <ReviewRow label="Curriculum Vitae" value={f.cv ? "See Document" : "Not Provided"} fieldKey="cv" sectionName="Documents" data={verification?.['cv']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.cv} type="link" />
              <ReviewRow label="Experience Certificates" value={f.expCerts ? "See Document" : "Not Provided"} fieldKey="expCerts" sectionName="Documents" data={verification?.['expCerts']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.expCerts} type="link" />
              <ReviewRow label="Aadhar / Id Proof" value={f.idProof ? "See Document" : "Not Provided"} fieldKey="idProof" sectionName="Documents" data={verification?.['idProof']} updateVerification={updateVerification} onBlurPersist={persistVerification} onOpenDoc={handleViewDocument} url={f.idProof} type="link" />
            </ReviewSection>


          </div>
        </div>

        {/* 🔹 SIDEBAR ACTIONS */}
        <div className="col-lg-3 bg-white border-start min-vh-100 shadow-sm">
          <div className="sticky-top" style={{ top: "90px" }}>

            {/* 1. Primary Actions */}
            <div className="p-4">
              <hr className="border-secondary-subtle mb-4 mt-0" />
              {isFinalStatus ? (
                <div className="text-center p-3 rounded-3 bg-light border">
                  <FaUserShield className="mb-2 text-secondary fs-4" />
                  <h6 className="fw-bold text-dark">Application Closed</h6>
                  <p className="small text-muted mb-0">
                    This application was {app.status} on {new Date(app.updated_at).toLocaleDateString()}.
                  </p>
                </div>
              ) : (
                <div className="d-grid gap-2">

                  {/* ── CORRECTION MODE ACTIVE BANNER ── */}
                  {hasCorrectionRequired && (
                    <div className="rounded-3 p-3 mb-1 border border-warning"
                      style={{ background: '#fffbeb' }}>
                      <div className="d-flex align-items-start gap-2 mb-2">
                        <FaExclamationTriangle className="text-warning mt-1 flex-shrink-0" />
                        <div>
                          <div className="fw-bold text-dark" style={{ fontSize: '0.8rem' }}>
                            Correction Mode Active
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                            One or more fields are flagged for correction. You must either
                            <strong> send the correction request</strong> OR clear all correction
                            flags before you can Approve or Reject this application.
                          </div>
                        </div>
                      </div>
                      <button
                        className="btn btn-warning w-100 py-2 rounded-3 shadow fw-bold"
                        onClick={handleSendCorrection}
                        style={{ fontSize: '0.85rem' }}
                      >
                        <FaExclamationTriangle className="me-2" /> SEND CORRECTION REQUEST
                      </button>
                    </div>
                  )}

                  <button
                    className="btn btn-success py-3 rounded-3 shadow fw-bold"
                    onClick={handleApproveClick}
                    disabled={isFinalStatus || !allSectionsApproved || hasCorrectionRequired}
                    style={{
                      opacity: (hasCorrectionRequired || !allSectionsApproved) ? 0.45 : 1,
                      cursor: (hasCorrectionRequired || !allSectionsApproved) ? 'not-allowed' : 'pointer',
                      filter: hasCorrectionRequired ? 'grayscale(0.5)' : 'none',
                      transition: 'all 0.2s',
                    }}
                    title={
                      hasCorrectionRequired
                        ? '⛔ Cannot Approve — Correction mode is active. Send or clear corrections first.'
                        : !allSectionsApproved
                          ? '⚠️ All sections must be individually Approved first'
                          : 'Approve this application'
                    }
                  >
                    <FaCheckCircle className="me-2" /> APPROVE APPLICATION
                    {hasCorrectionRequired && <span className="ms-2 badge bg-warning text-dark" style={{ fontSize: '0.65rem' }}>BLOCKED</span>}
                  </button>

                  <button
                    className="btn btn-outline-danger py-2 rounded-3 fw-bold"
                    onClick={handleRejectClick}
                    disabled={isFinalStatus || !allSectionsReviewed || hasCorrectionRequired}
                    style={{
                      opacity: (hasCorrectionRequired || !allSectionsReviewed) ? 0.45 : 1,
                      cursor: (hasCorrectionRequired || !allSectionsReviewed) ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s',
                    }}
                    title={
                      hasCorrectionRequired
                        ? '⛔ Cannot Reject — Correction mode is active. Send or clear corrections first.'
                        : !allSectionsReviewed
                          ? '⚠️ Review all sections first'
                          : 'Reject this application'
                    }
                  >
                    <FaTimesCircle className="me-1" /> REJECT APPLICATION
                    {hasCorrectionRequired && <span className="ms-2 badge bg-warning text-dark" style={{ fontSize: '0.65rem' }}>BLOCKED</span>}
                  </button>

                  <div className="mt-2 text-center">
                    {allVerified && !hasCorrectionRequired ? (
                      <div className="p-2 rounded-3 bg-success-subtle text-success small border border-success-subtle animate-fade-in shadow-sm">
                        <FaCheckCircle className="me-1" />
                        <strong>Verification Complete:</strong> Proceed with <strong>Approval</strong>.
                      </div>
                    ) : null}
                  </div>

                  <button className="btn btn-light border py-2 rounded-3 fw-bold mt-3 text-secondary" onClick={handleSaveProgress}>
                    <FaSave className="me-2" /> Save Review Progress
                  </button>
                </div>
              )}
            </div>

            {/* 3. History */}
            <div className="p-4">
              <h6 className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
                <FaClock className="text-secondary" /> Update History
              </h6>
              {auditLog.length === 0 ? (
                <div className="text-center py-4 bg-light rounded-4 border border-dashed">
                  <p className="text-muted small fst-italic mb-0">No history available for this application.</p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3" style={{ maxHeight: '450px', overflowY: 'auto', paddingRight: '5px' }}>
                  {auditLog.map((log, i) => {
                    const isAdminAction = log.action_type === 'correction_requested';
                    const isFacultyAction = log.action_type === 'field_corrected' || log.action_type === 'resubmitted';

                    return (
                      <div key={i} className={`p-3 rounded-4 border shadow-sm animate-fade-in ${isAdminAction ? 'border-warning-subtle bg-warning-subtle bg-opacity-10' : 'border-success-subtle bg-success-subtle bg-opacity-10'}`}>
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <span className={`badge rounded-pill px-2 py-1 ${log.action_type === 'correction_requested' ? 'bg-warning text-dark' :
                            log.action_type === 'resubmitted' ? 'bg-info text-dark' :
                              log.action_type === 'field_corrected' ? 'bg-success' :
                                log.action_type === 'approved_after_correction' ? 'bg-success' :
                                  'bg-secondary'
                            }`}>
                            {isAdminAction ? 'Admin Requested Correction' : isFacultyAction ? 'Faculty Updated' : log.action_type?.replace(/_/g, ' ')}
                          </span>
                          <span className="text-muted" style={{ fontSize: '0.65rem' }}>
                            {new Date(log.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {log.section_name && (
                          <div className="text-uppercase fw-bold text-muted mb-1" style={{ fontSize: '0.6rem' }}>
                            Section: {log.section_name}
                          </div>
                        )}

                        <div className="fw-bold text-dark mb-1" style={{ fontSize: '0.85rem' }}>
                          Field: {log.field_name?.replace(/_/g, ' ')}
                        </div>

                        {isAdminAction && log.remarks && (
                          <div className="mt-2 p-2 bg-white rounded-3 border border-warning-subtle small text-dark italic">
                            <strong>Comment:</strong> "{log.remarks}"
                          </div>
                        )}

                        {isFacultyAction && (log.old_value || log.new_value) && (
                          <div className="mt-2 small">
                            <div className="d-flex flex-column gap-1">
                              <div className="text-danger-custom text-decoration-line-through opacity-75">
                                <small className="fw-bold me-1">Old:</small> {log.old_value || '(empty)'}
                              </div>
                              <div className="text-success fw-medium">
                                <small className="fw-bold me-1">New:</small> {log.new_value || '(empty)'}
                              </div>
                            </div>
                          </div>
                        )}

                        {log.action_type === 'resubmitted' && log.remarks && (
                          <div className="mt-1 small text-muted">
                            {log.remarks}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* New Full Page Correction Request */}
      {/* Removed showRequestCorrection state and its usage */}

      {/* CONFIRMATION POPUP */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={() => confirmModal.action(confirmModal.inputValue)}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        type={confirmModal.type}
        showInput={confirmModal.showInput}
        inputPlaceholder={confirmModal.inputPlaceholder}
        inputValue={confirmModal.inputValue}
        onInputChange={(val) => setConfirmModal({ ...confirmModal, inputValue: val })}
      />

    </div>
  );
};

export default AdminApplicationView;
