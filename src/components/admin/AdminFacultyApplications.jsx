import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { useAuth } from "../../context/AuthContext";
import {
    Loader2,
    Eye,
    Trash2,
    X,
    AlertCircle,
    CheckCircle,
    XCircle,
    ArrowLeft,
    Briefcase,
    FileText
} from "lucide-react";

const apiBase = `http://${window.location.hostname}:8000`;
const API = `${apiBase}/api/faculty-profiles/`;

export default function AdminFacultyApplications() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [toast, setToast] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [viewModal, setViewModal] = useState(null);

    const showToast = (type, msg) => {
        setToast({ type, msg });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchApplications = useCallback(async () => {
        setError(null);
        try {
            const res = await fetch(API, {
                headers: { 'Authorization': `Token ${user.token}` }
            });
            if (!res.ok) throw new Error("Failed to load faculty applications");
            const data = await res.json();
            setApplications(Array.isArray(data) ? data.filter(app => app.is_submitted === true || app.status !== 'draft') : []);
        } catch (e) {
            setError(e.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    }, [user.token]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchApplications();
        setTimeout(() => setRefreshing(false), 500); // small delay to make the spin noticeable
    };

    useEffect(() => {
        fetchApplications();
        // Poll every 10 seconds for real-time updates
        const interval = setInterval(fetchApplications, 10000);
        // Refresh immediately when tab gains focus
        const onFocus = () => fetchApplications();
        window.addEventListener('focus', onFocus);
        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', onFocus);
        };
    }, [fetchApplications]);

    const handleApprove = async (id) => {
        setSaving(true);
        try {
            const res = await fetch(`${API}${id}/`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Token ${user.token}`
                },
                body: JSON.stringify({ status: "approved" }),
            });
            if (!res.ok) throw new Error("Failed to approve");
            await fetchApplications();
            showToast("success", "Faculty approved successfully!");
        } catch (e) {
            showToast("error", e.message);
        } finally {
            setSaving(false);
        }
    };

    const handleReject = async (id) => {
        setSaving(true);
        try {
            const res = await fetch(`${API}${id}/`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Token ${user.token}`
                },
                body: JSON.stringify({ status: "need_correction" }),
            });
            if (!res.ok) throw new Error("Failed to request correction");
            await fetchApplications();
            showToast("success", "Correction requested.");
        } catch (e) {
            showToast("error", e.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (deleteConfirm !== id) return;
        setSaving(true);
        try {
            const res = await fetch(`${API}${id}/`, { method: "DELETE", headers: { Authorization: `Token ${user.token}` } });
            if (!res.ok) throw new Error("Failed to delete application");
            await fetchApplications();
            setDeleteConfirm(null);
            showToast("success", "Application deleted.");
        } catch (e) {
            showToast("error", e.message);
        } finally { setSaving(false); }
    };

    const printApp = async (app) => {
        if (!app) return;
        try {
            const response = await fetch(`${API}${app.id}/pdf/`, {
                headers: { 'Authorization': `Token ${user.token}` }
            });
            if (!response.ok) throw new Error("Failed to download PDF");

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Applicant_${app.full_name || app.id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            showToast("success", "Application PDF downloaded.");
        } catch (error) {
            console.error(error);
            showToast("error", "Error downloading PDF.");
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-indigo-600" size={40} /></div>;

    // Derived Stats
    const totalCount = applications.length;
    const approvedCount = applications.filter(a => a.status === 'approved').length;
    const correctionCount = applications.filter(a => a.status === 'need_correction').length;
    const pendingCount = applications.filter(a => ['submitted', 'under_review', 'resubmitted'].includes(a.status)).length;
    const approvalProgress = totalCount === 0 ? 0 : (approvedCount / totalCount) * 100;
    const correctionProgress = totalCount === 0 ? 0 : (correctionCount / totalCount) * 100;

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Faculty Applications</h2>
                    <p className="text-sm text-gray-500 mt-1">Review and process faculty applications</p>
                </div>
                <button
                    onClick={handleRefresh}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:text-indigo-600 hover:border-indigo-600 hover:bg-indigo-50 transition-all"
                >
                    <Loader2 size={16} className={refreshing ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            {/* --- Summary Stats Bar --- */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8">
                <div className="flex flex-wrap items-center gap-4 mb-4">
                    <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50/50 text-indigo-700 rounded-full border border-indigo-100/50">
                        <span className="text-lg font-black">{pendingCount}</span>
                        <span className="text-xs font-bold uppercase tracking-wider opacity-80">Pending</span>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50/50 text-emerald-700 rounded-full border border-emerald-100/50">
                        <span className="text-lg font-black">{approvedCount}</span>
                        <span className="text-xs font-bold uppercase tracking-wider opacity-80">Approved</span>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-rose-50/50 text-rose-700 rounded-full border border-rose-100/50">
                        <span className="text-lg font-black">{correctionCount}</span>
                        <span className="text-xs font-bold uppercase tracking-wider opacity-80">Correction</span>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-700 rounded-full border border-gray-200">
                        <span className="text-lg font-black">{totalCount}</span>
                        <span className="text-xs font-bold uppercase tracking-wider opacity-80">Total</span>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="flex h-2 w-full rounded-full overflow-hidden bg-gray-100">
                    <div style={{ width: `${approvalProgress}%` }} className="bg-emerald-500 transition-all duration-1000" />
                    <div style={{ width: `${correctionProgress}%` }} className="bg-rose-500 transition-all duration-1000" />
                </div>
            </div>

            {toast && (
                <div className={`fixed top-6 right-6 z-50 px-6 py-3 rounded-xl shadow-lg text-white font-medium animate-fade-in-up ${toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`}>
                    {toast.msg}
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50/50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Applicant</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Applied On</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {applications.length === 0 ? (
                                <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-400">No pending faculty applications.</td></tr>
                            ) : (
                                applications.map((app) => (
                                    <tr key={app.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                                                    {app.full_name?.charAt(0) || "F"}
                                                </div>
                                                <span className="font-semibold text-gray-900">{app.full_name || "Unknown"}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-600">
                                            <div>{app.email}</div>
                                            <div className="text-xs text-gray-400">{app.mobile}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${app.status === 'approved' ? 'bg-green-100 text-green-700' :
                                                app.status === 'submitted' ? 'bg-blue-100 text-blue-700' :
                                                    app.status === 'resubmitted' ? 'bg-cyan-100 text-cyan-700' :
                                                        'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {app.status?.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {new Date(app.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <ActionBtn title="View Details" color="#6366f1" hoverBg="#eef2ff"
                                                    onClick={() => navigate(`/admin/faculty-applications/${app.id}`)} icon={<Eye size={15} />} />
                                                <ActionBtn title="Print PDF" color="#334155" hoverBg="#f1f5f9"
                                                    onClick={() => printApp(app)} icon={<span style={{ fontSize: 13 }}>🖨</span>} />
                                                <ActionBtn title="Approve" color="#16a34a" hoverBg="#f0fdf4"
                                                    onClick={() => handleApprove(app.id)} icon={<CheckCircle size={15} />} />
                                                <ActionBtn title="Request Correction" color="#c2410c" hoverBg="#fff7ed"
                                                    onClick={() => handleReject(app.id)} icon={<XCircle size={15} />} />
                                                {deleteConfirm === app.id ? (
                                                    <div className="flex bg-red-50 rounded-lg overflow-hidden border border-red-100">
                                                        <ActionBtn title="Confirm Delete" color="#dc2626" hoverBg="#fee2e2"
                                                            onClick={() => handleDelete(app.id)} icon={<span style={{ fontSize: 11, fontWeight: 800 }}>✓</span>} />
                                                        <ActionBtn title="Cancel" color="#64748b" hoverBg="#f1f5f9"
                                                            onClick={() => setDeleteConfirm(null)} icon={<X size={14} />} />
                                                    </div>
                                                ) : (
                                                    <ActionBtn title="Delete" color="#94a3b8" hoverBg="#fff1f2"
                                                        onClick={() => setDeleteConfirm(app.id)} icon={<Trash2 size={15} />} />
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Basic View Modal for Faculty */}
            {viewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setViewModal(null)}>
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h2 className="text-2xl font-bold text-gray-900">Applicant Profile</h2>
                            <button onClick={() => setViewModal(null)} className="p-2 hover:bg-gray-200 rounded-full transition-colors"><X size={20} /></button>
                        </div>
                        <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-2 gap-8 mb-8">
                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Personal Information</h4>
                                    <div className="space-y-3">
                                        <p className="text-sm"><span className="text-gray-500">Gender:</span> <span className="font-medium">{viewModal.gender}</span></p>
                                        <p className="text-sm"><span className="text-gray-500">DOB:</span> <span className="font-medium">{viewModal.dob}</span></p>
                                        <p className="text-sm"><span className="text-gray-500">Address:</span> <span className="font-medium">{viewModal.address}</span></p>
                                    </div>
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Identification</h4>
                                    <div className="space-y-3">
                                        <p className="text-sm"><span className="text-gray-500">Aadhaar:</span> <span className="font-medium">{viewModal.aadhaar}</span></p>
                                        <p className="text-sm"><span className="text-gray-500">PAN:</span> <span className="font-medium uppercase">{viewModal.pan || "—"}</span></p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Documents</h4>
                                <div className="flex flex-wrap gap-4">
                                    {viewModal.resumeUrl && (
                                        <a href={viewModal.resumeUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-6 py-3 bg-white border border-gray-100 rounded-2xl hover:shadow-md transition-all text-indigo-600 font-semibold group">
                                            <FileText className="group-hover:scale-110 transition-transform" /> View Resume (PDF)
                                        </a>
                                    )}
                                    {viewModal.photoUrl && (
                                        <a href={viewModal.photoUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-6 py-3 bg-white border border-gray-100 rounded-2xl hover:shadow-md transition-all text-indigo-600 font-semibold group">
                                            <Eye className="group-hover:scale-110 transition-transform" /> View Photo
                                        </a>
                                    )}
                                </div>
                            </div>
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
