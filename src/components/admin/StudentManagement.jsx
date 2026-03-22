import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
    Users, Search, Filter, Trash2, UserPlus,
    XCircle, ChevronRight, User as UserIcon, RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";

const apiBase = `http://${window.location.hostname}:8000`;

const STATUS_CFG = {
    approved: { label: "Active", bg: "#f0fdf4", color: "#166534", dot: "#22c55e" },
    rejected: { label: "Correction", bg: "#fff1f2", color: "#9f1239", dot: "#f43f5e" },
    submitted: { label: "Pending", bg: "#fffbeb", color: "#92400e", dot: "#f59e0b" },
    default: { label: "Draft", bg: "#f8fafc", color: "#475569", dot: "#94a3b8" },
};

function StatusPill({ status }) {
    const cfg = STATUS_CFG[status] || STATUS_CFG.default;
    return (
        <span style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "4px 10px", borderRadius: 9999,
            background: cfg.bg, color: cfg.color,
            fontSize: 11, fontWeight: 700, border: `1px solid ${cfg.dot}30`,
        }}>
            <span style={{
                width: 6, height: 6, background: cfg.dot, borderRadius: "50%", flexShrink: 0,
                animation: status === "approved" ? "liveBlink 2s ease-in-out infinite" : "none"
            }} />
            {cfg.label}
        </span>
    );
}

function SkeletonRow() {
    return (
        <tr>
            {[200, 160, 80, 100, 120, 70].map((w, i) => (
                <td key={i} style={{ padding: "16px 20px" }}>
                    <div className="admin-skeleton" style={{ height: 14, width: w, borderRadius: 6 }} />
                </td>
            ))}
        </tr>
    );
}

