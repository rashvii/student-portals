import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
    Users, Clock, CheckCircle, AlertTriangle,
    RefreshCcw, BookOpen, FileText, UserPlus,
    TrendingUp, BarChart2, Wifi, WifiOff, ArrowUpRight,
    Briefcase, Mail, FileSearch
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const STATUS_META = {
    submitted: { label: "New", color: "#6366f1", bg: "#eef2ff", text: "#4338ca" },
    under_review: { label: "Under Review", color: "#f59e0b", bg: "#fffbeb", text: "#b45309" },
    approved: { label: "Approved", color: "#10b981", bg: "#ecfdf5", text: "#065f46" },
    rejected: { label: "Correction Needed", color: "#ef4444", bg: "#fef2f2", text: "#991b1b" },
    correction_submitted: { label: "Pending Review", color: "#8b5cf6", bg: "#f5f3ff", text: "#5b21b6" },
    resubmitted: { label: "Resubmitted", color: "#0ea5e9", bg: "#e0f2fe", text: "#0369a1" },
    declined: { label: "Declined", color: "#6b7280", bg: "#f9fafb", text: "#374151" },
    draft: { label: "Draft", color: "#d1d5db", bg: "#f3f4f6", text: "#6b7280" },
};

function StatusPill({ status }) {
    const meta = STATUS_META[status] || STATUS_META.draft;
    return (
        <span
            style={{ background: meta.bg, color: meta.text, border: `1px solid ${meta.color}22` }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
        >
            <span
                style={{ background: meta.color }}
                className="w-1.5 h-1.5 rounded-full animate-pulse"
            />
            {meta.label}
        </span>
    );
}

function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

/* ─── tiny SVG donut ─────────────────────────────────────────────────── */
function Donut({ segments, size = 88, stroke = 14 }) {
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const total = segments.reduce((s, x) => s + x.val, 0) || 1;
    let offset = 0;
    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
            {segments.map((seg, i) => {
                const pct = seg.val / total;
                const dash = pct * circ;
                const el = (
                    <circle
                        key={i}
                        cx={size / 2} cy={size / 2} r={r}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={stroke}
                        strokeDasharray={`${dash} ${circ - dash}`}
                        strokeDashoffset={-offset * circ}
                        strokeLinecap="round"
                        style={{ transition: "stroke-dasharray 0.9s ease" }}
                    />
                );
                offset += pct;
                return el;
            })}
        </svg>
    );
}

