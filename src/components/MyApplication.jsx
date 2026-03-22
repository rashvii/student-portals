import React, { useEffect, useState, useCallback } from "react";
import { useFormContext } from "../context/FormContext";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FileText, Clock, CheckCircle, AlertCircle, ArrowRight,
  Download, XCircle, Edit3, RefreshCw, Sparkles, Bell,
  ChevronRight, Info, CheckCheck, Loader2
} from "lucide-react";

// ─── status config ────────────────────────────────────────────────────────────
const STATUS = {
  draft: { label: "Draft", color: "#6b7280", bg: "#f3f4f6", icon: FileText, step: -1 },
  submitted: { label: "Submitted", color: "#3b82f6", bg: "#eff6ff", icon: CheckCircle, step: 0 },
  pending: { label: "Submitted", color: "#3b82f6", bg: "#eff6ff", icon: CheckCircle, step: 0 },
  under_review: { label: "Under Review", color: "#f59e0b", bg: "#fffbeb", icon: Clock, step: 1 },
  approved: { label: "Approved 🎉", color: "#10b981", bg: "#ecfdf5", icon: CheckCheck, step: 3 },
  rejected: { label: "Correction Needed", color: "#ef4444", bg: "#fef2f2", icon: AlertCircle, step: 1 },
  correction_submitted: { label: "Resubmitted · Awaiting Decision", color: "#8b5cf6", bg: "#f5f3ff", icon: RefreshCw, step: 2 },
  declined: { label: "Application Declined", color: "#dc2626", bg: "#fef2f2", icon: XCircle, step: 3 },
};

const SECTION_ROUTE = {
  studentDetails: "/student-details",
  admission: "/admission",
  education: "/education",
  activities: "/activities",
};

// Section label mapping
const FIELD_LABELS = {
  fullName: "Full Name", gender: "Gender", dob: "Date of Birth",
  bloodGroup: "Blood Group", mobile: "Mobile", email: "Email",
  address: "Address", parentName: "Parent Name", parentContact: "Parent Contact",
  photoUrl: "Photo", birthCertificateUrl: "Birth Certificate", aadhaarUrl: "Aadhaar",
  academicYear: "Academic Year", course: "Course", branch: "Branch",
  admissionType: "Admission Type", usn: "USN", feeStructure: "Fee Structure",
  scholarship: "Scholarship", entranceExam: "Entrance Exam",
  school10: "School (10th)", board10: "Board (10th)", year10: "Year (10th)", percentage10: "Percentage (10th)",
  college12: "College (12th)", stream12: "Stream (12th)", year12: "Year (12th)", percentage12: "Percentage (12th)",
  certifications: "Certifications", workshops: "Workshops",
  internships: "Internships", projects: "Projects", sports: "Sports",
};

// ─── timeline steps ───────────────────────────────────────────────────────────
const TIMELINE = [
  {
    key: "submitted",
    title: "Application Submitted",
    desc: "Your application has been received.",
  },
  {
    key: "under_review",
    title: "Under Review",
    desc: "Our admissions team is reviewing your application.",
  },
  {
    key: "correction_submitted",
    title: "Corrections Resubmitted",
    desc: "You resubmitted your updated information.",
    conditional: true, // only show when in this state
  },
  {
    key: "decision",
    title: "Decision",
    desc: "Final decision will appear here.",
  },
];

