import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle, Home, Sparkles, FileText, Clock, Loader2, ArrowRight } from "lucide-react";
import { useFormContext } from "../context/FormContext";

// Statuses that mean the student HAS actually submitted
const SUBMITTED_STATUSES = ["submitted", "pending", "under_review", "approved", "rejected", "correction_submitted"];

export default function Submit() {
  const { formData, fetchApplicationData } = useFormContext();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch the latest data from backend to get current status
    const init = async () => {
      await fetchApplicationData();
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!loading) {
      const status = formData.status;
      if (!SUBMITTED_STATUSES.includes(status)) {
        // Not actually submitted — redirect to the review page so they can submit
        navigate("/review", { replace: true });
      } else {
        // Trigger the fade-in animation
        setTimeout(() => setShow(true), 100);
      }
    }
  }, [loading, formData.status]);

  // While checking status, show a spinner
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center"
        style={{ background: "linear-gradient(135deg, #f0f4ff 0%, #faf5ff 50%, #f0fdf4 100%)" }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Checking your application status…</p>
        </div>
      </div>
    );
  }

  // If status is not submitted, we're navigating away — show nothing
  if (!SUBMITTED_STATUSES.includes(formData.status)) {
    return null;
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{
        background:
          "linear-gradient(135deg, #f0f4ff 0%, #faf5ff 50%, #f0fdf4 100%)",
      }}
    >
      <div
        className={`w-full max-w-lg transform transition-all duration-700 ${show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
      >
        {/* Card */}
        <div
          className="rounded-3xl overflow-hidden shadow-2xl border"
          style={{
            background: "rgba(255,255,255,0.80)",
            backdropFilter: "blur(20px)",
            borderColor: "rgba(99,102,241,0.15)",
          }}
        >
          {/* Top gradient banner */}
          <div
            className="relative h-36 flex items-center justify-center overflow-hidden"
            style={{
              background:
                "linear-gradient(135deg, #6366f1 0%, #8b5cf6 60%, #a855f7 100%)",
            }}
          >
            {/* blobs */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-xl" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/4 blur-xl" />

            <div className="relative z-10 w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-xl">
              <CheckCircle className="w-11 h-11 text-green-500" />
            </div>
          </div>

          <div className="p-8 text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 text-xs font-bold px-4 py-1.5 rounded-full border border-emerald-100 mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Application Submitted!
            </div>

            <h2 className="text-2xl font-extrabold text-slate-800 mb-3">
              You're all set 🎉
            </h2>
            <p className="text-slate-500 text-sm max-w-sm mx-auto leading-relaxed mb-8">
              Your information has been securely submitted. Our team will review
              your application and reach out to you soon.
            </p>

            {/* What's next */}
            <div
              className="text-left rounded-2xl p-5 mb-8 space-y-3 border"
              style={{
                background: "rgba(99,102,241,0.04)",
                borderColor: "rgba(99,102,241,0.12)",
              }}
            >
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                What happens next?
              </p>
              {[
                { icon: Clock, text: "You'll receive a confirmation email within 24 hours" },
                { icon: FileText, text: "Our admissions team will review your application" },
                { icon: CheckCircle, text: "You can track status in 'My Application'" },
              ].map(({ icon: Icon, text }, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-indigo-600" />
                  </div>
                  <p className="text-sm text-slate-600">{text}</p>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-700 text-white font-bold rounded-xl hover:from-indigo-700 hover:to-purple-800 hover:-translate-y-0.5 transition-all shadow-xl shadow-indigo-200"
              >
                <Home className="w-5 h-5" />
                Go to Dashboard
              </Link>
              <Link
                to="/my-application"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 border-2 border-indigo-200 text-indigo-700 font-bold rounded-xl hover:bg-indigo-50 transition-all"
              >
                <ArrowRight className="w-5 h-5" />
                Track Status
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
