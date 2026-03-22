import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
    Search, Filter, Trash2, UserPlus, ChevronRight,
    Mail, Phone, Briefcase, RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";

const apiBase = `http://${window.location.hostname}:8000`;

const STATUS_CFG = {
    approved: { label: "Active", bg: "#f0fdf4", color: "#166534", glow: "rgba(34,197,94,0.18)" },
    rejected: { label: "Correction", bg: "#fff1f2", color: "#9f1239", glow: "rgba(244,63,94,0.12)" },
    submitted: { label: "Pending", bg: "#fffbeb", color: "#92400e", glow: "rgba(245,158,11,0.12)" },
    draft: { label: "Draft", bg: "#f8fafc", color: "#475569", glow: "transparent" },
};

// Generate a stable gradient from a string
function nameGradient(name) {
    const colors = [
        ["#6366f1", "#8b5cf6"], ["#ec4899", "#f43f5e"],
        ["#14b8a6", "#06b6d4"], ["#f59e0b", "#f97316"],
        ["#8b5cf6", "#a855f7"], ["#22c55e", "#10b981"],
    ];
    const idx = (name || "X").charCodeAt(0) % colors.length;
    return `linear-gradient(135deg,${colors[idx][0]},${colors[idx][1]})`;
}

function SkeletonCard() {
    return (
        <div style={{ padding: 24, borderRadius: 24, border: "1px solid #f1f5f9", background: "#fff" }}>
            <div className="admin-skeleton" style={{ height: 70, width: 70, borderRadius: 20, margin: "0 auto 16px" }} />
            <div className="admin-skeleton" style={{ height: 16, width: "70%", margin: "0 auto 8px", borderRadius: 8 }} />
            <div className="admin-skeleton" style={{ height: 12, width: "50%", margin: "0 auto 16px", borderRadius: 6 }} />
            <div className="admin-skeleton" style={{ height: 12, width: "90%", margin: "0 auto 6px", borderRadius: 6 }} />
            <div className="admin-skeleton" style={{ height: 12, width: "75%", margin: "0 auto", borderRadius: 6 }} />
        </div>
    );
}

