import React from 'react';
import {
    FileText, Clock, CheckCircle, AlertCircle, RefreshCw, CheckCheck, XCircle, Edit3, ChevronRight, Sparkles, Info, Bell
} from 'lucide-react';

const STATUS = {
    draft: { label: "Draft", color: "#6b7280", bg: "#f3f4f6", icon: FileText, step: -1 },
    submitted: { label: "Submitted", color: "#3b82f6", bg: "#eff6ff", icon: CheckCircle, step: 0 },
    pending: { label: "Submitted", color: "#3b82f6", bg: "#eff6ff", icon: CheckCircle, step: 0 },
    seen: { label: "Under Review", color: "#f59e0b", bg: "#fffbeb", icon: Clock, step: 1 },
    approved: { label: "Approved 🎉", color: "#10b981", bg: "#ecfdf5", icon: CheckCheck, step: 3 },
    need_correction: { label: "Correction Needed", color: "#ef4444", bg: "#fef2f2", icon: AlertCircle, step: 1 },
    resubmitted: { label: "Resubmitted", color: "#8b5cf6", bg: "#f5f3ff", icon: RefreshCw, step: 2 },
    rejected: { label: "Application Declined", color: "#dc2626", bg: "#fef2f2", icon: XCircle, step: 3 },
};

const TIMELINE = [
    { key: "submitted", title: "Application Submitted", desc: "Your application has been received." },
    { key: "seen", title: "Initial Screening", desc: "Recruitment cell is verifying your details." },
    { key: "resubmitted", title: "Corrections Resubmitted", desc: "You resubmitted your updated information.", conditional: true },
    { key: "decision", title: "Final Outcome", desc: "Final decision will appear here." },
];

