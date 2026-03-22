import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { useAuth } from "../../context/AuthContext";
import {
  Loader2, Eye, Trash2, X, AlertCircle, CheckCircle,
  XCircle, ArrowLeft, Search, Filter, TrendingUp, RefreshCw,
} from "lucide-react";

const apiBase = `http://${window.location.hostname}:8000`;
const API = `${apiBase}/api/applications/`;

function StatusBadge({ status, hasRejections }) {
  const cfg = (() => {
    if ((status === "pending" || status === "submitted") && hasRejections)
      return { label: "Correction Needed", bg: "#fff7ed", color: "#c2410c", dot: "#f97316" };
    if (status === "correction_submitted")
      return { label: "Pending Review", bg: "#eef2ff", color: "#4338ca", dot: "#6366f1" };
    if (status === "approved")
      return { label: "Approved", bg: "#f0fdf4", color: "#166534", dot: "#22c55e" };
    if (status === "rejected")
      return { label: "Correction Needed", bg: "#fff1f2", color: "#9f1239", dot: "#f43f5e" };
    return { label: (status || "Pending").replace("_", " "), bg: "#f8fafc", color: "#475569", dot: "#94a3b8" };
  })();

  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "4px 10px", borderRadius: 9999,
      background: cfg.bg, color: cfg.color,
      fontSize: 11, fontWeight: 700, letterSpacing: "0.02em",
      border: `1px solid ${cfg.dot}40`,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}