/* ─── stat card ──────────────────────────────────────────────────────── */
function StatCard({ title, value, sub, icon: Icon, accent, pct }) {
    return (
        <div style={{
            background: "#fff",
            borderRadius: 20,
            border: `1px solid ${accent}22`,
            padding: "22px 24px",
            position: "relative",
            overflow: "hidden",
            boxShadow: `0 4px 28px ${accent}18`,
            transition: "transform 0.2s, box-shadow 0.2s",
        }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 10px 36px ${accent}28`; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = `0 4px 28px ${accent}18`; }}
        >
            {/* accent blob */}
            <div style={{
                position: "absolute", top: -32, right: -32, width: 96, height: 96,
                borderRadius: "50%", background: accent, opacity: 0.12, filter: "blur(8px)",
                pointerEvents: "none",
            }} />

            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", position: "relative" }}>
                <div>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                        {title}
                    </p>
                    <p style={{ fontSize: 38, fontWeight: 900, color: "#0f172a", lineHeight: 1, letterSpacing: "-1px", fontVariantNumeric: "tabular-nums" }}>
                        {value ?? "—"}
                    </p>
                    <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 6 }}>{sub}</p>
                </div>
                <div style={{
                    width: 46, height: 46, borderRadius: 14,
                    background: `linear-gradient(135deg, ${accent}22 0%, ${accent}08 100%)`,
                    border: `1px solid ${accent}33`,
                    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}>
                    <Icon style={{ width: 22, height: 22, color: accent }} />
                </div>
            </div>

            {/* progress bar */}
            <div style={{ marginTop: 18, height: 4, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                <div style={{
                    height: "100%", borderRadius: 99, background: accent,
                    width: `${Math.min(100, pct || 0)}%`,
                    transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)",
                    boxShadow: `0 0 8px ${accent}66`,
                }} />
            </div>
        </div>
    );
}

/* ─── course bar ─────────────────────────────────────────────────────── */
const COURSE_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

function CourseBar({ data, total }) {
    // Debug log for visibility (user can check browser console)
    // console.log("CourseBar Data:", data, "Total:", total);

    if (!Array.isArray(data) || data.length === 0) return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 120, color: "#cbd5e1", gap: 8 }}>
            <BarChart2 style={{ width: 28, height: 28, opacity: 0.4 }} />
            <span style={{ fontSize: 13, textAlign: "center" }}>
                No applications submitted yet<br />
                <small style={{ fontSize: 10, opacity: 0.7 }}>(Drafts are excluded)</small>
            </span>
        </div>
    );

    // Ensure we have a valid total for percentage calculation
    const effectiveTotal = total || data.reduce((sum, d) => sum + (Number(d.count) || 0), 0) || 1;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {data.map((item, i) => {
                const count = Number(item.count) || 0;
                const pct = Math.round((count / effectiveTotal) * 100);
                const color = COURSE_COLORS[i % COURSE_COLORS.length];

                return (
                    <div key={item.course || i}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 600, color: "#334155", maxWidth: "65%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {item.course || "General"}
                            </span>
                            <span style={{ fontSize: 12, color: "#64748b", fontVariantNumeric: "tabular-nums" }}>
                                {count} <span style={{ color: "#94a3b8" }}>({pct}%)</span>
                            </span>
                        </div>
                        <div style={{ height: 8, background: "#f1f5f9", borderRadius: 99, overflow: "hidden" }}>
                            <div style={{
                                height: "100%", borderRadius: 99, background: color,
                                width: `${Math.max(pct, count > 0 ? 1 : 0)}%`, // Ensure at least 1% visible if count > 0
                                transition: "width 1s cubic-bezier(0.4, 0, 0.2, 1)",
                                boxShadow: `0 0 6px ${color}44`,
                            }} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/* ─── main component ─────────────────────────────────────────────────── */
export default function AdminDashboard() {
    const { user, logout } = useAuth();
    const token = user?.token;
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [apiError, setApiError] = useState(null);
    const [activeTab, setActiveTab] = useState('students');

    const fetchStats = useCallback(async (manual = false) => {
        if (manual) setIsRefreshing(true);
        const apiHost = window.location.hostname;
        const apiBase = `http://${apiHost}:8000`;

        try {
            const res = await fetch(`${apiBase}/api/dashboard-stats/`, {
                headers: { Authorization: `Token ${token}` },
            });
            if (res.ok) {
                const data = await res.json();
                setStats(data);
                setLastUpdated(new Date());
                setApiError(null);
            } else if (res.status === 401) {
                // Handle expired/invalid token by logging out
                console.warn("Session expired or token invalid. Logging out.");
                logout();
            } else {
                const errData = await res.json().catch(() => ({}));
                setApiError(errData.detail || `Server error: ${res.status}`);
            }
        } catch (err) {
            console.error("Dashboard fetch error:", err);
            setApiError("Connection failed. Is the backend server running?");
        } finally {
            setLoading(false);
            if (manual) setIsRefreshing(false);
        }
    }, [token, logout]);

    useEffect(() => {
        fetchStats();
        // High-frequency polling (5s) for "True Real-Time" feel
        const id = setInterval(() => fetchStats(), 5000);

        // Refresh immediately when user returns to this tab
        const onFocus = () => fetchStats();
        window.addEventListener("focus", onFocus);

        return () => {
            clearInterval(id);
            window.removeEventListener("focus", onFocus);
        };
    }, [fetchStats]);

    /* ── derived ── */
    const isFac = activeTab === 'faculty';
    const total = isFac ? (stats?.faculty?.total ?? 0) : (stats?.total_applications ?? 0);
    const approvalRate = total > 0 ? Math.round(((isFac ? stats?.faculty?.approved : stats?.approved) ?? 0) / total) * 100 : 0;

    const statCards = [
        { 
            title: isFac ? "Total Faculty" : "Total Students", 
            value: total, 
            sub: `+${(isFac ? stats?.faculty?.new_today : stats?.new_today) ?? 0} today`, 
            icon: isFac ? Briefcase : Users, 
            accent: isFac ? "#8b5cf6" : "#6366f1", 
            pct: 100 
        },
        { title: "Active Students", value: stats?.active_students, sub: `${stats?.student_pending ?? 0} app. pending`, icon: UserPlus, accent: "#10b981", pct: (stats?.total_applications ?? 0) > 0 ? ((stats?.active_students ?? 0) / (stats?.total_applications || 1)) * 100 : 0 },
        { title: "Active Faculty", value: stats?.active_faculty, sub: `${stats?.faculty_pending ?? 0} app. pending`, icon: Briefcase, accent: "#8b5cf6", pct: (stats?.faculty?.total ?? 0) > 0 ? ((stats?.active_faculty ?? 0) / (stats?.faculty?.total || 1)) * 100 : 0 },
        { title: "Correction Needed", value: stats?.rejected, sub: `${stats?.correction_submitted ?? 0} resubmitted`, icon: AlertTriangle, accent: "#ef4444", pct: (stats?.total_applications ?? 0) > 0 ? ((stats?.rejected ?? 0) / (stats?.total_applications || 1)) * 100 : 0 },
    ];

    const donutSegs = isFac ? [
        { label: "Submitted", val: stats?.faculty?.submitted ?? 0, color: "#6366f1" },
        { label: "Under Review", val: stats?.faculty?.under_review ?? 0, color: "#f59e0b" },
        { label: "Resubmitted", val: stats?.faculty?.resubmitted ?? 0, color: "#8b5cf6" },
        { label: "Approved", val: stats?.faculty?.approved ?? 0, color: "#10b981" },
        { label: "Correction Needed", val: stats?.faculty?.rejected ?? 0, color: "#ef4444" },
    ] : [
        { label: "Submitted", val: stats?.submitted ?? 0, color: "#6366f1" },
        { label: "Under Review", val: stats?.under_review ?? 0, color: "#f59e0b" },
        { label: "Corrections In", val: stats?.correction_submitted ?? 0, color: "#8b5cf6" },
        { label: "Approved", val: stats?.approved ?? 0, color: "#10b981" },
        { label: "Correction Needed", val: stats?.rejected ?? 0, color: "#ef4444" },
        { label: "Declined", val: stats?.declined ?? 0, color: "#64748b" },
    ];

    const quickActions = [
        { to: "/admin/applications", label: "Student Applications", desc: `${stats?.student_pending ?? 0} pending`, icon: FileText, accent: "#6366f1" },
        { to: "/admin/faculty-applications", label: "Faculty Applications", desc: `${stats?.faculty_pending ?? 0} new apps`, icon: Briefcase, accent: "#8b5cf6" },
        { to: "/admin/invitations", label: "Invite Students", desc: "Batch student invites", icon: UserPlus, accent: "#10b981" },
        { to: "/admin/invite-faculty", label: "Invite Faculty", desc: "Send faculty invites", icon: Mail, accent: "#f59e0b" },
    ];

    /* ── loading ── */
    if (loading) return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 16 }}>
            <div style={{ position: "relative", width: 56, height: 56 }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "4px solid #e0e7ff" }} />
                <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "4px solid transparent", borderTopColor: "#6366f1", animation: "spin 0.9s linear infinite" }} />
            </div>
            <p style={{ color: "#94a3b8", fontSize: 14 }}>Loading dashboard…</p>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );

    return (
        <div style={{ fontFamily: "'Inter', system-ui, sans-serif", maxWidth: 1280, margin: "0 auto" }}>

            {/* ── Header ────────────────────────────────────────────────────── */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 32 }}>
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <h1 style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", letterSpacing: "-0.5px", margin: 0 }}>
                            Overview
                        </h1>
                        {!apiError && (
                            <div
                                title="Live Connection"
                                style={{
                                    display: "flex", alignItems: "center", gap: 5,
                                    background: "#ecfdf5", padding: "4px 10px",
                                    borderRadius: 99, border: "1px solid #10b98122",
                                    marginTop: 4
                                }}
                            >
                                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981" }} className="animate-pulse" />
                                <span style={{ fontSize: 10, fontWeight: 800, color: "#059669", textTransform: "uppercase", letterSpacing: "0.05em" }}>Live</span>
                            </div>
                        )}
                    </div>
                    <p style={{ fontSize: 13, color: apiError ? "#ef4444" : "#94a3b8", marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                        {apiError ? (
                            <>
                                <AlertTriangle style={{ width: 14, height: 14 }} />
                                {apiError}
                            </>
                        ) : lastUpdated ? (
                            `Synced at ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                        ) : (
                            "Connecting to server…"
                        )}
                    </p>
                </div>

                {/* Status Summary row */}
                {!loading && stats && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "8px 12px", background: "#f8fafc", borderRadius: 12, border: "1px solid #f1f5f9" }}>
                        <div style={{ display: "flex", background: "#e2e8f0", padding: 2, borderRadius: 8, marginRight: 8 }}>
                            {['students', 'faculty'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    style={{
                                        padding: "4px 10px",
                                        borderRadius: 6,
                                        border: "none",
                                        fontSize: 11,
                                        fontWeight: 700,
                                        textTransform: "uppercase",
                                        cursor: "pointer",
                                        background: activeTab === tab ? "#fff" : "transparent",
                                        color: activeTab === tab ? "#0f172a" : "#64748b",
                                        boxShadow: activeTab === tab ? "0 1px 3px rgba(0,0,0,0.1)" : "none"
                                    }}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>
                        {[
                            { label: "Submitted", val: isFac ? (stats?.faculty?.submitted ?? 0) : (stats?.submitted ?? 0), bg: "#eef2ff", text: "#4338ca" },
                            { label: "Under Review", val: isFac ? (stats?.faculty?.under_review ?? 0) : (stats?.under_review ?? 0), bg: "#fffbeb", text: "#b45309" },
                            { label: "Approved", val: isFac ? (stats?.faculty?.approved ?? 0) : (stats?.approved ?? 0), bg: "#ecfdf5", text: "#065f46" },
                            { label: "Correction Needed", val: isFac ? (stats?.faculty?.rejected ?? 0) : (stats?.rejected ?? 0), bg: "#fef2f2", text: "#991b1b" },
                        ].map(b => (
                            <div key={b.label} style={{ background: b.bg, color: b.text }} className="px-3 py-1.5 rounded-lg text-xs font-bold leading-none flex items-center gap-2">
                                <span style={{ opacity: 0.7 }}>{b.label}:</span>
                                <span style={{ fontSize: 14 }}>{b.val}</span>
                            </div>
                        ))}
                        <div style={{ background: "#f1f5f9", color: "#475569" }} className="px-3 py-1.5 rounded-lg text-xs font-bold leading-none flex items-center gap-2 ml-auto">
                            <span style={{ opacity: 0.7 }}>Total {isFac ? "Faculty" : "Students"}:</span>
                            <span style={{ fontSize: 14 }}>{total}</span>
                        </div>
                    </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {/* refresh */}
                    <button
                        onClick={() => fetchStats(true)}
                        disabled={isRefreshing}
                        style={{
                            display: "flex", alignItems: "center", gap: 7,
                            padding: "8px 18px", borderRadius: 12,
                            border: "1px solid #e2e8f0", background: "#fff",
                            fontSize: 13, fontWeight: 600, color: "#475569",
                            cursor: "pointer", transition: "all 0.2s",
                            boxShadow: "0 1px 6px #0001",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "#6366f1"; e.currentTarget.style.color = "#6366f1"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.color = "#475569"; }}
                    >
                        <RefreshCcw style={{ width: 14, height: 14, animation: isRefreshing ? "spin 0.9s linear infinite" : "none" }} />
                        {isRefreshing ? "Syncing…" : "Refresh"}
                    </button>

                    {/* primary CTA */}
                    <Link
                        to="/admin/applications"
                        style={{
                            display: "flex", alignItems: "center", gap: 7,
                            padding: "8px 18px", borderRadius: 12,
                            background: "linear-gradient(135deg, #6366f1, #4f46e5)",
                            fontSize: 13, fontWeight: 700, color: "#fff",
                            textDecoration: "none", boxShadow: "0 4px 14px #6366f155",
                            transition: "box-shadow 0.2s",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 8px 24px #6366f177"; }}
                        onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 4px 14px #6366f155"; }}
                    >
                        <FileText style={{ width: 14, height: 14 }} />
                        Applications
                    </Link>
                </div>
            </div>

            {/* ── Stat Cards ────────────────────────────────────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 20, marginBottom: 28 }}>
                {statCards.map((c, i) => <StatCard key={i} {...c} />)}
            </div>

            {/* ── Row 2 ─────────────────────────────────────────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, marginBottom: 28 }}>

                {/* Status Distribution ── donut */}
                <div style={cardStyle}>
                    <SectionHeader title="Status Distribution" sub="All applications" icon={<TrendingUp style={{ width: 16, height: 16, color: "#8b5cf6" }} />} accent="#8b5cf6" />
                    <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 4 }}>
                        <div style={{ position: "relative", flexShrink: 0 }}>
                            <Donut segments={donutSegs} />
                            <div style={{
                                position: "absolute", inset: 0, display: "flex",
                                flexDirection: "column", alignItems: "center", justifyContent: "center",
                            }}>
                                <span style={{ fontSize: 20, fontWeight: 900, color: "#0f172a", lineHeight: 1 }}>{total}</span>
                                <span style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>total</span>
                            </div>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
                            {donutSegs.map(s => (
                                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
                                    <span style={{ fontSize: 11.5, color: "#475569", flex: 1 }}>{s.label}</span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", fontVariantNumeric: "tabular-nums" }}>{s.val}</span>
                                </div>
                            ))}
                            <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 8, display: "flex", justifyContent: "space-between" }}>
                                <span style={{ fontSize: 11.5, color: "#64748b" }}>Approval rate</span>
                                <span style={{ fontSize: 12, fontWeight: 800, color: "#10b981" }}>{approvalRate}%</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Course Breakdown */}
                <div style={cardStyle}>
                    <SectionHeader title="Course Breakdown" sub="Applications per course" icon={<BarChart2 style={{ width: 16, height: 16, color: "#6366f1" }} />} accent="#6366f1" />
                    <div style={{ marginTop: 4 }}>
                        <CourseBar data={stats?.course_breakdown} total={total} />
                    </div>
                </div>

                {/* Quick Actions */}
                <div style={cardStyle}>
                    <SectionHeader title="Quick Actions" sub="Common tasks" icon={<ArrowUpRight style={{ width: 16, height: 16, color: "#f59e0b" }} />} accent="#f59e0b" />
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                        {quickActions.map((a, i) => {
                            const Icon = a.icon;
                            return (
                                <Link
                                    key={i}
                                    to={a.to}
                                    style={{
                                        display: "flex", alignItems: "center", gap: 12,
                                        padding: "10px 12px", borderRadius: 12,
                                        border: "1px solid transparent", textDecoration: "none",
                                        transition: "all 0.18s",
                                    }}
                                    onMouseEnter={e => {
                                        e.currentTarget.style.background = `${a.accent}09`;
                                        e.currentTarget.style.borderColor = `${a.accent}30`;
                                    }}
                                    onMouseLeave={e => {
                                        e.currentTarget.style.background = "";
                                        e.currentTarget.style.borderColor = "transparent";
                                    }}
                                >
                                    <div style={{
                                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                                        background: `${a.accent}15`,
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                    }}>
                                        <Icon style={{ width: 16, height: 16, color: a.accent }} />
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ fontSize: 13, fontWeight: 700, color: "#1e293b", margin: 0 }}>{a.label}</p>
                                        <p style={{ fontSize: 11.5, color: "#94a3b8", margin: 0 }}>{a.desc}</p>
                                    </div>
                                    <ArrowUpRight style={{ width: 14, height: 14, color: "#cbd5e1" }} />
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ── Tabs for Student and Faculty Details ── */}
            <div style={{
                background: "#fff",
                borderRadius: 24,
                border: "1px solid #f1f5f9",
                padding: "24px",
                marginBottom: 28,
                boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
            }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                    <SectionHeader
                        title="Application Tracking"
                        sub="Real-time status of all applicants"
                        icon={<FileSearch style={{ width: 16, height: 16, color: "#6366f1" }} />}
                        accent="#6366f1"
                    />

                    {/* Removed duplicate Tab Switcher from here because it's now in the stats summary bar */}
                </div>

                {activeTab === 'students' ? (
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Student Application</th>
                                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Course/Branch</th>
                                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Status</th>
                                    <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Last Update</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(stats?.recent_students || []).length > 0 ? (
                                    stats.recent_students.map((app) => (
                                        <tr key={app.id} style={{ borderBottom: "1px solid #f8fafc" }} className="hover:bg-slate-50/50 transition-colors">
                                            <td style={{ padding: "14px 16px" }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "#eef2ff", color: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>
                                                        {app.full_name ? app.full_name[0] : 'S'}
                                                    </div>
                                                    <div>
                                                        <p style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", margin: 0 }}>{app.full_name}</p>
                                                        <p style={{ fontSize: 11, color: "#94a3b8", margin: 0 }}>ID: {String(app.id).slice(0, 8)}...</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: "14px 16px" }}>
                                                <p style={{ fontSize: 13, color: "#334155", fontWeight: 600, margin: 0 }}>{app.course}</p>
                                                <p style={{ fontSize: 11, color: "#94a3b8", margin: 0 }}>{app.branch}</p>
                                            </td>
                                            <td style={{ padding: "14px 16px" }}>
                                                <StatusPill status={app.status} />
                                            </td>
                                            <td style={{ padding: "14px 16px", textAlign: "right" }}>
                                                <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>{timeAgo(app.updated_at)}</p>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" style={{ textAlign: "center", padding: "40px", color: "#94a3b8", fontSize: 14 }}>
                                            No recent student applications
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                        <div style={{ marginTop: 20, textAlign: "center" }}>
                            <Link to="/admin/applications" style={{ fontSize: 13, fontWeight: 700, color: "#6366f1", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
                                View All Students <ArrowUpRight size={14} />
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Faculty Application</th>
                                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Contact Info</th>
                                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Status</th>
                                    <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 11, color: "#94a3b8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Application No</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(stats?.recent_faculty || []).length > 0 ? (
                                    stats.recent_faculty.map((fac) => (
                                        <tr key={fac.id} style={{ borderBottom: "1px solid #f8fafc" }} className="hover:bg-slate-50/50 transition-colors">
                                            <td style={{ padding: "14px 16px" }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "#f5f3ff", color: "#8b5cf6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>
                                                        {fac.full_name ? fac.full_name[0] : 'F'}
                                                    </div>
                                                    <div>
                                                        <p style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", margin: 0 }}>{fac.full_name}</p>
                                                        <p style={{ fontSize: 11, color: "#94a3b8", margin: 0 }}>Joined {new Date(fac.created_at).toLocaleDateString()}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ padding: "14px 16px" }}>
                                                <p style={{ fontSize: 13, color: "#334155", fontWeight: 600, margin: 0 }}>{fac.email}</p>
                                                <p style={{ fontSize: 11, color: "#94a3b8", margin: 0 }}>{fac.mobile}</p>
                                            </td>
                                            <td style={{ padding: "14px 16px" }}>
                                                <StatusPill status={fac.status} />
                                            </td>
                                            <td style={{ padding: "14px 16px", textAlign: "right" }}>
                                                <span style={{ fontSize: 12, color: "#6366f1", fontWeight: 700, background: "#eef2ff", padding: "4px 8px", borderRadius: 6 }}>
                                                    {fac.application_no || 'PENDING'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" style={{ textAlign: "center", padding: "40px", color: "#94a3b8", fontSize: 14 }}>
                                            No recent faculty applicants
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                        <div style={{ marginTop: 20, textAlign: "center" }}>
                            <Link to="/admin/faculty-applications" style={{ fontSize: 13, fontWeight: 700, color: "#8b5cf6", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
                                View Faculty Dashboard <ArrowUpRight size={14} />
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Today's summary banner ────────────────────────────────────── */}
            <div style={{
                borderRadius: 20, overflow: "hidden",
                background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #6366f1 100%)",
                padding: "24px 32px",
                display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16,
                boxShadow: "0 8px 32px #6366f144",
                position: "relative",
            }}>
                {/* background circles */}
                <div style={{ position: "absolute", top: -40, right: 60, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.07)", pointerEvents: "none" }} />
                <div style={{ position: "absolute", bottom: -30, right: -20, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.05)", pointerEvents: "none" }} />

                <div style={{ display: "flex", gap: 32, position: "relative" }}>
                    {/* Students */}
                    <div>
                        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>
                            New Students
                        </p>
                        <p style={{ color: "#fff", fontSize: 44, fontWeight: 900, lineHeight: 1, letterSpacing: "-2px", fontVariantNumeric: "tabular-nums" }}>
                            {stats?.new_today ?? 0}
                        </p>
                        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, marginTop: 6 }}>
                            registered today
                        </p>
                    </div>

                    {/* Divider */}
                    <div style={{ width: 1, background: "rgba(255,255,255,0.2)", margin: "8px 0" }} />

                    {/* Faculty */}
                    <div>
                        <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>
                            New Faculty
                        </p>
                        <p style={{ color: "#fff", fontSize: 44, fontWeight: 900, lineHeight: 1, letterSpacing: "-2px", fontVariantNumeric: "tabular-nums" }}>
                            {stats?.faculty?.new_today ?? 0}
                        </p>
                        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, marginTop: 6 }}>
                            registered today
                        </p>
                    </div>
                </div>

                <div style={{ display: "flex", gap: 16, position: "relative" }}>
                    {[
                        { label: "Total Students", val: stats?.total_applications ?? 0, color: "#818cf8" },
                        { label: "Total Faculty", val: stats?.faculty?.total ?? 0, color: "#c084fc" },
                        { label: "Approved (All)", val: (stats?.approved ?? 0) + (stats?.faculty?.approved ?? 0), color: "#6ee7b7" },
                        { label: "Pending (All)", val: (stats?.pending ?? 0) + (stats?.faculty?.pending ?? 0), color: "#fcd34d" },
                    ].map(s => (
                        <div key={s.label} style={{
                            background: "rgba(255,255,255,0.12)", backdropFilter: "blur(8px)",
                            borderRadius: 14, padding: "14px 20px", textAlign: "center",
                            border: "1px solid rgba(255,255,255,0.15)",
                        }}>
                            <p style={{ fontSize: 22, fontWeight: 900, color: "#fff", letterSpacing: "-0.5px", margin: 0, fontVariantNumeric: "tabular-nums" }}>{s.val}</p>
                            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.65)", marginTop: 4, fontWeight: 600 }}>{s.label}</p>
                        </div>
                    ))}
                </div>
            </div>

            <style>{`
        @keyframes spin  { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.85)} }
      `}</style>
        </div>
    );
}

/* ─── shared helpers ─────────────────────────────────────────────────── */
const cardStyle = {
    background: "#fff",
    borderRadius: 20,
    border: "1px solid #f1f5f9",
    padding: "22px 24px",
    boxShadow: "0 2px 16px rgba(0,0,0,0.04)",
    display: "flex",
    flexDirection: "column",
    gap: 16,
};

function SectionHeader({ title, sub, icon, accent }) {
    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
                <h2 style={{ fontSize: 14.5, fontWeight: 800, color: "#0f172a", margin: 0 }}>{title}</h2>
                <p style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 2 }}>{sub}</p>
            </div>
            <div style={{
                width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                background: `${accent}12`, border: `1px solid ${accent}22`,
                display: "flex", alignItems: "center", justifyContent: "center",
            }}>
                {icon}
            </div>
        </div>
    );
}
