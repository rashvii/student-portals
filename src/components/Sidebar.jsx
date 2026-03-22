import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    User,
    GraduationCap,
    BookOpen,
    Activity,
    Send,
    FileSearch,
    ChevronLeft,
    ChevronRight,
    LogOut,
    Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './admin/AdminSidebar.css'; // Reuse the Admin sidebar animations/css

function Tooltip({ label }) {
    return (
        <div style={{
            position: "absolute",
            left: "calc(100% + 12px)",
            top: "50%",
            transform: "translateY(-50%)",
            background: "rgba(17,24,39,0.97)",
            color: "#e5e7eb",
            padding: "6px 12px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 600,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
            border: "1px solid rgba(255,255,255,0.08)",
            pointerEvents: "none",
            zIndex: 9999,
        }}>
            {label}
            <div style={{
                position: "absolute", left: "-5px", top: "50%",
                transform: "translateY(-50%)", width: 0, height: 0,
                borderTop: "5px solid transparent",
                borderBottom: "5px solid transparent",
                borderRight: "5px solid rgba(17,24,39,0.97)",
            }} />
        </div>
    );
}

const Sidebar = ({ isCollapsed, setIsCollapsed }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { logout } = useAuth();
    const [hoveredItem, setHoveredItem] = useState(null);

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard', color: '#818cf8' },
        { path: '/student-details', icon: User, label: 'Student Details', color: '#34d399' },
        { path: '/admission', icon: GraduationCap, label: 'Admission', color: '#fca5a5' },
        { path: '/education', icon: BookOpen, label: 'Education', color: '#fbbf24' },
        { path: '/activities', icon: Activity, label: 'Activities', color: '#c084fc' },
        { path: '/submit', icon: Send, label: 'Submit', color: '#60a5fa' },
        { path: '/my-application', icon: FileSearch, label: 'Track Application', color: '#f472b6' },
    ];

    const sidebarStyle = {
        width: isCollapsed ? 76 : 285,
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0f0e1a 0%, #0d1330 40%, #0a0f28 100%)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
        position: "relative",
        overflow: "hidden",
        borderRight: "1px solid rgba(99,102,241,0.15)",
        boxShadow: "4px 0 32px rgba(0,0,0,0.4)",
        flexShrink: 0,
        zIndex: 30
    };

    return (
        <aside style={sidebarStyle}>
            {/* Decorative background orbs */}
            <div className="sidebar-orb-1" style={{
                position: "absolute", top: "-60px", left: "-40px",
                width: 200, height: 200, borderRadius: "50%",
                background: "radial-gradient(circle, #6366f1 0%, transparent 70%)",
                pointerEvents: "none",
            }} />
            <div className="sidebar-orb-2" style={{
                position: "absolute", bottom: "80px", right: "-60px",
                width: 160, height: 160, borderRadius: "50%",
                background: "radial-gradient(circle, #8b5cf6 0%, transparent 70%)",
                pointerEvents: "none",
            }} />
            {/* Grid overlay */}
            <div style={{
                position: "absolute", inset: 0,
                backgroundImage: "linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)",
                backgroundSize: "28px 28px",
                pointerEvents: "none",
            }} />

            {/* ── Logo / Header ── */}
            <div style={{
                padding: isCollapsed ? "20px 12px" : "20px 20px",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                display: "flex", alignItems: "center",
                justifyContent: isCollapsed ? "center" : "space-between",
                gap: 12, position: "relative", zIndex: 1,
            }}>
                <div className="sidebar-logo-float" style={{
                    width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                    background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "0 0 20px #6366f155, 0 4px 12px rgba(0,0,0,0.4)",
                }}>
                    <Shield style={{ width: 22, height: 22, color: "#fff" }} />
                </div>

                {!isCollapsed && (
                    <div className="sidebar-slide-label" style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 15, fontWeight: 800, color: "#fff", letterSpacing: "-0.3px" }}>
                            Student Portal
                        </div>
                        <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 600, marginTop: 1 }}>
                            ● LIVE PROFILE
                        </div>
                    </div>
                )}

                <button
                    className="sidebar-collapse-btn"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    style={{
                        width: 28, height: 28, borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.1)",
                        background: "rgba(255,255,255,0.06)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        cursor: "pointer", flexShrink: 0,
                    }}
                >
                    {isCollapsed
                        ? <ChevronRight style={{ width: 15, height: 15, color: "#a5b4fc" }} />
                        : <ChevronLeft style={{ width: 15, height: 15, color: "#a5b4fc" }} />
                    }
                </button>
            </div>

            {/* ── Section label ── */}
            {!isCollapsed && (
                <div className="sidebar-slide-label" style={{
                    padding: "18px 20px 6px", fontSize: 10, fontWeight: 700,
                    color: "rgba(165,180,252,0.5)", letterSpacing: "0.12em",
                    textTransform: "uppercase", position: "relative", zIndex: 1,
                }}>
                    Navigation
                </div>
            )}

            {/* ── Nav Items ── */}
            <nav style={{ flex: 1, padding: isCollapsed ? "16px 10px" : "8px 12px", overflowY: "auto", position: "relative", zIndex: 1 }} className="custom-scrollbar">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.path}
                            style={{ position: "relative", marginBottom: 4 }}
                            onMouseEnter={() => setHoveredItem(item.path)}
                            onMouseLeave={() => setHoveredItem(null)}
                        >
                            <NavLink
                                to={item.path}
                                className={isActive ? "" : "sidebar-nav-item"}
                                style={{
                                    display: "flex", alignItems: "center",
                                    gap: 12, textDecoration: "none",
                                    padding: isCollapsed ? "12px 0" : "11px 14px",
                                    justifyContent: isCollapsed ? "center" : "flex-start",
                                    borderRadius: 12,
                                    borderLeft: isActive ? `3px solid ${item.color}` : "3px solid transparent",
                                    background: isActive
                                        ? `linear-gradient(135deg, ${item.color}22 0%, ${item.color}11 100%)`
                                        : "transparent",
                                    boxShadow: isActive ? `0 0 20px ${item.color}22` : "none",
                                    transition: "all 0.22s ease",
                                    position: "relative",
                                }}
                            >
                                {/* Active glow bar */}
                                {isActive && (
                                    <div style={{
                                        position: "absolute", top: 0, left: 0, bottom: 0, width: 3,
                                        background: `linear-gradient(180deg, ${item.color} 0%, ${item.color}88 100%)`,
                                        borderRadius: "0 2px 2px 0",
                                        boxShadow: `0 0 10px ${item.color}`,
                                    }} />
                                )}

                                {/* Icon */}
                                <div style={{
                                    width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                                    display: "flex", alignItems: "center", justifyContent: "center",
                                    background: isActive
                                        ? `linear-gradient(135deg, ${item.color}33, ${item.color}11)`
                                        : "rgba(255,255,255,0.05)",
                                    boxShadow: isActive ? `0 0 12px ${item.color}66` : "none",
                                    transition: "all 0.22s ease",
                                }}>
                                    <Icon style={{
                                        width: 17, height: 17,
                                        color: isActive ? item.color : "rgba(165,180,252,0.7)",
                                        transition: "color 0.2s",
                                    }} />
                                </div>

                                {/* Label */}
                                {!isCollapsed && (
                                    <span style={{
                                        fontSize: 13.5, fontWeight: isActive ? 700 : 500,
                                        color: isActive ? "#fff" : "rgba(203,213,252,0.8)",
                                        transition: "color 0.2s",
                                    }}>
                                        {item.label}
                                    </span>
                                )}

                                {/* Active dot */}
                                {isActive && !isCollapsed && (
                                    <div className="sidebar-dot-dance" style={{
                                        marginLeft: "auto", width: 6, height: 6,
                                        borderRadius: "50%", background: item.color,
                                        boxShadow: `0 0 6px ${item.color}`,
                                    }} />
                                )}
                            </NavLink>

                            {/* Collapsed tooltip */}
                            {isCollapsed && hoveredItem === item.path && <Tooltip label={item.label} />}
                        </div>
                    );
                })}
            </nav>

            {/* ── Logout ── */}
            <div style={{
                borderTop: "1px solid rgba(255,255,255,0.06)",
                padding: isCollapsed ? "14px 10px" : "14px 12px",
                position: "relative", zIndex: 1,
            }}>
                <div
                    style={{ position: "relative" }}
                    onMouseEnter={() => setHoveredItem("logout")}
                    onMouseLeave={() => setHoveredItem(null)}
                >
                    <button
                        className="sidebar-logout-btn"
                        onClick={() => { logout(); navigate("/login"); }}
                        style={{
                            width: "100%", display: "flex", alignItems: "center", gap: 10,
                            padding: isCollapsed ? "11px 0" : "10px 14px",
                            justifyContent: isCollapsed ? "center" : "flex-start",
                            borderRadius: 10, border: "none", cursor: "pointer",
                            background: "transparent",
                        }}
                    >
                        <div style={{
                            width: 32, height: 32, borderRadius: 8,
                            background: "rgba(239,68,68,0.15)",
                            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                        }}>
                            <LogOut style={{ width: 16, height: 16, color: "#f87171" }} />
                        </div>
                        {!isCollapsed && (
                            <span style={{ fontSize: 13.5, fontWeight: 600, color: "#fca5a5" }}>Logout</span>
                        )}
                    </button>
                    {isCollapsed && hoveredItem === "logout" && <Tooltip label="Logout" />}
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
