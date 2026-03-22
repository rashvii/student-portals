import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    User, FileText, GraduationCap, Activity, Send, Clock,
    CheckCircle, AlertCircle, ArrowRight, Download, Loader2,
    RefreshCcw, BookOpen, Award, ChevronRight, Sparkles,
    ShieldCheck, XCircle, Edit3, Eye
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFormContext } from "../context/FormContext";

// ─── Real-time progress calculator ───────────────────────────────────────────
function calcProgress(formData) {
    const sd = formData.studentDetails || {};
    const ad = formData.admission || {};
    const ed = formData.education || {};
    const ac = formData.activities || {};

    const steps = [
        {
            label: "Personal Details",
            icon: User,
            path: "/student-details",
            color: "from-blue-500 to-indigo-600",
            bg: "bg-blue-50/80",
            textColor: "text-blue-700",
            done: !!(sd.fullName && sd.gender && sd.dob && sd.mobile && sd.address),
        },
        {
            label: "Admission Info",
            icon: BookOpen,
            path: "/admission",
            color: "from-violet-500 to-purple-600",
            bg: "bg-violet-50/80",
            textColor: "text-violet-700",
            done: !!(ad.course && ad.branch && ad.academicYear),
        },
        {
            label: "Education",
            icon: GraduationCap,
            path: "/education",
            color: "from-pink-500 to-rose-600",
            bg: "bg-pink-50/80",
            textColor: "text-pink-700",
            done: !!(ed.school10 && ed.board10 && ed.year10 && ed.percentage10),
        },
        {
            label: "Activities",
            icon: Award,
            path: "/activities",
            color: "from-amber-400 to-orange-500",
            bg: "bg-amber-50/80",
            textColor: "text-amber-700",
            done: !!(ac.certifications || ac.workshops || ac.internships || ac.projects || ac.sports),
        },
        {
            label: "Review & Submit",
            icon: Send,
            path: "/review",
            color: "from-emerald-400 to-teal-500",
            bg: "bg-emerald-50/80",
            textColor: "text-emerald-700",
            done: !!(formData.status && formData.status !== "draft"),
        },
    ];

    const completedCount = steps.filter((s) => s.done).length;
    const percent = Math.round((completedCount / steps.length) * 100);
    return { steps, completedCount, totalSteps: steps.length, percent };
}

function calcDocs(formData) {
    const sd = formData.studentDetails || {};
    const docs = [
        { label: "Photo", done: !!sd.photoUrl },
        { label: "Birth Certificate", done: !!sd.birthCertificateUrl },
        { label: "Aadhaar / Govt ID", done: !!sd.aadhaarUrl },
    ];
    return docs;
}

// ─── Status config ────────────────────────────────────────────────────────────
function getStatusConfig(status) {
    const map = {
        draft: { label: "Draft", color: "text-slate-600", bg: "bg-white", border: "border-slate-200", icon: Edit3, glow: "" },
        submitted: { label: "Under Review", color: "text-indigo-600", bg: "bg-indigo-50/80", border: "border-indigo-200/50", icon: Clock, glow: "shadow-indigo-100" },
        pending: { label: "Pending Review", color: "text-amber-600", bg: "bg-amber-50/80", border: "border-amber-200/50", icon: Clock, glow: "shadow-amber-100" },
        under_review: { label: "Under Review", color: "text-blue-600", bg: "bg-blue-50/80", border: "border-blue-200/50", icon: Eye, glow: "shadow-blue-100" },
        approved: { label: "Approved ✓", color: "text-emerald-600", bg: "bg-emerald-50/80", border: "border-emerald-200/50", icon: CheckCircle, glow: "shadow-emerald-100" },
        rejected: { label: "Correction Needed", color: "text-rose-600", bg: "bg-rose-50/80", border: "border-rose-200/50", icon: AlertCircle, glow: "shadow-rose-100" },
        correction_submitted: { label: "Correction Submitted", color: "text-violet-600", bg: "bg-violet-50/80", border: "border-violet-200/50", icon: ShieldCheck, glow: "shadow-violet-100" },
    };
    return map[status] || map["draft"];
}