// ─── component ────────────────────────────────────────────────────────────────
export default function MyApplication() {
  const { formData, applicationId, loadApplication } = useFormContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [pulse, setPulse] = useState(false);   // flash indicator when status changes
  const [prevStatus, setPrevStatus] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // ── fetch fresh data from backend ──────────────────────────────────────────
  const refresh = useCallback(async (silent = false) => {
    if (!user?.token) return;
    if (!silent) setIsRefreshing(true);
    try {
      const res = await fetch(
        `http://${window.location.hostname}:8000/api/applications/`,
        { headers: { Authorization: `Token ${user.token}` } }
      );
      if (!res.ok) throw new Error("Fetch failed");
      const data = await res.json();
      const latest = Array.isArray(data) ? data[0] : data;
      if (latest && latest.id) {
        // Detect status change → flash badge
        const newStatus = latest.status || "draft";
        if (prevStatus && prevStatus !== newStatus) {
          setPulse(true);
          setTimeout(() => setPulse(false), 2000);
        }
        setPrevStatus(newStatus);

        // Use a functional update to avoid loadApplication being a stale dependency
        // but loadApplication is from context, so it should be stable.
        if (loadApplication) {
          loadApplication(latest);
        }
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.warn("Silent refresh failed:", err.message);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  }, [user, prevStatus, loadApplication]);

  // Initial load + poll every 15s
  useEffect(() => {
    refresh();
    const id = setInterval(() => refresh(true), 15000);
    return () => clearInterval(id);
  }, []);                        // eslint-disable-line

  // ── derived state ──────────────────────────────────────────────────────────
  const app = formData;
  let statusKey = app?.status || "draft";
  if (statusKey === "pending") statusKey = "submitted";

  const verification = app?.verification_status || {};
  const rejectedFields = [];
  Object.entries(verification).forEach(([section, fields]) => {
    Object.entries(fields).forEach(([field, data]) => {
      if (data.status === "rejected") {
        rejectedFields.push({
          section,
          field,
          label: FIELD_LABELS[field] || field.replace(/_/g, " "),
          remark: data.remark || "",
          route: SECTION_ROUTE[section] || "#",
        });
      }
    });
  });

  const hasRejections = rejectedFields.length > 0;
  if (hasRejections && !["approved", "correction_submitted", "declined"].includes(statusKey)) {
    statusKey = "rejected";
  }

  const cfg = STATUS[statusKey] || STATUS.draft;
  const StatusIcon = cfg.icon;

  // ── timeline logic ─────────────────────────────────────────────────────────
  const getStepIdx = (s) => {
    const map = {
      draft: -1, submitted: 0, pending: 0,
      under_review: 1, rejected: 1,
      correction_submitted: 2,
      approved: 3, declined: 3,
    };
    return map[s] ?? 0;
  };
  const currentStepIdx = getStepIdx(statusKey);

  // Build visible timeline (include correction_submitted step only if relevant)
  const visibleTimeline = TIMELINE.filter(
    (s) => !s.conditional || statusKey === "correction_submitted"
  );

  const handleDownloadPDF = async () => {
    if (!user?.token || (!applicationId && !app?.id)) return;

    setIsDownloading(true);
    try {
      const id = applicationId || app?.id;
      const response = await fetch(
        `http://${window.location.hostname}:8000/api/applications/${id}/pdf/`,
        {
          headers: {
            'Authorization': `Token ${user.token}`,
          },
        }
      );

      if (!response.ok) throw new Error("Failed to download PDF");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Try to get filename from content-disposition header
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `Application_${app?.full_name?.replace(/\s+/g, '_') || id}.pdf`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch && filenameMatch.length === 2) {
          filename = filenameMatch[1];
        }
      }

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF Download Error:", error);
      alert("Failed to download application PDF. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  // ── no application ─────────────────────────────────────────────────────────
  if (!applicationId && !app?.id) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center px-4">
        <div
          className="rounded-3xl p-12 border-2 border-dashed"
          style={{ borderColor: "#e0e7ff", background: "#f8f9ff" }}
        >
          <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <FileText className="w-10 h-10 text-indigo-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Application Yet</h2>
          <p className="text-gray-500 mb-8 max-w-sm mx-auto text-sm leading-relaxed">
            You haven't submitted an application. Fill out your details to get started.
          </p>
          <Link
            to="/student-details"
            className="inline-flex items-center gap-2 px-7 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
          >
            Start Application <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 px-4 py-8 animate-fade-in-up">

      {/* ── Status Hero Card ─────────────────────────────────────────────── */}
      <div
        className="rounded-3xl overflow-hidden shadow-md border"
        style={{ borderColor: `${cfg.color}22` }}
      >
        {/* gradient banner */}
        <div
          className="px-7 py-5 flex items-center justify-between"
          style={{
            background: `linear-gradient(135deg, ${cfg.color}18 0%, ${cfg.color}08 100%)`,
            borderBottom: `1px solid ${cfg.color}22`,
          }}
        >
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm"
              style={{ background: cfg.bg }}
            >
              <StatusIcon className="w-6 h-6" style={{ color: cfg.color }} />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">Application Status</p>
              <div className="flex items-center gap-2">
                <span
                  className={`text-lg font-extrabold transition-all ${pulse ? "scale-110" : ""}`}
                  style={{ color: cfg.color }}
                >
                  {cfg.label}
                </span>
                {pulse && (
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold animate-pulse">
                    Updated!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Live indicator */}
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              <span className="text-xs text-gray-400 font-medium">Live</span>
            </div>
            {lastUpdated && (
              <span className="text-[10px] text-gray-400">
                Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>
        </div>

        {/* Status contextual message */}
        <div className="bg-white/90 backdrop-blur-md px-7 py-5 shadow-inner">
          {statusKey === "submitted" && (
            <div className="flex items-start gap-3 text-sm text-blue-700">
              <Info className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Your application is in the queue. You'll be notified once a reviewer picks it up.</p>
            </div>
          )}
          {statusKey === "under_review" && (
            <div className="flex items-start gap-3 text-sm text-amber-700">
              <Clock className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Our admissions team is reviewing your details. This usually takes 2-3 business days.</p>
            </div>
          )}
          {statusKey === "approved" && (
            <div className="flex items-start gap-3 text-sm text-emerald-700">
              <Sparkles className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Congratulations! Your application has been approved. Check your email for next steps.</p>
            </div>
          )}
          {statusKey === "correction_submitted" && (
            <div className="flex items-start gap-3 text-sm text-violet-700">
              <RefreshCw className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Your corrections have been submitted. Our team will review the updated information shortly.</p>
            </div>
          )}
          {statusKey === "declined" && (
            <div className="flex items-start gap-3 text-sm text-red-700">
              <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Your application was not successful this time. Please contact admissions for more details.</p>
            </div>
          )}
          {statusKey === "rejected" && (
            <div className="flex items-start gap-3 text-sm text-red-700">
              <Bell className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Some fields need attention. Please review and update the highlighted sections below, then resubmit.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Correction Action Card (only when rejected) ───────────────────── */}
      {statusKey === "rejected" && hasRejections && (
        <div
          className="rounded-3xl border overflow-hidden shadow-sm"
          style={{ borderColor: "#fca5a5" }}
        >
          {/* header */}
          <div className="bg-red-50 px-6 py-4 flex items-center gap-3 border-b border-red-100">
            <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="font-bold text-red-800 text-sm">
                {rejectedFields.length} field{rejectedFields.length > 1 ? "s" : ""} need{rejectedFields.length === 1 ? "s" : ""} correction
              </p>
              <p className="text-xs text-red-500">Click a field to update it, then resubmit</p>
            </div>
          </div>

          {/* field list */}
          <div className="bg-white divide-y divide-gray-50">
            {rejectedFields.map((item, i) => (
              <Link
                key={i}
                to={item.route}
                className="flex items-center gap-4 px-6 py-4 hover:bg-red-50 transition-colors group"
              >
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center shrink-0 group-hover:bg-red-200 transition-colors">
                  <Edit3 className="w-4 h-4 text-red-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm">{item.label}</p>
                  {item.remark && (
                    <p className="text-xs text-red-600 mt-0.5 truncate">
                      Admin note: {item.remark}
                    </p>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-red-500 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="bg-red-50 px-6 py-4 border-t border-red-100">
            <Link
              to={SECTION_ROUTE[rejectedFields[0]?.section] || "/student-details"}
              className="w-full flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-md shadow-red-200 text-sm"
            >
              <Edit3 className="w-4 h-4" />
              Fix & Resubmit Now
            </Link>
          </div>
        </div>
      )}

      {/* ── Timeline ─────────────────────────────────────────────────────── */}
      <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] border border-white shadow-xl shadow-indigo-100/50 px-8 py-8 animate-slide-down">
        <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-6">Application Journey</p>

        <div className="relative mt-2">
          {/* vertical line */}
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gray-100" />

          <div className="space-y-0">
            {visibleTimeline.map((step, i) => {
              const stepActualIdx = getStepIdx(
                step.key === "decision"
                  ? statusKey
                  : step.key === "correction_submitted"
                    ? "correction_submitted"
                    : step.key
              );

              const isReached =
                step.key === "decision"
                  ? ["approved", "declined"].includes(statusKey)
                  : step.key === "correction_submitted"
                    ? statusKey === "correction_submitted"
                    : currentStepIdx >= getStepIdx(step.key);

              const isCurrent =
                step.key === "decision"
                  ? ["approved", "declined"].includes(statusKey)
                  : step.key === "correction_submitted"
                    ? statusKey === "correction_submitted"
                    : currentStepIdx === getStepIdx(step.key);

              // special labels / colors
              let label = step.title;
              let desc = step.desc;
              let dotColor = isReached ? "#6366f1" : "#e5e7eb";
              let dotIcon = isReached ? <CheckCircle className="w-4 h-4 text-white" /> : null;

              if (step.key === "decision") {
                if (statusKey === "approved") {
                  label = "Approved 🎉";
                  desc = "Congratulations! Your application has been approved.";
                  dotColor = "#10b981";
                  dotIcon = <CheckCheck className="w-4 h-4 text-white" />;
                } else if (statusKey === "declined") {
                  label = "Application Declined";
                  desc = "Your application was not successful.";
                  dotColor = "#ef4444";
                  dotIcon = <XCircle className="w-4 h-4 text-white" />;
                }
              }

              if (step.key === "under_review" && statusKey === "rejected") {
                desc = "Reviewer found fields that need correction.";
              }

              if (step.key === "correction_submitted") {
                dotColor = "#8b5cf6";
                dotIcon = <RefreshCw className="w-4 h-4 text-white" />;
              }

              return (
                <div key={step.key} className="relative flex gap-5 pb-7 last:pb-0">
                  {/* dot */}
                  <div
                    className="relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-500 shadow-sm"
                    style={{
                      background: dotColor,
                      boxShadow: isCurrent ? `0 0 0 4px ${dotColor}30` : undefined,
                    }}
                  >
                    {dotIcon || <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />}
                  </div>

                  {/* content */}
                  <div className="pt-1.5 flex-1">
                    <p
                      className="font-bold text-sm"
                      style={{ color: isReached ? "#111827" : "#9ca3af" }}
                    >
                      {label}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: isReached ? "#6b7280" : "#d1d5db" }}>
                      {desc}
                    </p>

                    {/* inline CTA for rejected */}
                    {step.key === "under_review" && statusKey === "rejected" && (
                      <Link
                        to={SECTION_ROUTE[rejectedFields[0]?.section] || "/student-details"}
                        className="inline-flex items-center gap-1.5 mt-2 text-xs font-bold text-red-600 hover:text-red-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Fix corrections now
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Quick Actions ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-6 py-5">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Quick Actions</p>
          <div className="space-y-2">
            {/* Download */}
            <button
              onClick={handleDownloadPDF}
              disabled={isDownloading}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50 group transition-all disabled:opacity-50"
            >
              <div className="w-9 h-9 bg-indigo-100 rounded-xl flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                {isDownloading ? (
                  <Loader2 className="w-4 h-4 text-indigo-600 group-hover:text-white animate-spin" />
                ) : (
                  <Download className="w-4 h-4 text-indigo-600 group-hover:text-white transition-colors" />
                )}
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-semibold text-gray-800">
                  {isDownloading ? "Generating PDF..." : "Download Application PDF"}
                </p>
                <p className="text-xs text-gray-400">Save a copy of your submitted application</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-indigo-500 transition-colors" />
            </button>

            {/* Manual refresh */}
            <button
              onClick={() => refresh()}
              disabled={isRefreshing}
              className="w-full flex items-center gap-3 p-3.5 rounded-2xl border border-gray-100 hover:border-gray-300 hover:bg-gray-50 group transition-all disabled:opacity-50"
            >
              <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center group-hover:bg-gray-200 transition-colors">
                <RefreshCw className={`w-4 h-4 text-gray-500 ${isRefreshing ? 'animate-spin' : ''}`} />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-semibold text-gray-700">
                  {isRefreshing ? "Refreshing..." : "Refresh Status"}
                </p>
                <p className="text-xs text-gray-400">Check for latest updates</p>
              </div>
            </button>
          </div>
        </div>

        {/* Help card */}
        <div
          className="rounded-3xl p-6 text-white overflow-hidden relative"
          style={{ background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)" }}
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/3 translate-x-1/3" />
          <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/10 rounded-full translate-y-1/3 -translate-x-1/3" />
          <div className="relative">
            <p className="font-bold text-sm mb-1">Need Help?</p>
            <p className="text-indigo-200 text-xs mb-3 leading-relaxed">
              Questions about your application? Our admissions team is here to help.
            </p>
            <p className="text-xs font-bold bg-white/20 rounded-lg px-3 py-1.5 inline-block">
              Contact the Admissions Office
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
