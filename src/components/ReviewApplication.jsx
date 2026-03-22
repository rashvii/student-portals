import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useFormContext } from "../context/FormContext";
import {
    CheckCircle,
    User,
    BookOpen,
    GraduationCap,
    Award,
    ArrowLeft,
    Send,
    Loader2,
    FileText,
    ExternalLink,
    ShieldCheck,
    Sparkles,
} from "lucide-react";

// ─── helpers ────────────────────────────────────────────────────────────────
const camel = (s) =>
    s
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (m) => m.toUpperCase())
        .trim();

const isEmpty = (v) =>
    v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

// ─── sub-components ─────────────────────────────────────────────────────────
function SectionCard({ icon: Icon, title, color, children }) {
    return (
        <div
            className="relative rounded-2xl border overflow-hidden"
            style={{
                background: "rgba(255,255,255,0.7)",
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                borderColor: "rgba(255,255,255,0.45)",
                boxShadow: "0 8px 32px rgba(99,102,241,0.07)",
            }}
        >
            {/* Top accent strip */}
            <div className={`h-1 w-full ${color}`} />

            <div className="p-6">
                {/* Header row */}
                <div className="flex items-center gap-3 mb-5">
                    <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md ${color}`}
                    >
                        <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">{title}</h3>
                </div>
                {children}
            </div>
        </div>
    );
}

function DataRow({ label, value }) {
    if (isEmpty(value)) return null;
    return (
        <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 py-2 border-b border-slate-100 last:border-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide w-40 shrink-0">
                {label}
            </span>
            <span className="text-sm font-medium text-slate-700 break-words">
                {String(value)}
            </span>
        </div>
    );
}

function FileRow({ label, files }) {
    if (!files || files.length === 0) return null;
    return (
        <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 py-2 border-b border-slate-100 last:border-0">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide w-40 shrink-0">
                {label}
            </span>
            <div className="flex flex-wrap gap-2">
                {files.map((f, i) => (
                    <a
                        key={i}
                        href={f.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-full transition-colors"
                    >
                        <FileText className="w-3 h-3" />
                        {f.name || `File ${i + 1}`}
                        <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                ))}
            </div>
        </div>
    );
}

// ─── main component ──────────────────────────────────────────────────────────
export default function ReviewApplication() {
    const { formData, submitApplication, submitCorrections, isCorrectionMode, isSubmitting, submitError } =
        useFormContext();
    const navigate = useNavigate();
    const [agreed, setAgreed] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const sd = formData.studentDetails || {};
    const ad = formData.admission || {};
    const ed = formData.education || {};
    const ac = formData.activities || {};

    const handleFinalSubmit = async () => {
        if (!agreed) return;
        try {
            // If in correction mode, submit corrections so status becomes 'correction_submitted'
            // Otherwise, do a fresh submit
            if (isCorrectionMode) {
                await submitCorrections();
            } else {
                await submitApplication();
            }
            setSubmitted(true);
            setTimeout(() => navigate("/submit"), 1800);
        } catch (err) {
            console.error("Submission error:", err);
        }
    };

    // ─── Success flash ──────────────────────────────────────────────────────
    if (submitted) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6 animate-in fade-in duration-500">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-2xl shadow-emerald-200 animate-bounce">
                    <CheckCircle className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-800">
                    Submitting your application…
                </h2>
                <p className="text-slate-500">Hang tight, we're sending your details!</p>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen pb-24 animate-fade-in-up"
            style={{
                background:
                    "linear-gradient(135deg, #f0f4ff 0%, #faf5ff 50%, #f0fdf4 100%)",
            }}
        >
            <div className="max-w-4xl mx-auto px-4 py-8">
                {/* ── Page Header ── */}
                <div className="mb-8 animate-slide-down">
                    <Link
                        to="/activities"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors mb-5 group"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Back to Activities
                    </Link>

                    <div
                        className="relative rounded-[2rem] overflow-hidden p-8 text-white shadow-2xl shadow-indigo-200"
                        style={{
                            background:
                                "linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)",
                        }}
                    >
                        {/* decorative blobs */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-2xl" />

                        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div>
                                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-semibold mb-4">
                                    <Sparkles className="w-4 h-4" />
                                    Final Step
                                </div>
                                <h1 className="text-3xl md:text-4xl font-extrabold leading-tight">
                                    Review Your Application
                                </h1>
                                <p className="mt-2 text-indigo-200 text-sm max-w-lg">
                                    Please double-check all the details below before submitting.
                                </p>
                            </div>

                            <div className="shrink-0">
                                <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center shadow-inner backdrop-blur-sm">
                                    <ShieldCheck className="w-10 h-10 text-white" />
                                </div>
                            </div>
                        </div>

                        {/* Step indicators */}
                        <div className="relative z-10 flex items-center gap-2 mt-6 text-xs text-indigo-200 font-semibold">
                            {["Personal", "Admission", "Education", "Activities", "Review"].map(
                                (s, i, arr) => (
                                    <React.Fragment key={s}>
                                        <span
                                            className={
                                                s === "Review"
                                                    ? "bg-white text-indigo-700 px-3 py-1 rounded-full"
                                                    : "opacity-60"
                                            }
                                        >
                                            {s}
                                        </span>
                                        {i < arr.length - 1 && (
                                            <span className="opacity-40">›</span>
                                        )}
                                    </React.Fragment>
                                )
                            )}
                        </div>
                    </div>
                </div>

                {/* ── SECTIONS ── */}
                <div className="space-y-6">

                    {/* Personal Details */}
                    <SectionCard
                        icon={User}
                        title="Personal Details"
                        color="bg-gradient-to-r from-blue-500 to-indigo-600"
                        editRoute="/student-details"
                    >
                        {sd.photoUrl && (
                            <div className="mb-4">
                                <img
                                    src={sd.photoUrl}
                                    alt="Student"
                                    className="w-20 h-20 rounded-xl object-cover border-2 border-indigo-100 shadow"
                                />
                            </div>
                        )}
                        <DataRow label="Full Name" value={sd.fullName} />
                        <DataRow label="Email" value={sd.email} />
                        <DataRow label="Mobile" value={sd.mobile ? `+91 ${sd.mobile}` : ""} />
                        <DataRow label="Date of Birth" value={sd.dob} />
                        <DataRow label="Gender" value={sd.gender} />
                        <DataRow label="Blood Group" value={sd.bloodGroup} />
                        <DataRow label="Parent Name" value={sd.parentName} />
                        <DataRow label="Parent Contact" value={sd.parentContact ? `+91 ${sd.parentContact}` : ""} />
                        <DataRow label="Address" value={sd.address} />
                        <DataRow label="Category" value={sd.category} />
                        <DataRow label="Aadhar Number" value={sd.aadharNumber} />
                    </SectionCard>

                    {/* Admission Details */}
                    <SectionCard
                        icon={BookOpen}
                        title="Admission Details"
                        color="bg-gradient-to-r from-violet-500 to-purple-600"
                        editRoute="/admission"
                    >
                        <DataRow label="Course" value={ad.course} />
                        <DataRow label="Branch" value={ad.branch} />
                        <DataRow label="USN" value={ad.usn} />
                        <DataRow label="Academic Year" value={ad.academicYear} />
                        <DataRow label="Admission Date" value={ad.admissionDate} />
                        <DataRow label="Admission Type" value={ad.admissionType} />
                        <DataRow label="Fee Structure" value={ad.feeStructure} />
                        <DataRow label="Quota" value={ad.quota} />
                    </SectionCard>

                    {/* Education History */}
                    <SectionCard
                        icon={GraduationCap}
                        title="Education History"
                        color="bg-gradient-to-r from-pink-500 to-rose-600"
                        editRoute="/education"
                    >
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                            10th Standard
                        </p>
                        <DataRow label="School" value={ed.school10} />
                        <DataRow label="Board" value={ed.board10} />
                        <DataRow label="Year" value={ed.year10} />
                        <DataRow label="Percentage" value={ed.percentage10 ? `${ed.percentage10}%` : null} />

                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-4 mb-2">
                            12th / Diploma
                        </p>
                        <DataRow label="College" value={ed.college12} />
                        <DataRow label="Stream" value={ed.stream12} />
                        <DataRow label="Year" value={ed.year12} />
                        <DataRow label="Percentage" value={ed.percentage12 ? `${ed.percentage12}%` : null} />
                    </SectionCard>

                    {/* Activities */}
                    <SectionCard
                        icon={Award}
                        title="Activities & Professional Growth"
                        color="bg-gradient-to-r from-amber-500 to-orange-600"
                        editRoute="/activities"
                    >
                        <DataRow label="Certifications" value={ac.certifications} />
                        <DataRow label="Workshops" value={ac.workshops} />
                        <DataRow label="Internships" value={ac.internships} />
                        <DataRow label="Projects" value={ac.projects} />
                        <DataRow label="Sports / Cultural" value={ac.sports} />

                        {/* Uploaded files */}
                        <div className="mt-3 space-y-1">
                            <FileRow label="Cert. Docs" files={ac.certificationFiles} />
                            <FileRow label="Workshop Docs" files={ac.workshopFiles} />
                            <FileRow label="Internship Certs" files={ac.internshipFiles} />
                            <FileRow label="Project Docs" files={ac.projectFiles} />
                            <FileRow label="Sport / Cultural" files={ac.sportFiles} />
                        </div>
                    </SectionCard>
                </div>

                {/* ── Declaration + Submit ── */}
                <div
                    className="mt-8 rounded-[2rem] p-8 border bg-white/80 backdrop-blur-xl transition-all"
                    style={{
                        borderColor: "rgba(99,102,241,0.15)",
                        boxShadow: "0 8px 40px rgba(99,102,241,0.10)",
                    }}
                >
                    <h2 className="text-lg font-extrabold text-slate-800 mb-2 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-indigo-600" /> Declaration
                    </h2>
                    <p className="text-sm text-slate-500 mb-5 leading-relaxed">
                        I hereby declare that all the information provided in this
                        application is true and correct to the best of my knowledge. I
                        understand that any false information may result in the cancellation
                        of my application.
                    </p>

                    <label className="flex items-center gap-3 cursor-pointer group mb-6">
                        <div
                            onClick={() => setAgreed(!agreed)}
                            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${agreed
                                ? "bg-indigo-600 border-indigo-600 shadow-lg shadow-indigo-200"
                                : "border-slate-300 group-hover:border-indigo-400"
                                }`}
                        >
                            {agreed && <CheckCircle className="w-4 h-4 text-white" />}
                        </div>
                        <span className="text-sm font-medium text-slate-700">
                            I confirm that the above information is accurate and complete.
                        </span>
                    </label>

                    {submitError && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
                            {submitError}
                        </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3">
                        <Link
                            to="/activities"
                            className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border-2 border-slate-200 text-slate-600 font-semibold hover:border-slate-300 hover:bg-slate-50 transition-all"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Go Back
                        </Link>

                        <button
                            onClick={handleFinalSubmit}
                            disabled={!agreed || isSubmitting}
                            className={`flex-1 flex items-center justify-center gap-3 px-8 py-3.5 rounded-xl font-bold text-white text-base transition-all duration-300 shadow-xl ${agreed && !isSubmitting
                                ? "bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 hover:from-indigo-700 hover:to-purple-800 hover:shadow-indigo-300 hover:-translate-y-0.5 active:scale-[0.98]"
                                : "bg-slate-300 cursor-not-allowed shadow-none"
                                }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Submitting…
                                </>
                            ) : (
                                <>
                                    <Send className="w-5 h-5" />
                                    Submit Application
                                    <Sparkles className="w-4 h-4 opacity-80" />
                                </>
                            )}
                        </button>
                    </div>

                    {!agreed && (
                        <p className="text-xs text-center text-slate-400 mt-3">
                            Please check the declaration above to enable submission.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