export default function FacultyManagement() {
    const { user } = useAuth();
    const [faculty, setFaculty] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const fetchFaculty = async () => {
        try {
            const res = await fetch(`${apiBase}/api/faculty-profiles/`, {
                headers: { Authorization: `Token ${user.token}` },
            });
            const data = await res.json();
            setFaculty(data);
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        fetchFaculty().then(() => setLoading(false));
    }, []);

    const filtered = faculty.filter(f => {
        const q = search.toLowerCase();
        const matchSearch = !q ||
            (f.full_name || "").toLowerCase().includes(q) ||
            (f.email || "").toLowerCase().includes(q);
        const matchStatus = statusFilter === "all" || f.status === statusFilter;
        return matchSearch && matchStatus;
    });

    return (
        <div style={{ maxWidth: 1200, margin: "0 auto", fontFamily: "Inter, sans-serif" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, gap: 16, flexWrap: "wrap" }}>
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: "-0.5px" }}>
                        Faculty Management
                    </h1>
                    <p style={{ fontSize: 14, color: "#64748b", margin: "4px 0 0", fontWeight: 500 }}>
                        Manage faculty members and their applications
                    </p>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => { setLoading(true); fetchFaculty().then(() => setLoading(false)); }} style={{
                        display: "flex", alignItems: "center", gap: 8,
                        padding: "10px 16px", borderRadius: 12, border: "1.5px solid #e2e8f0",
                        background: "#fff", fontSize: 13, fontWeight: 700, color: "#64748b", cursor: "pointer",
                    }}>
                        <RefreshCw size={15} />
                    </button>
                    <Link to="/admin/invite-faculty" className="admin-btn-primary">
                        <UserPlus size={16} /> Invite Faculty
                    </Link>
                </div>
            </div>

            {/* Stats */}
            <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
                {[
                    { label: "Total Faculty", val: faculty.length, bg: "#f8fafc", color: "#334155" },
                    { label: "Active", val: faculty.filter(f => f.status === "approved").length, bg: "#f0fdf4", color: "#166534" },
                    { label: "Pending Review", val: faculty.filter(f => f.status === "submitted").length, bg: "#fffbeb", color: "#92400e" },
                    { label: "In Draft", val: faculty.filter(f => f.status === "draft").length, bg: "#f8fafc", color: "#475569" },
                ].map(s => (
                    <div key={s.label} style={{
                        padding: "12px 20px", borderRadius: 14,
                        background: s.bg, border: `1.5px solid ${s.color}20`,
                    }}>
                        <div style={{ fontSize: 24, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.val}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: s.color, opacity: 0.7, marginTop: 4 }}>{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Search & Filter */}
            <div className="admin-glass-card" style={{ padding: "16px 24px", marginBottom: 20, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ position: "relative", flex: "1 1 240px" }}>
                    <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
                    <input value={search} onChange={e => setSearch(e.target.value)}
                        placeholder="Search by name or email…"
                        className="admin-input" style={{ paddingLeft: 42 }} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Filter size={15} style={{ color: "#94a3b8" }} />
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                        className="admin-input" style={{ width: 180 }}>
                        <option value="all">All Status</option>
                        <option value="approved">Active</option>
                        <option value="submitted">Pending Review</option>
                        <option value="draft">Draft</option>
                    </select>
                </div>
                <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, marginLeft: "auto" }}>
                    {filtered.length} faculty
                </span>
            </div>

            {/* Faculty Cards Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
                {loading ? [...Array(6)].map((_, i) => <SkeletonCard key={i} />) :
                    filtered.length === 0 ? (
                        <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                            <Briefcase size={40} style={{ margin: "0 auto 12px", display: "block", opacity: 0.4 }} />
                            <p style={{ fontWeight: 700, margin: 0 }}>No faculty found matching filters</p>
                        </div>
                    ) : filtered.map((f, idx) => {
                        const cfg = STATUS_CFG[f.status] || STATUS_CFG.draft;
                        return (
                            <FacultyCard key={f.id} faculty={f} cfg={cfg} idx={idx} />
                        );
                    })}
            </div>
        </div>
    );
}

function FacultyCard({ faculty: f, cfg, idx }) {
    const [hovered, setHovered] = useState(false);

    return (
        <div
            className="admin-card-enter"
            style={{
                padding: "24px", borderRadius: 24,
                background: "#fff",
                border: `1.5px solid ${hovered ? "#c7d2fe" : "#f1f5f9"}`,
                boxShadow: hovered ? `0 12px 40px ${cfg.glow}, 0 4px 16px rgba(99,102,241,0.12)` : "0 2px 8px rgba(0,0,0,0.04)",
                transition: "all 0.3s ease",
                transform: hovered ? "translateY(-4px)" : "none",
                position: "relative", overflow: "hidden",
                animationDelay: `${idx * 0.06}s`,
                cursor: "default",
            }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            {/* Status badge */}
            <div style={{ position: "absolute", top: 18, right: 18 }}>
                <span style={{
                    padding: "3px 10px", borderRadius: 9999, fontSize: 10, fontWeight: 800,
                    background: cfg.bg, color: cfg.color, textTransform: "uppercase", letterSpacing: "0.06em",
                }}>
                    {cfg.label}
                </span>
            </div>

            {/* Gradient background element */}
            {hovered && (
                <div style={{
                    position: "absolute", top: -40, right: -40,
                    width: 120, height: 120, borderRadius: "50%",
                    background: "radial-gradient(circle,rgba(99,102,241,0.08) 0%,transparent 70%)",
                    pointerEvents: "none",
                }} />
            )}

            {/* Avatar */}
            <div style={{ textAlign: "center", marginBottom: 20 }}>
                <div style={{
                    width: 72, height: 72, borderRadius: 20, margin: "0 auto",
                    background: nameGradient(f.full_name),
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 28, fontWeight: 900, color: "#fff",
                    boxShadow: hovered ? `0 8px 24px ${nameGradient(f.full_name).includes("#6366f1") ? "rgba(99,102,241,0.4)" : "rgba(236,72,153,0.3)"}` : "0 4px 12px rgba(0,0,0,0.12)",
                    transition: "all 0.3s ease",
                    transform: hovered ? "scale(1.08)" : "scale(1)",
                }}>
                    {(f.full_name || "F")[0]}
                </div>
                <h3 style={{ fontWeight: 900, fontSize: 16, color: "#0f172a", margin: "14px 0 4px", letterSpacing: "-0.3px" }}>
                    {f.full_name || "Faculty Member"}
                </h3>
                <div style={{
                    display: "inline-block", fontSize: 11, fontWeight: 800,
                    color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.08em",
                }}>
                    {f.application_no || "Probationary"}
                </div>
            </div>

            {/* Info */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {[
                    { icon: Mail, val: f.email, title: "Email" },
                    { icon: Phone, val: f.mobile || "Not provided", title: "Phone" },
                    { icon: Briefcase, val: "Faculty Member", title: "Role" },
                ].map(({ icon: Icon, val, title }) => (
                    <div key={title} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{
                            width: 28, height: 28, borderRadius: 8,
                            background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                            <Icon size={13} style={{ color: "#94a3b8" }} />
                        </div>
                        <span style={{ fontSize: 13, color: "#64748b", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{val}</span>
                    </div>
                ))}
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 8 }}>
                <Link to="/admin/faculty-applications" style={{
                    flex: 1, padding: "11px 0", borderRadius: 14,
                    background: hovered ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "#f8fafc",
                    color: hovered ? "#fff" : "#334155",
                    fontWeight: 700, fontSize: 13, textAlign: "center",
                    textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                    border: `1.5px solid ${hovered ? "transparent" : "#f1f5f9"}`,
                    transition: "all 0.25s",
                    boxShadow: hovered ? "0 4px 16px rgba(99,102,241,0.3)" : "none",
                }}>
                    View Details <ChevronRight size={14} />
                </Link>
                <button style={{
                    width: 40, height: 40, borderRadius: 12,
                    background: "#fff1f2", border: "1.5px solid #fecdd3",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer", transition: "all 0.2s",
                    color: "#f43f5e",
                }}
                    onMouseEnter={e => { e.currentTarget.style.background = "#f43f5e"; e.currentTarget.style.color = "#fff"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "#fff1f2"; e.currentTarget.style.color = "#f43f5e"; }}>
                    <Trash2 size={16} />
                </button>
            </div>
        </div>
    );
}
