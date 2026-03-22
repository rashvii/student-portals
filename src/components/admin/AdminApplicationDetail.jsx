import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft, CheckCircle, XCircle, FileText, Download,
    ExternalLink, Shield, User, BookOpen, Award,
    AlertCircle, Loader2, Save,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const apiBase = `http://${window.location.hostname}:8000`;

const SECTIONS = [
    { id: "studentDetails", label: "Personal Details", icon: User },
    { id: "admission", label: "Admission Details", icon: BookOpen },
    { id: "education", label: "Education History", icon: FileText },
    { id: "activities", label: "Activities & Growth", icon: Award },
];

const STATUS_CONFIG = {
    approved: { label: "Approved", bg: "#f0fdf4", color: "#166534", border: "#bbf7d0" },
    rejected: { label: "Correction Needed", bg: "#fff7ed", color: "#c2410c", border: "#fed7aa" },
    declined: { label: "Rejected", bg: "#fff1f2", color: "#9f1239", border: "#fecdd3" },
    correction_submitted: { label: "Pending Review", bg: "#eef2ff", color: "#4338ca", border: "#c7d2fe" },
    under_review: { label: "Under Review", bg: "#fffbeb", color: "#92400e", border: "#fde68a" },
};

function Toast({ toast }) {
    if (!toast) return null;
    return (
        <div className={`admin-toast ${toast.type === "success" ? "admin-toast-success" : "admin-toast-error"}`}>
            {toast.type === "success" ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span>{toast.msg}</span>
        </div>
    );
}

export default function AdminApplicationDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [verification, setVerification] = useState({});
    const [saving, setSaving] = useState(false);
    const [activeSection, setActiveSection] = useState("studentDetails");
    const [toast, setToast] = useState(null);

    const showToast = (type, msg) => {
        setToast({ type, msg });
        setTimeout(() => setToast(null), 3500);
    };

    const fetchApplication = useCallback(async () => {
        try {
            const res = await fetch(`${apiBase}/api/applications/${id}/`, {
                headers: { Authorization: `Token ${user.token}` },
            });
            if (res.ok) {
                const data = await res.json();
                setApplication(data);
                setVerification(data.verification_status || {});
            }
        } catch { } finally { setLoading(false); }
    }, [id, user.token]);

    useEffect(() => { fetchApplication(); }, [fetchApplication]);

    const handleVerifyField = (section, field, status, remark = "") => {
        setVerification(prev => ({
            ...prev,
            [section]: { ...prev[section], [field]: { status, remark, timestamp: new Date().toISOString() } },
        }));
    };

    const saveVerification = async (newStatus = null) => {
        if (newStatus) {
            const totalFields = SECTIONS.reduce((acc, sec) => {
                const secData = application[sec.id] || {};
                const textFields = Object.keys(secData).filter(k => !k.includes("Url") && !k.includes("Files") && typeof secData[k] !== "object").length;
                const fileFields = Object.keys(secData).filter(k => (k.includes("Url") || k.includes("Files")) && secData[k] && !(Array.isArray(secData[k]) && secData[k].length === 0)).length;
                return acc + textFields + fileFields;
            }, 0);
            const verifiedFields = Object.values(verification || {}).reduce((acc, sec) => acc + Object.values(sec || {}).filter(f => f.status === 'approved' || f.status === 'rejected').length, 0);

            if (verifiedFields < totalFields) {
                showToast("error", `Please verify all fields first. (${verifiedFields}/${totalFields} done)`);
                return;
            }

            const correctionsNeeded = Object.values(verification || {}).some(sec => Object.values(sec || {}).some(f => f.status === "rejected"));

            if (newStatus === "approved" && correctionsNeeded) {
                showToast("error", "Cannot approve with fields marked for correction.");
                return;
            }

            if (newStatus === "rejected" && !correctionsNeeded) {
                showToast("error", "Mark at least one field for correction first.");
                return;
            }
        }

        setSaving(true);
        try {
            const res = await fetch(`${apiBase}/api/applications/${id}/`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Token ${user.token}` },
                body: JSON.stringify({ verification_status: verification, status: newStatus || application.status }),
            });
            if (res.ok) {
                const data = await res.json();
                setApplication(data);
                showToast("success", newStatus ? `Application ${newStatus} successfully!` : "Verification saved successfully!");
                if (newStatus) setTimeout(() => navigate("/admin/applications"), 1200);
            } else { showToast("error", "Failed to save verification."); }
        } catch { showToast("error", "Network error. Please try again."); }
        finally { setSaving(false); }
    };

    const handleDownloadPDF = async () => {
        try {
            const res = await fetch(`${apiBase}/api/applications/${id}/pdf/`, {
                headers: { Authorization: `Token ${user.token}` },
            });
            if (!res.ok) throw new Error("PDF generation failed");
            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url; a.download = `Application_${id}.pdf`;
            document.body.appendChild(a); a.click(); a.remove();
            showToast("success", "PDF downloaded!");
        } catch (err) { showToast("error", "Failed to download PDF"); }
    };

    if (loading) return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh", flexDirection: "column", gap: 16 }}>
            <div style={{ width: 48, height: 48, border: "3px solid #e2e8f0", borderTopColor: "#6366f1", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <p style={{ color: "#64748b", fontWeight: 600, fontFamily: "Inter,sans-serif" }}>Loading application…</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
    if (!application) return (
        <div style={{ textAlign: "center", padding: 60, fontFamily: "Inter,sans-serif" }}>
            <AlertCircle size={40} style={{ color: "#e2e8f0", margin: "0 auto 12px", display: "block" }} />
            <p style={{ fontWeight: 700, color: "#64748b" }}>Application not found</p>
            <button onClick={() => navigate("/admin/applications")} className="admin-btn-primary" style={{ marginTop: 16 }}>
                <ArrowLeft size={15} /> Back to Applications
            </button>
        </div>
    );

    const statusCfg = STATUS_CONFIG[application.status] || { label: application.status, bg: "#f8fafc", color: "#475569", border: "#e2e8f0" };
    const hasRejected = Object.values(verification || {}).some(sec => Object.values(sec || {}).some(f => f.status === "rejected"));
    const hasVerification = Object.keys(verification || {}).length > 0 && Object.values(verification || {}).some(sec => Object.values(sec || {}).some(f => f.status === "approved" || f.status === "rejected"));
    const currentSection = SECTIONS.find(s => s.id === activeSection);

    return (
        <div style={{ maxWidth: 1100, margin: "0 auto", fontFamily: "Inter, sans-serif" }}>
            <Toast toast={toast} />

            {/* Back Button */}
            <button onClick={() => navigate("/admin/applications")} style={{
                display: "flex", alignItems: "center", gap: 8, marginBottom: 20,
                background: "none", border: "none", cursor: "pointer",
                color: "#6366f1", fontWeight: 700, fontSize: 14,
                transition: "gap 0.2s",
            }}
                onMouseEnter={e => e.currentTarget.style.gap = "12px"}
                onMouseLeave={e => e.currentTarget.style.gap = "8px"}
            >
                <ArrowLeft size={16} /> Back to Applications
            </button>

            {/* Hero Header Card */}
            <div className="admin-glass-card" style={{ marginBottom: 24, overflow: "hidden" }}>
                <div style={{
                    background: "linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%)",
                    padding: "28px 32px", position: "relative",
                }}>
                    {/* Background pattern */}
                    <div style={{
                        position: "absolute", inset: 0, pointerEvents: "none",
                        backgroundImage: "radial-gradient(circle at 80% 50%, rgba(255,255,255,0.1) 0%, transparent 60%)",
                    }} />
                    <div style={{ display: "flex", alignItems: "center", gap: 20, position: "relative" }}>
                        <div style={{
                            width: 64, height: 64, borderRadius: 18,
                            background: "rgba(255,255,255,0.2)", flexShrink: 0,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 26, fontWeight: 900, color: "#fff",
                            border: "2px solid rgba(255,255,255,0.35)",
                        }}>
                            {(application.studentDetails?.fullName || application.full_name || "?")[0]}
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                                <h1 style={{ fontSize: 24, fontWeight: 900, color: "#fff", margin: 0, letterSpacing: "-0.4px" }}>
                                    {application.studentDetails?.fullName || "Student Application"}
                                </h1>
                                <span style={{
                                    padding: "4px 12px", borderRadius: 9999, fontSize: 11, fontWeight: 800,
                                    background: statusCfg.bg, color: statusCfg.color, border: `1px solid ${statusCfg.border}`,
                                    letterSpacing: "0.04em", textTransform: "uppercase",
                                }}>
                                    {statusCfg.label}
                                </span>
                            </div>
                            <p style={{ color: "rgba(255,255,255,0.7)", margin: "6px 0 0", fontSize: 14 }}>
                                Application #{application.id} · Submitted {application.created_at ? new Date(application.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "—"}
                            </p>
                        </div>
                        {/* Action Buttons */}
                        <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
                            <button onClick={handleDownloadPDF} style={{
                                display: "flex", alignItems: "center", gap: 8,
                                padding: "10px 16px", borderRadius: 12,
                                border: "1.5px solid rgba(255,255,255,0.3)",
                                background: "rgba(255,255,255,0.12)", color: "#fff",
                                fontSize: 13, fontWeight: 700, cursor: "pointer",
                                transition: "all 0.2s",
                            }}>
                                <Download size={15} /> PDF
                            </button>
                            <button onClick={() => saveVerification()} disabled={saving} style={{
                                display: "flex", alignItems: "center", gap: 8,
                                padding: "10px 16px", borderRadius: 12,
                                border: "none", background: "rgba(255,255,255,0.95)",
                                color: "#4f46e5", fontSize: 13, fontWeight: 800, cursor: "pointer",
                                boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
                                transition: "all 0.2s",
                            }}>
                                {saving ? <Loader2 size={15} style={{ animation: "spin 0.8s linear infinite" }} /> : <Save size={15} />}
                                Save
                            </button>
                        </div>
                    </div>
                    {application.status === "correction_submitted" && (
                        <div style={{
                            marginTop: 16, padding: "12px 16px",
                            background: "rgba(255,255,255,0.15)", borderRadius: 12,
                            border: "1px solid rgba(255,255,255,0.25)",
                            display: "flex", alignItems: "center", gap: 10,
                        }}>
                            <AlertCircle size={16} style={{ color: "#fff", flexShrink: 0 }} />
                            <p style={{ color: "#fff", fontWeight: 600, fontSize: 13, margin: 0 }}>
                                Student has submitted corrections — please review the updated fields below.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 24, alignItems: "start" }}>
                {/* Left: Sections */}
                <div>
                    {/* Section Tabs */}
                    <div style={{ display: "flex", gap: 4, marginBottom: 16, background: "#fff", borderRadius: 14, padding: 4, border: "1px solid #f1f5f9" }}>
                        {SECTIONS.map(sec => {
                            const Icon = sec.icon;
                            const active = activeSection === sec.id;
                            const sectionVerif = verification[sec.id] || {};
                            const rejCount = Object.values(sectionVerif).filter(f => f.status === "rejected").length;
                            const okCount = Object.values(sectionVerif).filter(f => f.status === "approved").length;
                            return (
                                <button key={sec.id} onClick={() => setActiveSection(sec.id)} style={{
                                    flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                                    padding: "10px 8px", borderRadius: 10, border: "none", cursor: "pointer",
                                    background: active ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "transparent",
                                    color: active ? "#fff" : "#64748b",
                                    fontWeight: 700, fontSize: 12, transition: "all 0.2s",
                                    position: "relative",
                                }}>
                                    <Icon size={14} />
                                    <span className="hidden md:inline">{sec.label}</span>
                                    {rejCount > 0 && (
                                        <span style={{
                                            position: "absolute", top: -4, right: -4,
                                            width: 16, height: 16, borderRadius: "50%",
                                            background: "#f43f5e", color: "#fff",
                                            fontSize: 9, fontWeight: 800,
                                            display: "flex", alignItems: "center", justifyContent: "center",
                                        }}>{rejCount}</span>
                                    )}
                                    {rejCount === 0 && okCount > 0 && (
                                        <span style={{
                                            position: "absolute", top: -4, right: -4,
                                            width: 16, height: 16, borderRadius: "50%",
                                            background: "#22c55e", color: "#fff",
                                            fontSize: 9, fontWeight: 800,
                                            display: "flex", alignItems: "center", justifyContent: "center",
                                        }}>✓</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Section Content */}
                    {currentSection && (
                        <div className="admin-glass-card admin-card-enter" style={{ padding: 24 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, paddingBottom: 16, borderBottom: "1px solid #f1f5f9" }}>
                                <div style={{
                                    width: 36, height: 36, borderRadius: 10,
                                    background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                }}>
                                    <currentSection.icon size={17} style={{ color: "#fff" }} />
                                </div>
                                <h2 style={{ fontWeight: 800, color: "#0f172a", margin: 0, fontSize: 17 }}>{currentSection.label}</h2>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                {/* Text fields */}
                                {Object.entries(application[activeSection] || {}).filter(([k, v]) =>
                                    !k.includes("Url") && !k.includes("Files") && typeof v !== "object"
                                ).map(([key, value]) => (
                                    <VerifyRow key={key}
                                        label={key.replace(/([A-Z])/g, " $1").trim()}
                                        value={value} section={activeSection} field={key}
                                        verification={verification} onVerify={handleVerifyField}
                                        isCorrectionInfo={application.status === "correction_submitted"}
                                    />
                                ))}
                                {/* File fields */}
                                {Object.entries(application[activeSection] || {}).filter(([k, v]) =>
                                    (k.includes("Url") || k.includes("Files")) && v && !(Array.isArray(v) && v.length === 0)
                                ).map(([key, value]) => (
                                    <VerifyRow key={key}
                                        label={key.replace(/([A-Z])/g, " $1").trim()}
                                        value={value} section={activeSection} field={key}
                                        verification={verification} onVerify={handleVerifyField}
                                        isFile={true}
                                        isCorrectionInfo={application.status === "correction_submitted"}
                                    />
                                ))}
                                {Object.keys(application[activeSection] || {}).length === 0 && (
                                    <p style={{ color: "#94a3b8", textAlign: "center", padding: "32px 0", fontWeight: 600 }}>No data in this section.</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right: Actions Sidebar */}
                <div style={{ position: "sticky", top: 20 }}>
                    <div className="admin-glass-card" style={{ padding: 24 }}>
                        <h3 style={{ fontWeight: 800, color: "#0f172a", margin: "0 0 6px", fontSize: 16 }}>Final Decision</h3>
                        <p style={{ fontSize: 12, color: "#94a3b8", margin: "0 0 20px", fontWeight: 500 }}>
                            Save your verification marks, then approve or request changes.
                        </p>
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {/* Approve */}
                            <button
                                onClick={() => saveVerification("approved")}
                                disabled={saving}
                                title="Approve Application"
                                style={{
                                    width: "100%", padding: "14px 0",
                                    borderRadius: 12, border: "none", cursor: saving ? "not-allowed" : "pointer",
                                    background: "linear-gradient(135deg,#22c55e,#16a34a)",
                                    color: "#fff",
                                    fontWeight: 800, fontSize: 14,
                                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                                    boxShadow: saving ? "none" : "0 4px 16px rgba(34,197,94,0.3)",
                                    transition: "all 0.2s", opacity: saving ? 0.6 : 1,
                                }}>
                                <CheckCircle size={17} /> Approve Application
                            </button>

                            {/* Request Changes */}
                            <button onClick={() => saveVerification("rejected")}
                                disabled={saving}
                                title="Request Changes"
                                style={{
                                    width: "100%", padding: "14px 0",
                                    borderRadius: 12, border: "1.5px solid #fed7aa", cursor: saving ? "not-allowed" : "pointer",
                                    background: "#fff7ed", color: "#c2410c",
                                    fontWeight: 800, fontSize: 14,
                                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                                    transition: "all 0.2s", opacity: saving ? 0.6 : 1,
                                }}>
                                <AlertCircle size={17} /> Request Changes
                            </button>

                            {/* Reject */}
                            <button onClick={() => {
                                if (window.confirm("Permanently reject this application? This cannot be undone.")) saveVerification("declined");
                            }}
                                disabled={saving}
                                title="Reject Application"
                                style={{
                                    width: "100%", padding: "14px 0",
                                    borderRadius: 12, border: "1.5px solid #fecdd3", cursor: saving ? "not-allowed" : "pointer",
                                    background: "#fff1f2", color: "#9f1239",
                                    fontWeight: 800, fontSize: 14,
                                    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                                    transition: "all 0.2s", opacity: saving ? 0.6 : 1,
                                }}>
                                <XCircle size={17} /> Reject Application
                            </button>
                        </div>

                        {/* Verification Summary */}
                        <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid #f1f5f9" }}>
                            <p style={{ fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 12px" }}>
                                Verification Progress
                            </p>
                            {SECTIONS.map(sec => {
                                const secVerif = verification[sec.id] || {};
                                const total = Object.keys(application[sec.id] || {}).filter(k =>
                                    !k.includes("Url") && !k.includes("Files") && typeof application[sec.id][k] !== "object"
                                ).length;
                                const approved = Object.values(secVerif).filter(f => f.status === "approved").length;
                                const rejected = Object.values(secVerif).filter(f => f.status === "rejected").length;
                                const pct = total ? Math.round((approved / total) * 100) : 0;
                                return (
                                    <div key={sec.id} style={{ marginBottom: 10 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>{sec.label}</span>
                                            <div style={{ display: "flex", gap: 6 }}>
                                                {approved > 0 && <span style={{ fontSize: 11, color: "#166534", fontWeight: 700 }}>✓{approved}</span>}
                                                {rejected > 0 && <span style={{ fontSize: 11, color: "#9f1239", fontWeight: 700 }}>✗{rejected}</span>}
                                            </div>
                                        </div>
                                        <div style={{ height: 4, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                                            <div style={{ height: "100%", width: `${pct}%`, background: rejected > 0 ? "#f43f5e" : "#22c55e", borderRadius: 99, transition: "width 0.4s ease" }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function VerifyRow({ label, value, section, field, verification, onVerify, isFile = false, isCorrectionInfo = false }) {
    const status = verification[section]?.[field]?.status;
    const remark = verification[section]?.[field]?.remark;
    const [remarksOpen, setRemarksOpen] = useState(!!remark);
    const [localRemark, setLocalRemark] = useState(remark || "");
    const needsReview = isCorrectionInfo && status === "rejected";

    const bgColor = status === "rejected" ? (needsReview ? "#eff6ff" : "#fff1f2") :
        status === "approved" ? "#f0fdf4" : "#fff";
    const borderColor = status === "rejected" ? (needsReview ? "#bfdbfe" : "#fecdd3") :
        status === "approved" ? "#bbf7d0" : "#f1f5f9";

    return (
        <div style={{
            padding: "14px 16px", borderRadius: 12, border: `1.5px solid ${borderColor}`,
            background: bgColor, transition: "all 0.2s",
        }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "capitalize", letterSpacing: "0.04em", margin: "0 0 4px" }}>
                        {label}
                    </p>
                    {isFile ? (
                        Array.isArray(value) ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                {value.map((f, i) => (
                                    <a key={i} href={f.url} target="_blank" rel="noreferrer"
                                        style={{ display: "flex", alignItems: "center", gap: 6, color: "#6366f1", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                                        <FileText size={13} /> {f.name || `File ${i + 1}`}
                                    </a>
                                ))}
                            </div>
                        ) : (
                            <a href={value} target="_blank" rel="noreferrer"
                                style={{ display: "flex", alignItems: "center", gap: 6, color: "#6366f1", fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
                                <ExternalLink size={13} /> View Document
                            </a>
                        )
                    ) : (
                        <p style={{ fontWeight: 700, color: "#0f172a", margin: 0, fontSize: 14, wordBreak: "break-word" }}>
                            {(field === "mobile" || field === "parentContact") && value ? (value.toString().startsWith("+") ? value.toString() : `+91 ${value}`) : value?.toString() || "—"}
                        </p>
                    )}
                    {needsReview && (
                        <span style={{
                            display: "inline-block", marginTop: 4,
                            padding: "2px 8px", borderRadius: 99,
                            background: "#dbeafe", color: "#1d4ed8", fontSize: 10, fontWeight: 800,
                        }}>UPDATED</span>
                    )}
                </div>
                <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button onClick={() => onVerify(section, field, "approved", "")} title="Approve"
                        style={{
                            width: 30, height: 30, borderRadius: 8, border: "none", cursor: "pointer",
                            background: status === "approved" ? "linear-gradient(135deg,#22c55e,#16a34a)" : "#f0fdf4",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            transition: "all 0.18s",
                            boxShadow: status === "approved" ? "0 2px 8px rgba(34,197,94,0.3)" : "none",
                        }}>
                        <CheckCircle size={15} style={{ color: status === "approved" ? "#fff" : "#22c55e" }} />
                    </button>
                    <button onClick={() => { onVerify(section, field, "rejected", localRemark); setRemarksOpen(true); }} title="Reject"
                        style={{
                            width: 30, height: 30, borderRadius: 8, border: "none", cursor: "pointer",
                            background: status === "rejected" ? (needsReview ? "linear-gradient(135deg,#3b82f6,#2563eb)" : "linear-gradient(135deg,#f43f5e,#e11d48)") : "#fff1f2",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            transition: "all 0.18s",
                            boxShadow: status === "rejected" ? "0 2px 8px rgba(244,63,94,0.3)" : "none",
                        }}>
                        <XCircle size={15} style={{ color: status === "rejected" ? "#fff" : "#f43f5e" }} />
                    </button>
                </div>
            </div>
            {(remarksOpen || status === "rejected") && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${borderColor}` }}>
                    <textarea
                        className="admin-input"
                        placeholder="Add a remark or reason…"
                        rows={2}
                        value={localRemark}
                        onChange={e => {
                            setLocalRemark(e.target.value);
                            if (status === "rejected") onVerify(section, field, "rejected", e.target.value);
                        }}
                        style={{ resize: "vertical", minHeight: 56, fontSize: 13 }}
                    />
                    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
                        <button onClick={() => setRemarksOpen(false)} style={{
                            background: "none", border: "none", cursor: "pointer",
                            fontSize: 12, color: "#94a3b8", fontWeight: 600,
                        }}>Close</button>
                    </div>
                </div>
            )}
        </div>
    );
}