function ToastNotification({ toast }) {
  if (!toast) return null;
  const isSuccess = toast.type === "success";
  return (
    <div className={`admin-toast ${isSuccess ? "admin-toast-success" : "admin-toast-error"}`}>
      {isSuccess ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
      <span>{toast.msg}</span>
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr>
      {[...Array(7)].map((_, i) => (
        <td key={i} style={{ padding: "16px 20px" }}>
          <div className="admin-skeleton" style={{ height: 16, borderRadius: 8, width: i === 0 ? 120 : i === 1 ? 160 : 80 }} />
        </td>
      ))}
    </tr>
  );
}

export default function AdminApplications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [confirmReject, setConfirmReject] = useState(null);
  const [viewModal, setViewModal] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [lastUpdated, setLastUpdated] = useState(null);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchApplications = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(API, { headers: { Authorization: `Token ${user.token}` } });
      if (!res.ok) throw new Error("Failed to load applications");
      const data = await res.json();
      setApplications(Array.isArray(data) ? data.filter(app => app.status !== "draft") : []);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [user.token]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchApplications();
    setTimeout(() => setRefreshing(false), 500);
  };

  useEffect(() => {
    fetchApplications();
    const interval = setInterval(fetchApplications, 10000);
    const onFocus = () => fetchApplications();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(interval); window.removeEventListener("focus", onFocus); };
  }, [fetchApplications]);

  const filtered = applications.filter(app => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (app.studentDetails?.fullName || "").toLowerCase().includes(q) ||
      (app.studentDetails?.email || "").toLowerCase().includes(q) ||
      (app.admission?.usn || "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || app.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleApprove = async (app) => {
    setSaving(true);
    try {
      const res = await fetch(`${API}${app.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${user.token}` },
        body: JSON.stringify({ status: "approved" }),
      });
      if (!res.ok) throw new Error();
      await fetchApplications();
      showToast("success", "Application approved successfully!");
    } catch {
      showToast("error", "Failed to update status.");
    } finally { setSaving(false); }
  };

  const handleReject = (app) => setConfirmReject(app);

  const confirmRejectAction = async () => {
    const app = confirmReject;
    if (!app) return;
    setConfirmReject(null);
    setRejecting(true);
    try {
      const res = await fetch(`${API}${app.id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Token ${user.token}` },
        body: JSON.stringify({ status: "rejected" }),
      });
      if (!res.ok) throw new Error();
      await fetchApplications();
      showToast("success", "Correction request sent!");
    } catch {
      showToast("error", "Failed to request corrections.");
    } finally { setRejecting(false); }
  };

  const handleDelete = async (id) => {
    if (deleteConfirm !== id) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}${id}/`, { method: "DELETE", headers: { Authorization: `Token ${user.token}` } });
      if (!res.ok) throw new Error();
      await fetchApplications();
      setDeleteConfirm(null);
      showToast("success", "Application deleted.");
    } catch {
      showToast("error", "Failed to delete.");
    } finally { setSaving(false); }
  };

  const printApp = async (app) => {
    if (!app) return;
    const container = document.createElement("div");
    container.style.cssText = "position:fixed;left:-9999px;width:800px;padding:20px;background:white;";
    container.innerHTML = `<div style="font-family:system-ui;color:#111827;max-width:800px;"><h2 style="border-bottom:2px solid #e5e7eb;padding-bottom:8px;">Application ${app.id || ""}</h2><div><strong>Name:</strong> ${app.studentDetails?.fullName || "—"}</div><div><strong>Email:</strong> ${app.studentDetails?.email || "—"}</div><div><strong>Course:</strong> ${app.admission?.course || "—"}</div><div><strong>Status:</strong> ${app.status || "—"}</div></div>`;
    document.body.appendChild(container);
    try {
      const canvas = await html2canvas(container, { scale: 2 });
      const pdf = new jsPDF("p", "pt", "a4");
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, pdf.internal.pageSize.getWidth(), (canvas.height * pdf.internal.pageSize.getWidth()) / canvas.width);
      pdf.save(`application-${app.id || "export"}.pdf`);
    } finally { document.body.removeChild(container); }
  };

  // Stats
  const counts = applications.reduce((acc, a) => {
    acc[a.status || "submitted"] = (acc[a.status || "submitted"] || 0) + 1;
    acc.total += 1;
    return acc;
  }, { submitted: 0, under_review: 0, approved: 0, rejected: 0, total: 0 });

  const statChips = [
    { label: "Pending", val: (counts.submitted || 0) + (counts.under_review || 0), bg: "#eef2ff", color: "#4338ca" },
    { label: "Approved", val: counts.approved || 0, bg: "#f0fdf4", color: "#166534" },
    { label: "Correction", val: counts.rejected || 0, bg: "#fff1f2", color: "#9f1239" },
    { label: "Total", val: counts.total, bg: "#f8fafc", color: "#334155" },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", fontFamily: "Inter, sans-serif" }}>
      <ToastNotification toast={toast} />

      {/* Page Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: "-0.5px" }}>Student Applications</h1>
          <p style={{ fontSize: 14, color: "#64748b", margin: "4px 0 0", fontWeight: 500 }}>
            {lastUpdated && `Last updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`}
          </p>
        </div>
        <button onClick={handleRefresh} style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "10px 18px", borderRadius: 12, border: "1.5px solid #e2e8f0",
          background: "#fff", fontSize: 13, fontWeight: 700, color: "#4f46e5", cursor: "pointer",
          transition: "all 0.2s",
        }}>
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Stat Chips */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {statChips.map(s => (
          <div key={s.label} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "10px 18px", borderRadius: 14,
            background: s.bg, border: `1.5px solid ${s.color}20`,
          }}>
            <span style={{ fontSize: 22, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.val}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: s.color, opacity: 0.7 }}>{s.label}</span>
          </div>
        ))}
        {/* Progress bar */}
        {counts.total > 0 && (
          <div style={{ width: "100%", height: 6, borderRadius: 99, overflow: "hidden", display: "flex", gap: 2, marginTop: 4 }}>
            {(counts.submitted + counts.under_review) > 0 && <div style={{ background: "#6366f1", height: "100%", width: `${((counts.submitted + counts.under_review) / counts.total) * 100}%`, borderRadius: 99 }} />}
            {counts.approved > 0 && <div style={{ background: "#22c55e", height: "100%", width: `${(counts.approved / counts.total) * 100}%`, borderRadius: 99 }} />}
            {counts.rejected > 0 && <div style={{ background: "#f43f5e", height: "100%", width: `${(counts.rejected / counts.total) * 100}%`, borderRadius: 99 }} />}
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div style={{
          marginBottom: 16, padding: "14px 18px", borderRadius: 14,
          background: "#fff1f2", border: "1px solid #fecdd3", color: "#9f1239",
          display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 600,
        }}>
          <AlertCircle size={18} /> {error}
          <button onClick={() => setError(null)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer" }}>
            <X size={16} style={{ color: "#f43f5e" }} />
          </button>
        </div>
      )}

      {/* Main Card */}
      <div className="admin-glass-card" style={{ overflow: "hidden" }}>
        {/* Search & Filter */}
        <div style={{
          padding: "18px 24px", borderBottom: "1px solid #f1f5f9",
          display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center",
          background: "rgba(248,250,252,0.6)",
        }}>
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email or USN…"
              className="admin-input" style={{ paddingLeft: 42 }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Filter size={15} style={{ color: "#94a3b8" }} />
            <select
              value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="admin-input" style={{ width: 180 }}
            >
              <option value="all">All Status</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Correction Needed</option>
            </select>
          </div>
          <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, marginLeft: "auto" }}>
            {filtered.length} of {applications.length} records
          </span>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "rgba(248,250,252,0.8)" }}>
                {["Student", "Email", "Course", "Branch", "Admission Date", "USN", "Status", "Actions"].map(col => (
                  <th key={col} style={{
                    padding: "14px 20px", textAlign: "left",
                    fontSize: 11, fontWeight: 800, color: "#94a3b8",
                    letterSpacing: "0.08em", textTransform: "uppercase",
                    borderBottom: "1px solid #f1f5f9",
                  }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? [...Array(5)].map((_, i) => <SkeletonRow key={i} />) :
                filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: "52px 20px", textAlign: "center" }}>
                      <TrendingUp size={40} style={{ margin: "0 auto 12px", display: "block", color: "#e2e8f0" }} />
                      <p style={{ fontWeight: 700, color: "#94a3b8", margin: 0 }}>No applications found</p>
                      <p style={{ fontSize: 13, color: "#cbd5e1", margin: "4px 0 0" }}>Try adjusting your search or filters</p>
                    </td>
                  </tr>
                ) : (
                  filtered.map((app, idx) => {
                    const hasRejections = Object.values(app.verification_status || {}).some(section =>
                      Object.values(section).some(f => f.status === "rejected")
                    );
                    return (
                      <tr key={app.id} className="admin-table-row admin-card-enter"
                        style={{ borderBottom: "1px solid #f8fafc", animationDelay: `${idx * 0.04}s` }}>
                        <td style={{ padding: "16px 20px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{
                              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                              background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 14, fontWeight: 800, color: "#fff",
                              boxShadow: "0 2px 8px rgba(99,102,241,0.3)",
                            }}>
                              {(app.studentDetails?.fullName || app.full_name || "?")[0].toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>
                              {app.studentDetails?.fullName || "—"}
                            </span>
                          </div>
                        </td>
                        <td style={{ padding: "16px 20px", color: "#64748b", fontSize: 13 }}>{app.studentDetails?.email || "—"}</td>
                        <td style={{ padding: "16px 20px", color: "#334155", fontSize: 13, fontWeight: 600 }}>{app.admission?.course || "—"}</td>
                        <td style={{ padding: "16px 20px", color: "#64748b", fontSize: 13 }}>{app.admission?.branch || "—"}</td>
                        <td style={{ padding: "16px 20px", color: "#64748b", fontSize: 13 }}>{app.admission?.admissionDate || "—"}</td>
                        <td style={{ padding: "16px 20px", fontFamily: "monospace", fontSize: 12, color: "#475569", fontWeight: 600 }}>{app.admission?.usn || "—"}</td>
                        <td style={{ padding: "16px 20px" }}>
                          <StatusBadge status={app.status} hasRejections={hasRejections} />
                        </td>
                        <td style={{ padding: "16px 20px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <ActionBtn title="View Details" color="#6366f1" hoverBg="#eef2ff"
                              onClick={() => setViewModal(app)} icon={<Eye size={15} />} />
                            <ActionBtn title="Print PDF" color="#334155" hoverBg="#f1f5f9"
                              onClick={() => printApp(app)} icon={<span style={{ fontSize: 13 }}>🖨</span>} />
                            <ActionBtn title="Approve" color="#16a34a" hoverBg="#f0fdf4"
                              onClick={() => handleApprove(app)} icon={<CheckCircle size={15} />} />
                            <ActionBtn title="Request Correction" color="#c2410c" hoverBg="#fff7ed"
                              onClick={() => handleReject(app)} icon={<XCircle size={15} />} />
                            {deleteConfirm === app.id ? (
                              <>
                                <ActionBtn title="Confirm Delete" color="#dc2626" hoverBg="#fff1f2"
                                  onClick={() => handleDelete(app.id)} icon={<span style={{ fontSize: 11, fontWeight: 800 }}>✓</span>} />
                                <ActionBtn title="Cancel" color="#64748b" hoverBg="#f8fafc"
                                  onClick={() => setDeleteConfirm(null)} icon={<X size={14} />} />
                              </>
                            ) : (
                              <ActionBtn title="Delete" color="#94a3b8" hoverBg="#fff1f2"
                                onClick={() => setDeleteConfirm(app.id)} icon={<Trash2 size={15} />} />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {viewModal && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 50,
          background: "rgba(15,14,26,0.75)", backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        }} onClick={() => setViewModal(null)}>
          <div className="admin-card-enter" style={{
            background: "#fff", borderRadius: 24, overflow: "hidden",
            width: "100%", maxWidth: 520, boxShadow: "0 40px 80px rgba(0,0,0,0.3)",
          }} onClick={e => e.stopPropagation()}>
            {/* Hero */}
            <div style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", padding: "32px 32px 48px", position: "relative" }}>
              <button onClick={() => setViewModal(null)} style={{
                position: "absolute", top: 16, right: 16, width: 32, height: 32,
                borderRadius: 8, border: "1.5px solid rgba(255,255,255,0.3)",
                background: "rgba(255,255,255,0.1)", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}><X size={15} style={{ color: "#fff" }} /></button>
              <div style={{
                width: 64, height: 64, borderRadius: 18,
                background: "rgba(255,255,255,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 28, fontWeight: 900, color: "#fff",
                border: "3px solid rgba(255,255,255,0.4)",
              }}>
                {(viewModal.studentDetails?.fullName || "?")[0]}
              </div>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: "#fff", margin: "12px 0 4px" }}>
                {viewModal.studentDetails?.fullName || "Student"}
              </h2>
              <p style={{ color: "rgba(255,255,255,0.7)", margin: 0, fontSize: 14 }}>
                {viewModal.studentDetails?.email} · {viewModal.studentDetails?.mobile}
              </p>
            </div>
            {/* Content */}
            <div style={{ padding: "24px 32px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
                {[
                  { label: "Course", val: viewModal.admission?.course },
                  { label: "Branch", val: viewModal.admission?.branch },
                  { label: "USN", val: viewModal.admission?.usn },
                  { label: "Admission Date", val: viewModal.admission?.admissionDate },
                ].map(({ label, val }) => (
                  <div key={label} style={{ padding: "12px 14px", background: "#f8fafc", borderRadius: 12, border: "1px solid #f1f5f9" }}>
                    <p style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", margin: 0 }}>{label}</p>
                    <p style={{ fontWeight: 700, color: "#0f172a", margin: "4px 0 0", fontSize: 14 }}>{val || "—"}</p>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #f1f5f9", paddingTop: 20 }}>
                <StatusBadge status={viewModal.status} hasRejections={false} />
                <button
                  onClick={() => { navigate(`/admin/applications/${viewModal.id}`); setViewModal(null); }}
                  className="admin-btn-primary"
                >
                  View Full Details <ArrowLeft size={15} style={{ transform: "rotate(180deg)" }} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reject Modal */}
      {confirmReject && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 50,
          background: "rgba(15,14,26,0.75)", backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        }}>
          <div className="admin-card-enter" style={{
            background: "#fff", borderRadius: 24, overflow: "hidden",
            width: "100%", maxWidth: 400, boxShadow: "0 40px 80px rgba(0,0,0,0.3)", padding: 28,
          }}>
            <div style={{ display: "flex", gap: 14, marginBottom: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "#fff1f2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <AlertCircle size={22} style={{ color: "#f43f5e" }} />
              </div>
              <div>
                <h3 style={{ fontWeight: 800, color: "#0f172a", margin: 0 }}>Request Corrections?</h3>
                <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0" }}>The student will be notified to update flagged fields.</p>
              </div>
            </div>
            <p style={{ fontSize: 13, color: "#475569", marginBottom: 20 }}>
              The student will see your review remarks and must resubmit the corrected application.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setConfirmReject(null)} style={{
                flex: 1, padding: "12px", borderRadius: 12,
                border: "1.5px solid #e2e8f0", background: "#fff",
                color: "#64748b", fontWeight: 700, cursor: "pointer", fontSize: 14,
              }}>Cancel</button>
              <button onClick={confirmRejectAction} disabled={rejecting}
                className="admin-btn-danger" style={{ flex: 1, justifyContent: "center" }}>
                {rejecting ? <Loader2 size={16} className="animate-spin" /> : "Send Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionBtn({ onClick, title, color, hoverBg, icon }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick} title={title}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: 32, height: 32, borderRadius: 8, border: "none", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        background: hovered ? hoverBg : "transparent",
        color: hovered ? color : "#94a3b8",
        transition: "all 0.18s ease",
      }}
    >
      {icon}
    </button>
  );
}