export default function StudentManagement() {
    const { user } = useAuth();
    const [students, setStudents] = useState([]);
    const [facultyList, setFacultyList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [assignModal, setAssignModal] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchStudents = async () => {
        try {
            const res = await fetch(`${apiBase}/api/applications/`, {
                headers: { Authorization: `Token ${user.token}` },
            });
            const data = await res.json();
            setStudents(data);
            setLastUpdated(new Date());
        } catch (e) { console.error(e); }
    };

    const fetchFaculty = async () => {
        try {
            const res = await fetch(`${apiBase}/api/faculty-profiles/`, {
                headers: { Authorization: `Token ${user.token}` },
            });
            const data = await res.json();
            setFacultyList(data.filter(f => f.status === "approved"));
        } catch (e) { console.error(e); }
    };

    useEffect(() => {
        Promise.all([fetchStudents(), fetchFaculty()]).then(() => setLoading(false));
        const interval = setInterval(fetchStudents, 10000);
        return () => clearInterval(interval);
    }, []);

    const handleAssignMentor = async (facultyId) => {
        if (!assignModal) return;
        try {
            const res = await fetch(`${apiBase}/api/applications/${assignModal.id}/`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Token ${user.token}` },
                body: JSON.stringify({ mentor: facultyId }),
            });
            if (res.ok) { setAssignModal(null); fetchStudents(); }
        } catch (e) { console.error(e); }
    };

    const filtered = students.filter(s => {
        const q = search.toLowerCase();
        const matchSearch = !q ||
            (s.full_name || "").toLowerCase().includes(q) ||
            (s.email || "").toLowerCase().includes(q);
        const matchStatus = statusFilter === "all" || s.status === statusFilter;
        return matchSearch && matchStatus;
    });

    return (
        <div style={{ maxWidth: 1200, margin: "0 auto", fontFamily: "Inter, sans-serif" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, gap: 16, flexWrap: "wrap" }}>
                <div>
                    <h1 style={{ fontSize: 28, fontWeight: 900, color: "#0f172a", margin: 0, letterSpacing: "-0.5px" }}>
                        Student Management
                    </h1>
                    <p style={{ fontSize: 14, color: "#64748b", margin: "4px 0 0", fontWeight: 500 }}>
                        Manage student records and mentor assignments
                        {lastUpdated && ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                    </p>
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={fetchStudents} style={{
                        display: "flex", alignItems: "center", gap: 8,
                        padding: "10px 18px", borderRadius: 12, border: "1.5px solid #e2e8f0",
                        background: "#fff", fontSize: 13, fontWeight: 700, color: "#64748b", cursor: "pointer",
                    }}>
                        <RefreshCw size={15} />
                    </button>
                    <Link to="/admin/invitations" className="admin-btn-primary">
                        <UserPlus size={16} /> Invite Student
                    </Link>
                </div>
            </div>

            {/* Stats Row */}
            <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
                {[
                    { label: "Total Students", val: students.length, bg: "#f8fafc", color: "#334155" },
                    { label: "Active", val: students.filter(s => s.status === "approved").length, bg: "#f0fdf4", color: "#166534" },
                    { label: "Pending Review", val: students.filter(s => s.status === "submitted").length, bg: "#fffbeb", color: "#92400e" },
                    { label: "With Mentor", val: students.filter(s => s.mentor).length, bg: "#eef2ff", color: "#4338ca" },
                ].map(s => (
                    <div key={s.label} style={{
                        padding: "12px 20px", borderRadius: 14,
                        background: s.bg, border: `1.5px solid ${s.color}20`,
                        display: "flex", flexDirection: "column", gap: 4,
                    }}>
                        <span style={{ fontSize: 24, fontWeight: 900, color: s.color, lineHeight: 1 }}>{s.val}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: s.color, opacity: 0.7 }}>{s.label}</span>
                    </div>
                ))}
            </div>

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
                            <option value="rejected">Correction Needed</option>
                        </select>
                    </div>
                    <span style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, marginLeft: "auto" }}>
                        {filtered.length} students
                    </span>
                </div>

                {/* Table */}
                <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                            <tr style={{ background: "rgba(248,250,252,0.8)" }}>
                                {["Student", "Course & Branch", "Status", "Mentor", "Actions"].map(col => (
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
                                    <tr><td colSpan={5} style={{ padding: "52px 20px", textAlign: "center" }}>
                                        <Users size={40} style={{ margin: "0 auto 12px", display: "block", color: "#e2e8f0" }} />
                                        <p style={{ fontWeight: 700, color: "#94a3b8", margin: 0 }}>No students found</p>
                                    </td></tr>
                                ) : filtered.map((student, idx) => (
                                    <tr key={student.id} className="admin-table-row admin-card-enter"
                                        style={{ borderBottom: "1px solid #f8fafc", animationDelay: `${idx * 0.035}s` }}>
                                        <td style={{ padding: "14px 20px" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                                <div style={{
                                                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                                                    background: `linear-gradient(135deg,${["#6366f1", "#8b5cf6", "#ec4899", "#14b8a6", "#f59e0b"][idx % 5]},${["#8b5cf6", "#ec4899", "#14b8a6", "#6366f1", "#8b5cf6"][idx % 5]})`,
                                                    display: "flex", alignItems: "center", justifyContent: "center",
                                                    fontSize: 15, fontWeight: 900, color: "#fff",
                                                }}>
                                                    {(student.full_name || "S")[0]}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>{student.full_name || "Applicant"}</div>
                                                    <div style={{ fontSize: 12, color: "#94a3b8", fontWeight: 500 }}>{student.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: "14px 20px" }}>
                                            <div style={{ fontWeight: 700, color: "#334155", fontSize: 13 }}>{student.admission?.course || "—"}</div>
                                            <div style={{ fontSize: 12, color: "#94a3b8" }}>{student.admission?.branch || "General"}</div>
                                        </td>
                                        <td style={{ padding: "14px 20px" }}>
                                            <StatusPill status={student.status} />
                                        </td>
                                        <td style={{ padding: "14px 20px" }}>
                                            {student.mentor ? (
                                                <button onClick={() => setAssignModal(student)} style={{
                                                    display: "flex", alignItems: "center", gap: 8,
                                                    background: "#eef2ff", border: "1px solid #c7d2fe",
                                                    borderRadius: 99, padding: "5px 10px", cursor: "pointer",
                                                }}>
                                                    <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#6366f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: "#fff" }}>
                                                        {student.mentor.full_name?.[0] || "F"}
                                                    </div>
                                                    <span style={{ fontSize: 12, fontWeight: 700, color: "#4338ca" }}>{student.mentor.full_name}</span>
                                                </button>
                                            ) : (
                                                <button onClick={() => setAssignModal(student)} style={{
                                                    padding: "6px 12px", borderRadius: 99,
                                                    border: "1.5px dashed #c7d2fe", background: "transparent",
                                                    color: "#6366f1", fontSize: 12, fontWeight: 700, cursor: "pointer",
                                                    transition: "all 0.2s",
                                                }}
                                                    onMouseEnter={e => { e.currentTarget.style.background = "#eef2ff"; e.currentTarget.style.borderStyle = "solid"; }}
                                                    onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderStyle = "dashed"; }}>
                                                    + Assign Mentor
                                                </button>
                                            )}
                                        </td>
                                        <td style={{ padding: "14px 20px", textAlign: "right" }}>
                                            <Link to={`/admin/applications/${student.id}`} style={{
                                                display: "inline-flex", alignItems: "center", justifyContent: "center",
                                                width: 32, height: 32, borderRadius: 8,
                                                background: "#eef2ff", color: "#6366f1",
                                                transition: "all 0.18s", textDecoration: "none",
                                            }}>
                                                <ChevronRight size={16} />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Assign Mentor Modal */}
            {assignModal && (
                <div style={{
                    position: "fixed", inset: 0, zIndex: 50,
                    background: "rgba(15,14,26,0.75)", backdropFilter: "blur(8px)",
                    display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
                }} onClick={() => setAssignModal(null)}>
                    <div className="admin-card-enter" style={{
                        background: "#fff", borderRadius: 24, overflow: "hidden",
                        width: "100%", maxWidth: 460, boxShadow: "0 40px 80px rgba(0,0,0,0.3)",
                    }} onClick={e => e.stopPropagation()}>
                        <div style={{
                            padding: "24px 28px", borderBottom: "1px solid #f1f5f9",
                            background: "linear-gradient(135deg,#eef2ff,#f5f3ff)",
                        }}>
                            <h2 style={{ fontWeight: 900, color: "#1e1b4b", margin: 0, fontSize: 18 }}>Assign Mentor</h2>
                            <p style={{ fontSize: 13, color: "#6366f1", margin: "4px 0 0", fontWeight: 600 }}>
                                for {assignModal.full_name}
                            </p>
                        </div>
                        <div style={{ padding: "16px 28px", maxHeight: 380, overflowY: "auto" }}>
                            {facultyList.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "32px 0", color: "#94a3b8" }}>
                                    <UserIcon size={32} style={{ margin: "0 auto 8px", display: "block", opacity: 0.4 }} />
                                    <p style={{ fontWeight: 600, margin: 0 }}>No approved faculty available</p>
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                    {facultyList.map(faculty => (
                                        <button key={faculty.id} onClick={() => handleAssignMentor(faculty.id)} style={{
                                            display: "flex", alignItems: "center", justifyContent: "space-between",
                                            padding: "14px 16px", borderRadius: 14,
                                            border: "1.5px solid #f1f5f9", background: "#fff",
                                            cursor: "pointer", textAlign: "left",
                                            transition: "all 0.2s",
                                        }}
                                            onMouseEnter={e => { e.currentTarget.style.background = "#eef2ff"; e.currentTarget.style.borderColor = "#c7d2fe"; }}
                                            onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.borderColor = "#f1f5f9"; }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                                <div style={{
                                                    width: 40, height: 40, borderRadius: 12,
                                                    background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                                                    display: "flex", alignItems: "center", justifyContent: "center",
                                                    fontSize: 16, fontWeight: 900, color: "#fff",
                                                }}>
                                                    {faculty.full_name?.[0] || "F"}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 700, color: "#0f172a", fontSize: 14 }}>{faculty.full_name}</div>
                                                    <div style={{ fontSize: 12, color: "#94a3b8" }}>{faculty.email}</div>
                                                </div>
                                            </div>
                                            <ChevronRight size={16} style={{ color: "#c7d2fe" }} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div style={{ padding: "16px 28px", borderTop: "1px solid #f1f5f9" }}>
                            <button onClick={() => setAssignModal(null)} style={{
                                width: "100%", padding: 12, borderRadius: 12,
                                border: "1.5px solid #e2e8f0", background: "#fff",
                                color: "#64748b", fontWeight: 700, cursor: "pointer",
                            }}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