// ─── Animated progress ring ───────────────────────────────────────────────────
function ProgressRing({ percent }) {
    const r = 38;
    const circ = 2 * Math.PI * r;
    const offset = circ - (percent / 100) * circ;
    const color = percent === 100 ? "#10b981" : percent > 50 ? "#6366f1" : "#f59e0b";

    return (
        <svg width="90" height="90" className="transform -rotate-90 filter drop-shadow-lg">
            <circle cx="45" cy="45" r={r} strokeWidth="8" stroke="rgba(255,255,255,0.2)" fill="none" />
            <circle
                cx="45" cy="45" r={r} strokeWidth="8"
                stroke={color} fill="none"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
            />
        </svg>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function StudentDashboard() {
    const { user } = useAuth();
    const { fetchApplicationData, formData } = useFormContext();
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(new Date());

    const loadData = async (isManual = false) => {
        if (isManual) setIsRefreshing(true);
        try {
            await fetchApplicationData();
            setLastUpdated(new Date());
        } finally {
            setLoading(false);
            if (isManual) setIsRefreshing(false);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(() => loadData(), 30000);
        return () => clearInterval(interval);
    }, []);

    const { steps, completedCount, totalSteps, percent } = calcProgress(formData);
    const docs = calcDocs(formData);
    const uploadedDocs = docs.filter((d) => d.done).length;
    const status = formData.status || "draft";
    const statusCfg = getStatusConfig(status);
    const StatusIcon = statusCfg.icon;

    const greeting = () => {
        const h = new Date().getHours();
        if (h < 12) return "Good Morning";
        if (h < 17) return "Good Afternoon";
        return "Good Evening";
    };

    const handleDownloadPDF = async () => {
        try {
            setDownloading(true);
            const apiHost = window.location.hostname;
            const response = await fetch(
                `http://${apiHost}:8000/api/applications/${formData.id}/pdf/`,
                { headers: { Authorization: `Token ${user.token}` } }
            );
            if (!response.ok) throw new Error("Failed to generate PDF");
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            const cd = response.headers.get("content-disposition");
            let filename = `Application_${formData.id}.pdf`;
            if (cd) {
                const m = cd.match(/filename="?([^"]+)"?/);
                if (m && m[1]) filename = m[1];
            }
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch {
            alert("Failed to download PDF. Please try again.");
        } finally {
            setDownloading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center">
                <div className="flex flex-col items-center gap-6 animate-pulse">
                    <div className="relative w-24 h-24">
                        <div className="absolute inset-0 border-4 border-indigo-200 rounded-full animate-ping opacity-75"></div>
                        <div className="relative w-full h-full rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-2xl">
                            <Sparkles className="w-10 h-10 text-white animate-bounce-subtle" />
                        </div>
                    </div>
                    <p className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 tracking-tight">Loading Dashboard…</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-8 transition-all duration-700 animate-fade-in-up pb-12 relative z-0">
            {/* Ambient Background Accents */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10 bg-slate-50/50">
                <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-blue-200/40 rounded-full mix-blend-multiply filter blur-[120px] animate-blob" />
                <div className="absolute top-[20%] -right-[10%] w-[40%] h-[40%] bg-indigo-200/40 rounded-full mix-blend-multiply filter blur-[120px] animate-blob animation-delay-2000" />
                <div className="absolute -bottom-[20%] left-[20%] w-[50%] h-[50%] bg-slate-200/50 rounded-full mix-blend-multiply filter blur-[120px] animate-blob animation-delay-4000" />
            </div>

            {/* ── Action Required Banner ── */}
            {(status === "rejected" || status === "correction_submitted") && (
                <div
                    className="rounded-[2rem] border p-6 flex items-start gap-5 shadow-[0_8px_32px_rgba(0,0,0,0.06)] animate-bounce-subtle relative overflow-hidden"
                    style={{
                        background: status === "rejected"
                            ? "linear-gradient(135deg, rgba(255, 241, 242, 0.8), rgba(254, 226, 226, 0.9))"
                            : "linear-gradient(135deg, rgba(245, 243, 255, 0.8), rgba(237, 233, 254, 0.9))",
                        borderColor: status === "rejected" ? "rgba(252, 165, 165, 0.5)" : "rgba(196, 181, 253, 0.5)",
                        backdropFilter: "blur(20px)"
                    }}
                >
                    <div className="absolute right-0 top-0 w-32 h-32 bg-white/40 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg border border-white/50 relative z-10 ${status === "rejected" ? "bg-gradient-to-br from-red-100 to-rose-200 text-rose-600" : "bg-gradient-to-br from-violet-100 to-purple-200 text-violet-600"}`}>
                        {status === "rejected" ? (
                            <AlertCircle className="w-7 h-7" />
                        ) : (
                            <ShieldCheck className="w-7 h-7" />
                        )}
                    </div>
                    <div className="flex-1 pt-1 relative z-10">
                        <p className={`font-black text-lg tracking-tight ${status === "rejected" ? "text-rose-900" : "text-violet-900"}`}>
                            {status === "rejected" ? "Action Required — Corrections Needed" : "Correction Submitted — Awaiting Review"}
                        </p>
                        <p className={`text-[15px] mt-1 pr-4 leading-relaxed font-medium ${status === "rejected" ? "text-rose-700/80" : "text-violet-700/80"}`}>
                            {status === "rejected"
                                ? "The admin has flagged some fields in your application. Please update the highlighted sections and resubmit."
                                : "Your corrections have been submitted successfully. The admin will review them shortly."}
                        </p>
                    </div>
                    {status === "rejected" && (
                        <Link
                            to="/student-details"
                            className="shrink-0 relative z-10 inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-rose-500 to-red-600 text-white text-[15px] font-bold rounded-xl hover:from-rose-400 hover:to-red-500 transition-all shadow-[0_8px_20px_rgba(225,29,72,0.3)] hover:shadow-[0_12px_25px_rgba(225,29,72,0.4)] hover:-translate-y-1"
                        >
                            Fix Now <ArrowRight className="w-5 h-5" />
                        </Link>
                    )}
                </div>
            )}

            {/* ── Hero Banner ── */}
            <div
                className="relative rounded-[2.5rem] overflow-hidden p-10 md:p-12 text-white shadow-[0_20px_60px_-15px_rgba(30,58,138,0.5)] animate-slide-down group"
                style={{
                    background: "linear-gradient(135deg, #1e40af 0%, #3730a3 50%, #0f172a 100%)",
                }}
            >
                {/* Animated blobs inside hero */}
                <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-white/10 rounded-full filter blur-[100px] pointer-events-none group-hover:bg-white/20 group-hover:scale-110 transition-all duration-1000 ease-in-out" />
                <div className="absolute bottom-[-20%] left-[-10%] w-[400px] h-[400px] bg-blue-400/20 rounded-full filter blur-[80px] pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-10">
                    <div className="flex-1">
                        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-5 py-2 text-xs font-black tracking-[0.2em] mb-6 shadow-sm">
                            <Sparkles className="w-4 h-4 text-blue-200" />
                            <span className="text-white">STUDENT DASHBOARD</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black leading-tight tracking-tight mb-4 drop-shadow-md">
                            {greeting()},{" "}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-white">
                                {user?.username || "Student"}
                            </span>! <span className="inline-block animate-bounce-subtle origin-bottom">👋</span>
                        </h1>
                        <p className="text-blue-50 text-base md:text-lg font-medium max-w-xl leading-relaxed opacity-95">
                            {percent === 100
                                ? "Your dashboard is fully active. Track your live application status right here."
                                : `You're ${percent}% done — you're almost there! Let's complete the remaining sections to submit your application.`}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 mt-8">
                            <Link
                                to={
                                    percent === 100 ? "/review" :
                                        steps.find((s) => !s.done)?.path || "/student-details"
                                }
                                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-indigo-700 font-extrabold rounded-2xl text-[15px] shadow-[0_8px_20px_rgba(0,0,0,0.15)] hover:shadow-[0_15px_30px_rgba(255,255,255,0.25)] hover:-translate-y-1 hover:scale-105 transition-all duration-300"
                            >
                                {percent === 100 ? "Review Application" : "Continue Application"}
                                <ArrowRight className="w-5 h-5 ml-1 transition-transform group-hover:translate-x-1" />
                            </Link>

                            {formData.id && status !== "draft" && (
                                <button
                                    onClick={handleDownloadPDF}
                                    disabled={downloading}
                                    className="inline-flex items-center gap-2 px-8 py-4 bg-white/10 backdrop-blur-md border border-white/20 text-white font-bold rounded-2xl text-[15px] hover:bg-white/20 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                                >
                                    {downloading ? (
                                        <Loader2 className="w-5 h-5 animate-spin text-indigo-200" />
                                    ) : (
                                        <Download className="w-5 h-5 text-indigo-200" />
                                    )}
                                    {downloading ? "Generating PDF…" : "Download PDF"}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Progress Ring Card */}
                    <div className="shrink-0 flex flex-col items-center gap-2 bg-white/10 backdrop-blur-xl p-8 rounded-[2rem] border border-white/20 shadow-2xl group-hover:scale-105 transition-transform duration-500 hidden sm:flex">
                        <div className="relative flex items-center justify-center">
                            <ProgressRing percent={percent} />
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-3xl font-black leading-none tracking-tighter drop-shadow-lg text-white">{percent}%</span>
                            </div>
                        </div>
                        <span className="text-xs text-indigo-100 font-bold uppercase tracking-[0.15em] mt-3">
                            {completedCount}/{totalSteps} Completed
                        </span>
                    </div>
                </div>

                {/* Sync row */}
                <div className="relative z-10 flex items-center justify-between mt-10 pt-6 border-t border-white/15">
                    <span className="text-[14px] font-medium text-white/80 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-indigo-200" />
                        Latest sync: {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <button
                        onClick={() => loadData(true)}
                        disabled={isRefreshing}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-black/20 text-white text-[14px] font-bold rounded-xl hover:bg-black/40 border border-white/10 transition-all shadow-sm group/btn hover:-translate-y-0.5"
                    >
                        <RefreshCcw className={`w-4 h-4 text-indigo-200 ${isRefreshing ? "animate-spin" : "group-hover/btn:rotate-180 transition-transform duration-500"}`} />
                        {isRefreshing ? "Syncing…" : "Force Sync"}
                    </button>
                </div>
            </div>

            {/* ── Status + Docs row ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Application Status Card */}
                <div
                    className={`relative rounded-[2.5rem] p-8 flex items-center gap-6 shadow-[0_10px_40px_rgba(0,0,0,0.06)] transition-all duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] hover:-translate-y-1 ${statusCfg.bg} backdrop-blur-2xl border ${statusCfg.border} overflow-hidden`}
                >
                    {/* Decorative glass highlight */}
                    <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/40 to-transparent pointer-events-none" />

                    <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center bg-white shadow-xl border border-slate-100/50 shrink-0 relative z-10`}>
                        <StatusIcon className={`w-8 h-8 ${statusCfg.color}`} />
                    </div>
                    <div className="relative z-10">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Current Status</p>
                        <p className={`text-2xl font-black tracking-tight ${statusCfg.color} drop-shadow-sm`}>{statusCfg.label}</p>
                        {formData.id && (
                            <p className="text-sm text-slate-500 mt-2 font-medium">
                                Reference ID: <span className="font-mono font-bold text-slate-800 bg-white/80 px-2 py-1 rounded-lg ml-1 shadow-sm border border-slate-200/50">#{formData.id}</span>
                            </p>
                        )}
                    </div>
                    <Link
                        to="/my-application"
                        className="ml-auto w-12 h-12 rounded-full flex items-center justify-center bg-white/80 hover:bg-white shadow-md border border-slate-200/50 transition-all hover:scale-110 relative z-10 group/link"
                        title="Track Application"
                    >
                        <ChevronRight className={`w-6 h-6 ${statusCfg.color} group-hover/link:translate-x-0.5 transition-transform`} />
                    </Link>
                </div>

                {/* Documents Card */}
                <div
                    className="relative rounded-[2.5rem] border border-white/60 bg-white/40 backdrop-blur-3xl p-8 shadow-[0_10px_40px_rgba(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_20px_50px_rgba(0,0,0,0.08)] hover:-translate-y-1 overflow-hidden"
                >
                    <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-100/30 rounded-full blur-[60px] pointer-events-none" />
                    <div className="relative z-10 flex items-center justify-between mb-6">
                        <p className="text-sm font-black text-slate-800 tracking-tight">Required Documents</p>
                        <span className={`text-[13px] font-black px-4 py-1.5 rounded-xl shadow-sm border ${uploadedDocs === docs.length ? "bg-emerald-100/80 text-emerald-800 border-emerald-200" : "bg-amber-100/80 text-amber-800 border-amber-200"}`}>
                            {uploadedDocs} / {docs.length} Uploaded
                        </span>
                    </div>
                    <div className="relative z-10 space-y-3">
                        {docs.map((d, i) => (
                            <div key={i} className="flex items-center gap-4 text-[15px] bg-white/60 backdrop-blur-sm rounded-2xl p-3 border border-white shadow-sm hover:shadow-md transition-shadow">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-inner ${d.done ? "bg-emerald-100" : "bg-slate-100"} border border-white`}>
                                    {d.done ? (
                                        <CheckCircle className="w-5 h-5 text-emerald-600 drop-shadow-sm" />
                                    ) : (
                                        <XCircle className="w-5 h-5 text-slate-400" />
                                    )}
                                </div>
                                <span className={`font-bold ${d.done ? "text-slate-800" : "text-slate-400"}`}>
                                    {d.label}
                                </span>
                                {d.done && (
                                    <span className="ml-auto text-[11px] font-black tracking-widest text-emerald-600 uppercase bg-emerald-50 px-2 py-1 rounded-md">
                                        Verified
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Step-by-step Progress ── */}
            <div className="relative bg-white/40 backdrop-blur-3xl rounded-[2.5rem] border border-white shadow-[0_10px_40px_rgba(0,0,0,0.05)] p-8 md:p-10 overflow-hidden">
                <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[50%] bg-indigo-100/40 rounded-full blur-[80px] pointer-events-none" />

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-5">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Application Sections</h2>
                        <p className="text-[15px] font-medium text-slate-500 mt-2">Complete all sections to submit your profile for review.</p>
                    </div>
                    {/* Overall bar */}
                    <div className="flex items-center gap-4 bg-white/70 backdrop-blur-md py-3 px-5 rounded-2xl border border-white shadow-sm shrink-0">
                        <div className="w-40 h-3 bg-slate-200/60 rounded-full overflow-hidden shadow-inner">
                            <div
                                className="h-full rounded-full transition-all duration-1000 ease-out relative"
                                style={{
                                    width: `${percent}%`,
                                    background: percent === 100
                                        ? "linear-gradient(90deg, #10b981, #059669)"
                                        : "linear-gradient(90deg, #2563eb, #4f46e5)",
                                }}
                            >
                                <div className="absolute inset-0 bg-white/20 w-full h-full animate-[slideRightFade_2s_infinite]" />
                            </div>
                        </div>
                        <span className="text-[15px] font-black text-slate-800">{percent}%</span>
                    </div>
                </div>

                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {steps.map((step, i) => {
                        const StepIcon = step.icon;
                        return (
                            <Link
                                key={i}
                                to={step.path}
                                className={`group relative flex items-center gap-5 p-5 rounded-[1.5rem] border-2 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_35px_rgba(0,0,0,0.08)] ${step.done
                                    ? "border-emerald-100 bg-gradient-to-br from-emerald-50/90 to-emerald-100/50"
                                    : "border-white bg-white/50 backdrop-blur-sm hover:border-indigo-200 hover:bg-gradient-to-br hover:from-indigo-50/80 hover:to-purple-50/50"
                                    }`}
                            >
                                {/* Step number badge */}
                                <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full text-xs font-black flex items-center justify-center bg-white border border-slate-100 text-slate-400 shadow-[0_4px_10px_rgba(0,0,0,0.05)] transform group-hover:scale-110 group-hover:-rotate-6 transition-all">
                                    0{i + 1}
                                </div>

                                <div
                                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-lg shrink-0 transform group-hover:rotate-[8deg] transition-transform duration-300 border border-t-white/30`}
                                >
                                    <StepIcon className="w-6 h-6 text-white drop-shadow-md" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className={`text-[16px] font-black truncate tracking-tight ${step.done ? "text-emerald-900" : "text-slate-800 group-hover:text-indigo-900 transition-colors"}`}>
                                        {step.label}
                                    </p>
                                    <p className={`text-[13px] mt-1 font-bold flex items-center gap-1.5 ${step.done ? "text-emerald-600" : "text-slate-400 group-hover:text-indigo-500 transition-colors"}`}>
                                        {step.done ? (
                                            <>
                                                <CheckCircle className="w-4 h-4" /> Completed
                                            </>
                                        ) : "Tap to complete"}
                                    </p>
                                </div>

                                <div className={`w-10 h-10 rounded-[1rem] flex items-center justify-center shrink-0 transition-all duration-300 ${step.done ? "bg-emerald-100 text-emerald-600 shadow-inner" : "bg-white text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 shadow-sm"}`}>
                                    <ChevronRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* ── Quick Links ── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                {[
                    { label: "My Application", icon: FileText, to: "/my-application", color: "text-blue-600", bg: "bg-gradient-to-br from-blue-100 to-blue-50", hoverGrad: "from-blue-50/80 to-indigo-50/80", border: "border-blue-100/50" },
                    { label: "Track Status", icon: Activity, to: "/my-application", color: "text-indigo-600", bg: "bg-gradient-to-br from-indigo-100 to-indigo-50", hoverGrad: "from-indigo-50/80 to-slate-50/80", border: "border-indigo-100/50" },
                    { label: "Review Form", icon: Send, to: "/review", color: "text-emerald-600", bg: "bg-gradient-to-br from-emerald-100 to-emerald-50", hoverGrad: "from-emerald-50/80 to-teal-50/80", border: "border-emerald-100/50" },
                    { label: "Update Profile", icon: User, to: "/student-details", color: "text-slate-600", bg: "bg-gradient-to-br from-slate-200 to-slate-100", hoverGrad: "from-slate-100/80 to-slate-50/80", border: "border-slate-200/50" },
                ].map(({ label, icon: Icon, to, color, bg, hoverGrad, border }) => (
                    <Link
                        key={label}
                        to={to}
                        className={`group flex flex-col items-center gap-4 p-6 rounded-[2rem] border border-white/80 bg-white/60 hover:bg-gradient-to-b hover:${hoverGrad} backdrop-blur-2xl shadow-[0_4px_15px_rgba(0,0,0,0.03)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.08)] transition-all duration-300 hover:-translate-y-2 relative overflow-hidden`}
                    >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/40 rounded-full blur-xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className={`w-16 h-16 rounded-[1.5rem] ${bg} flex items-center justify-center shadow-inner relative z-10 group-hover:scale-110 group-hover:-rotate-3 transition-all duration-300 border border-white/50`}>
                            <Icon className={`w-7 h-7 ${color}`} />
                        </div>
                        <span className="text-[14px] font-black text-slate-800 text-center tracking-tight relative z-10">{label}</span>
                    </Link>
                ))}
            </div>
        </div>
    );
}

