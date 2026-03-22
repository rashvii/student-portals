import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle,
    XCircle,
    FileText,
    Download,
    ExternalLink,
    Shield,
    User,
    GraduationCap,
    Building2,
    Book,
    FlaskConical,
    Users,
    AlertCircle,
    Loader2
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const SECTIONS = [
    { id: "personal", label: "Personal Information", icon: User },
    { id: "academics", label: "Academic Qualifications", icon: GraduationCap },
    { id: "employment", label: "Employment History", icon: Building2 },
    { id: "publications", label: "Publications", icon: Book },
    { id: "research", label: "Research Statements", icon: FlaskConical },
    { id: "referees", label: "Referees", icon: Users },
    { id: "documents", label: "Documents", icon: FileText },
];

export default function AdminFacultyApplicationDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [application, setApplication] = useState(null);
    const [loading, setLoading] = useState(true);
    const [verification, setVerification] = useState({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchApplication();
    }, [id]);

    const fetchApplication = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/faculty-profiles/${id}/`, {
                headers: { 'Authorization': `Token ${user.token}` },
            });
            if (response.ok) {
                const data = await response.json();
                setApplication(data);
                setVerification(data.verification_status || {});
            }
        } catch (error) {
            console.error("Failed to load application", error);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyField = (section, field, status, remark = "") => {
        setVerification((prev) => ({
            ...prev,
            [section]: {
                ...(prev[section] || {}),
                [field]: { status, remark, timestamp: new Date().toISOString() },
            },
        }));
    };

    const saveVerification = async (newStatus = null) => {
        if (newStatus) {
            const totalFields = 16 + ((application.academics?.length || 0) * 4) + ((application.employment?.length || 0) * 4);
            const verifiedFields = Object.values(verification || {}).reduce((acc, sec) => acc + Object.values(sec || {}).filter(f => f.status === 'approved' || f.status === 'rejected').length, 0);

            if (verifiedFields < totalFields) {
                alert(`Please verify all fields before making a final decision. (${verifiedFields}/${totalFields} verified)`);
                return;
            }

            const correctionsNeeded = Object.values(verification || {}).some(sec =>
                Object.values(sec || {}).some(f => f.status === 'rejected')
            );

            if (newStatus === "approved" && correctionsNeeded) {
                alert("Cannot approve while there are fields marked for correction.");
                return;
            }
            if (newStatus === "need_correction" && !correctionsNeeded) {
                alert("Please mark at least one field for correction before requesting changes.");
                return;
            }
        }

        setSaving(true);
        try {
            const overallStatus = newStatus || application.status;
            const response = await fetch(`${API_BASE_URL}/api/faculty-profiles/${id}/`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    'Authorization': `Token ${user.token}`,
                },
                body: JSON.stringify({
                    verification_status: verification,
                    status: overallStatus
                }),
            });

            if (response.ok) {
                const data = await response.json();
                setApplication(data);
                alert("Verification saved successfully");
                if (newStatus) navigate('/admin/faculty-applications');
            }
        } catch (error) {
            console.error("Failed to save verification", error);
            alert("Failed to save verification");
        } finally {
            setSaving(false);
        }
    };

    const hasCorrectionsNeeded = Object.values(verification || {}).some(sec =>
        Object.values(sec || {}).some(f => f.status === 'rejected')
    );
    const hasVerification = Object.keys(verification || {}).length > 0 && Object.values(verification || {}).some(sec => Object.values(sec || {}).some(f => f.status === "approved" || f.status === "rejected"));

    if (loading) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="animate-spin h-10 w-10 text-blue-600" /></div>;
    if (!application) return <div className="p-20 text-center font-bold text-slate-400">Application not found</div>;

    const getStatusColor = (status) => {
        switch (status) {
            case "approved": return "bg-emerald-100 text-emerald-800";
            case "need_correction": return "bg-amber-100 text-amber-800";
            case "rejected": return "bg-rose-100 text-rose-800";
            case "submitted": return "bg-blue-100 text-blue-800";
            case "resubmitted": return "bg-cyan-100 text-cyan-800";
            default: return "bg-slate-100 text-slate-800";
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
            <button
                onClick={() => navigate("/admin/faculty-applications")}
                className="flex items-center text-slate-500 hover:text-blue-600 font-bold transition-colors gap-2"
            >
                <ArrowLeft size={18} /> Back to List
            </button>

            {/* Header Card */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-xl shadow-slate-200/50">
                <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                    <div className="flex items-center gap-6">
                        <div className="w-20 h-20 rounded-3xl bg-slate-900 text-white flex items-center justify-center text-3xl font-black shadow-lg">
                            {application.full_name?.charAt(0) || "F"}
                        </div>
                        <div>
                            <div className="flex items-center gap-4 mb-1">
                                <h1 className="text-3xl font-black text-slate-900 tracking-tight">{application.full_name}</h1>
                                <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${getStatusColor(application.status)}`}>
                                    {application.status?.replace('_', ' ')}
                                </span>
                            </div>
                            <p className="text-slate-400 font-bold text-xs uppercase tracking-wider">
                                Application: #{application.application_no || application.id} • {application.email}
                            </p>
                        </div>
                    </div>
                    <div className="flex gap-4 w-full md:w-auto">
                        <button
                            onClick={() => saveVerification()}
                            disabled={saving}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl text-slate-700 font-bold hover:bg-slate-50 transition-all"
                        >
                            <Shield size={18} /> {saving ? "Saving..." : "Save Draft Review"}
                        </button>
                    </div>
                </div>
                {application.status === "resubmitted" && (
                    <div className="mt-6 p-4 bg-cyan-50 border border-cyan-200 rounded-2xl flex items-center gap-3">
                        <AlertCircle className="text-cyan-600 flex-shrink-0" size={20} />
                        <p className="text-cyan-800 font-bold text-sm m-0">
                            Faculty has submitted corrections. Please review the updated fields marked with 'UPDATED' below.
                        </p>
                    </div>
                )}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content Areas */}
                <div className="lg:col-span-2 space-y-8">

                    {/* PERSONAL INFORMATION (from form_data) */}
                    <SectionBox
                        title="Personal Information"
                        icon={User}
                        data={application.form_data}
                        section="personal"
                        verification={verification}
                        onVerify={handleVerifyField}
                        isCorrectionInfo={application.status === "resubmitted"}
                        fields={['fullName', 'guardianName', 'dob', 'gender', 'mobile', 'email', 'category', 'idNumber']}
                    />

                    {/* ACADEMICS */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
                        <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
                            <GraduationCap className="text-blue-600" size={20} />
                            <h3 className="font-black text-slate-900 uppercase text-sm tracking-tight">Academic Records</h3>
                        </div>
                        <div className="p-8 space-y-8">
                            {application.academics?.map((item, idx) => (
                                <ListSectionBox
                                    key={idx}
                                    title={`Qualification ${idx + 1}`}
                                    data={item}
                                    section="academics"
                                    index={idx}
                                    verification={verification}
                                    onVerify={handleVerifyField}
                                    isCorrectionInfo={application.status === "resubmitted"}
                                    fields={['degree', 'univ', 'yearOfPassing', 'result']}
                                />
                            ))}
                        </div>
                    </div>

                    {/* EMPLOYMENT */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
                        <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
                            <Building2 className="text-blue-600" size={20} />
                            <h3 className="font-black text-slate-900 uppercase text-sm tracking-tight">Employment History</h3>
                        </div>
                        <div className="p-8 space-y-8">
                            {application.employment?.map((item, idx) => (
                                <ListSectionBox
                                    key={idx}
                                    title={`Experience ${idx + 1}`}
                                    data={item}
                                    section="employment"
                                    index={idx}
                                    verification={verification}
                                    onVerify={handleVerifyField}
                                    isCorrectionInfo={application.status === "resubmitted"}
                                    fields={['org', 'post', 'from', 'to']}
                                />
                            ))}
                        </div>
                    </div>

                    {/* DOCUMENTS */}
                    <SectionBox
                        title="Uploaded Documents"
                        icon={FileText}
                        data={application.form_data}
                        section="documents"
                        verification={verification}
                        onVerify={handleVerifyField}
                        isFile={true}
                        isCorrectionInfo={application.status === "resubmitted"}
                        fields={['tenthMarksheet', 'twelfthMarksheet', 'ugDegree', 'pgDegree', 'phdDegree', 'cv', 'expCerts', 'idProof']}
                    />
                </div>

                {/* Sidebar Decision */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-xl shadow-slate-200/50 sticky top-8 space-y-6 text-center">
                        <h3 className="text-xl font-black text-slate-900 tracking-tight">Final Decision</h3>
                        <p className="text-slate-500 text-xs font-medium">Please review all sections before making a final decision.</p>

                        <div className="space-y-3">
                            <button
                                onClick={() => saveVerification("approved")}
                                disabled={saving || hasCorrectionsNeeded}
                                className={`w-full py-4 rounded-2xl font-black uppercase text-sm tracking-widest transition-all ${saving || hasCorrectionsNeeded
                                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                    : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-100"
                                    }`}
                                title={hasCorrectionsNeeded ? "Cannot approve while corrections are needed" : "Approve Faculty"}
                            >
                                <CheckCircle className="inline-block mr-2" size={20} /> Approve Faculty
                            </button>

                            <button
                                onClick={() => saveVerification("need_correction")}
                                disabled={saving || !hasCorrectionsNeeded}
                                className={`w-full py-4 rounded-2xl font-black uppercase text-sm tracking-widest transition-all ${saving || !hasCorrectionsNeeded
                                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                    : "bg-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-100"
                                    }`}
                                title={!hasCorrectionsNeeded ? "Mark at least one field for correction first" : "Request Correction"}
                            >
                                <AlertCircle className="inline-block mr-2" size={20} /> Request Correction
                            </button>

                            <button
                                onClick={() => { if (window.confirm("Reject this application?")) saveVerification("rejected"); }}
                                disabled={saving}
                                className={`w-full py-4 rounded-2xl font-black uppercase text-sm tracking-widest transition-all ${saving
                                    ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                    : "bg-slate-100 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                                    }`}
                                title="Reject Permanently"
                            >
                                <XCircle className="inline-block mr-2" size={20} /> Reject Permanently
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const SectionBox = ({ title, icon: Icon, data, section, verification, onVerify, fields, isFile = false, isCorrectionInfo = false }) => (
    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
            <Icon className="text-blue-600" size={20} />
            <h3 className="font-black text-slate-900 uppercase text-sm tracking-tight">{title}</h3>
        </div>
        <div className="p-8 space-y-4">
            {fields.map(f => (
                <VerifyRow
                    key={f}
                    label={f.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                    value={data?.[f]}
                    section={section}
                    field={f}
                    verification={verification}
                    onVerify={onVerify}
                    isFile={isFile || f.toLowerCase().includes('marksheet') || f === 'cv' || f === 'idProof'}
                    isCorrectionInfo={isCorrectionInfo}
                />
            ))}
        </div>
    </div>
);

const ListSectionBox = ({ title, data, section, index, verification, onVerify, fields, isCorrectionInfo = false }) => (
    <div className="border border-slate-100 rounded-3xl p-6 bg-slate-50/20">
        <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">{title}</h5>
        <div className="space-y-4">
            {fields.map(f => (
                <VerifyRow
                    key={f}
                    label={f.replace(/([A-Z])/g, ' $1')}
                    value={data?.[f]}
                    section={section}
                    field={`${section}_${index}_${f}`}
                    verification={verification}
                    onVerify={onVerify}
                    isCorrectionInfo={isCorrectionInfo}
                />
            ))}
        </div>
    </div>
);

const VerifyRow = ({ label, value, section, field, verification, onVerify, isFile = false, isCorrectionInfo = false }) => {
    const status = verification[section]?.[field]?.status;
    const remark = verification[section]?.[field]?.remark || "";
    const needsReview = isCorrectionInfo && status === 'rejected';

    return (
        <div className={`flex flex-col gap-3 p-4 rounded-3xl border transition-all ${status === 'rejected' ? (needsReview ? 'bg-cyan-50 border-cyan-200' : 'bg-amber-50 border-amber-200') : 'bg-white border-slate-100 hover:border-slate-300'}`}>
            <div className="flex justify-between items-center gap-4">
                <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
                    {isFile && value ? (
                        <a href={value} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-blue-600 font-bold text-xs hover:underline">
                            <Download size={14} /> View Document
                        </a>
                    ) : (
                        <p className="text-sm font-bold text-slate-800 break-words">{value?.toString() || "Not Provided"}</p>
                    )}
                    {needsReview && (
                        <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-black uppercase tracking-widest">
                            UPDATED
                        </span>
                    )}
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => onVerify(section, field, 'approved', '')}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${status === 'approved' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200' : 'text-slate-300 hover:text-emerald-500 bg-slate-50'}`}
                    >
                        <CheckCircle size={14} />
                    </button>
                    <button
                        onClick={() => onVerify(section, field, 'rejected', remark)}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${status === 'rejected' ? 'bg-amber-500 text-white shadow-lg shadow-amber-200' : 'text-slate-300 hover:text-amber-500 bg-slate-50'}`}
                    >
                        <AlertCircle size={14} />
                    </button>
                </div>
            </div>
            {status === 'rejected' && (
                <div className="animate-slide-down">
                    <textarea
                        className="w-full text-xs p-3 bg-white border border-amber-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-200 text-amber-900 font-medium italic"
                        placeholder="Explain what needs to be changed..."
                        rows="2"
                        value={remark}
                        onChange={(e) => onVerify(section, field, 'rejected', e.target.value)}
                    />
                </div>
            )}
        </div>
    );
};