export default function TrackApplication({ status, isSubmitted, applicantRemark, corrections }) {

    let statusKey = status || "draft";
    if (statusKey === "pending") statusKey = "submitted";

    const hasRejections = corrections && Object.keys(corrections).length > 0;

    const cfg = STATUS[statusKey] || STATUS.draft;
    const StatusIcon = cfg.icon;

    const getStepIdx = (s) => {
        const map = {
            draft: -1, submitted: 0, pending: 0,
            seen: 1, need_correction: 1,
            resubmitted: 2,
            approved: 3, rejected: 3,
        };
        return map[s] ?? 0;
    };

    const currentStepIdx = getStepIdx(statusKey);
    const visibleTimeline = TIMELINE.filter(s => !s.conditional || statusKey === "resubmitted");

    if (!isSubmitted && statusKey === "draft") {
        return (
            <div className="max-w-2xl mx-auto py-20 text-center px-4 animate-fade-in-up">
                <div className="rounded-3xl p-12 border-2 border-dashed border-indigo-100 bg-indigo-50/30">
                    <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                        <FileText className="w-10 h-10 text-indigo-600" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">No Application Submitted Yet</h2>
                    <p className="text-gray-500 mb-8 max-w-sm mx-auto text-sm leading-relaxed">
                        Please fill out all the necessary sections and submit your application to track its progress here.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6 px-4 py-8 animate-fade-in-up">
            {/* ── Status Hero Card ─────────────────────────────────────────────── */}
            <div className="rounded-3xl overflow-hidden shadow-md border" style={{ borderColor: `${cfg.color}22` }}>
                <div className="px-7 py-5 flex items-center justify-between" style={{ background: `linear-gradient(135deg, ${cfg.color}18 0%, ${cfg.color}08 100%)`, borderBottom: `1px solid ${cfg.color}22` }}>
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm" style={{ background: cfg.bg }}>
                            <StatusIcon className="w-6 h-6" style={{ color: cfg.color }} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-0.5">Application Status</p>
                            <div className="flex items-center gap-2">
                                <span className="text-lg font-extrabold transition-all" style={{ color: cfg.color }}>
                                    {cfg.label}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                            </span>
                            <span className="text-xs text-gray-400 font-medium">Live Status</span>
                        </div>
                    </div>
                </div>

                <div className="bg-white/90 backdrop-blur-md px-7 py-5 shadow-inner">
                    {statusKey === "submitted" && (
                        <div className="flex items-start gap-3 text-sm text-blue-700">
                            <Info className="w-4 h-4 mt-0.5 shrink-0" />
                            <p>Your application is in the queue. You'll be notified once a reviewer picks it up.</p>
                        </div>
                    )}
                    {statusKey === "seen" && (
                        <div className="flex items-start gap-3 text-sm text-amber-700">
                            <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                            <p>Our recruitment cell is verifying your details. This usually takes a few business days.</p>
                        </div>
                    )}
                    {statusKey === "approved" && (
                        <div className="flex items-start gap-3 text-sm text-emerald-700">
                            <Sparkles className="w-4 h-4 mt-0.5 shrink-0" />
                            <p>Congratulations! You have been shortlisted for the interview. Check your email for next steps.</p>
                        </div>
                    )}
                    {statusKey === "resubmitted" && (
                        <div className="flex items-start gap-3 text-sm text-violet-700">
                            <RefreshCw className="w-4 h-4 mt-0.5 shrink-0" />
                            <p>Your corrections have been submitted. Our team will review the updated information shortly.</p>
                        </div>
                    )}
                    {statusKey === "rejected" && (
                        <div className="flex items-start gap-3 text-sm text-red-700">
                            <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            <p>We regret to inform you that your application was not shortlisted this time.</p>
                        </div>
                    )}
                    {statusKey === "need_correction" && (
                        <div className="flex items-start gap-3 text-sm text-red-700">
                            <Bell className="w-4 h-4 mt-0.5 shrink-0" />
                            <p>Some fields need attention. Please review and update the highlighted sections, then submit corrections.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* ── Correction Action Card ───────────────────── */}
            {statusKey === "need_correction" && (
                <div className="rounded-3xl border overflow-hidden shadow-sm border-red-200">
                    <div className="bg-red-50 px-6 py-4 flex items-center gap-3 border-b border-red-100">
                        <div className="w-9 h-9 bg-red-100 rounded-xl flex items-center justify-center">
                            <AlertCircle className="w-5 h-5 text-red-600" />
                        </div>
                        <div>
                            <p className="font-bold text-red-800 text-sm">
                                Corrections Requested
                            </p>
                            <p className="text-xs text-red-500">Go to the respective form tabs to address these notes.</p>
                        </div>
                    </div>
                    <div className="bg-white divide-y divide-gray-50">
                        {applicantRemark && (
                            <div className="px-6 py-4">
                                <p className="text-sm font-semibold text-gray-900 mb-1">General Remark:</p>
                                <p className="text-sm text-gray-600">{applicantRemark}</p>
                            </div>
                        )}
                        {hasRejections && Object.entries(corrections).map(([field, remark], i) => (
                            <div key={i} className="flex items-center gap-4 px-6 py-4">
                                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                                    <Edit3 className="w-4 h-4 text-red-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-900 text-sm">{field}</p>
                                    <p className="text-xs text-red-600 mt-0.5 break-words">Note: {remark}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Timeline ─────────────────────────────────────────────────────── */}
            <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] border border-white shadow-xl shadow-indigo-100/50 px-8 py-8">
                <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-6">Application Journey</p>
                <div className="relative mt-2">
                    <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gray-100" />
                    <div className="space-y-0">
                        {visibleTimeline.map((step) => {
                            const stepActualIdx = getStepIdx(step.key === "decision" ? statusKey : (step.key === "resubmitted" ? "resubmitted" : step.key));

                            const isReached = step.key === "decision" ? ["approved", "rejected"].includes(statusKey)
                                : step.key === "resubmitted" ? statusKey === "resubmitted"
                                    : currentStepIdx >= getStepIdx(step.key);

                            const isCurrent = step.key === "decision" ? ["approved", "rejected"].includes(statusKey)
                                : step.key === "resubmitted" ? statusKey === "resubmitted"
                                    : currentStepIdx === getStepIdx(step.key);

                            let label = step.title;
                            let desc = step.desc;
                            let dotColor = isReached ? "#6366f1" : "#e5e7eb";
                            let dotIcon = isReached ? <CheckCircle className="w-4 h-4 text-white" /> : null;

                            if (step.key === "decision") {
                                if (statusKey === "approved") {
                                    label = "Approved 🎉"; desc = "Congratulations! You have been shortlisted.";
                                    dotColor = "#10b981"; dotIcon = <CheckCheck className="w-4 h-4 text-white" />;
                                } else if (statusKey === "rejected") {
                                    label = "Application Declined"; desc = "We regret to inform you that your application was not shortlisted.";
                                    dotColor = "#ef4444"; dotIcon = <XCircle className="w-4 h-4 text-white" />;
                                }
                            }

                            if (step.key === "seen" && statusKey === "need_correction") {
                                desc = "Reviewer found fields that need correction.";
                            }

                            if (step.key === "resubmitted") {
                                dotColor = "#8b5cf6"; dotIcon = <RefreshCw className="w-4 h-4 text-white" />;
                            }

                            return (
                                <div key={step.key} className="relative flex gap-5 pb-7 last:pb-0">
                                    <div className="relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-500 shadow-sm" style={{ background: dotColor, boxShadow: isCurrent ? `0 0 0 4px ${dotColor}30` : undefined }}>
                                        {dotIcon || <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />}
                                    </div>
                                    <div className="pt-1.5 flex-1">
                                        <p className="font-bold text-sm" style={{ color: isReached ? "#111827" : "#9ca3af" }}>{label}</p>
                                        <p className="text-xs mt-0.5" style={{ color: isReached ? "#6b7280" : "#d1d5db" }}>{desc}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

        </div>
    );
}
