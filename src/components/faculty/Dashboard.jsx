import React from 'react';
import {
  FaArrowRight, FaFilePdf, FaGraduationCap, FaBook,
  FaBriefcase, FaUserCheck, FaExclamationTriangle, FaCheckCircle,
  FaTimesCircle, FaClock, FaRocket
} from 'react-icons/fa';

const Dashboard = ({
  formData,
  academics,
  publications,
  employment,
  referees,
  currentStep,
  steps,
  setView,
  downloadPDF,
  isSubmitted,
  status,
  applicantRemark,
  completionPercent: passedCompletionPercent,
  completedStepsCount,
  stepCompletionStatuses
}) => {

  const completionPercent = isSubmitted
    ? 100
    : (passedCompletionPercent !== undefined ? passedCompletionPercent : Math.round(((currentStep) / (steps.length - 1)) * 100));

  // Statistics
  const pubCount = publications.filter(p => p.title).length;
  const expCount = employment.filter(e => e.org).length;
  const eduCount = academics.filter(a => a.degree).length;
  const refCount = (referees || []).filter(r => r.name).length;

  return (
    <div className="dashboard-content animate-fade-in">

      {/* ================= HEADER ================= */}
      <div className="d-flex justify-content-between align-items-end mb-4">
        <div>
          <h2 className="fw-bold text-dark mb-1 d-flex align-items-center gap-3">
            Welcome, {formData.fullName || 'Future Faculty'} <span className="fs-5">👋</span>
          </h2>
          <p className="text-secondary mb-0">
            Your application dashboard. Track status and complete your profile.
          </p>
        </div>
        <div className="text-end">
          <div className="d-flex align-items-center gap-2 mb-1 justify-content-end">
            <span className="badge bg-white text-primary border px-3 py-2 rounded-pill shadow-sm">
              ID: FAC-2026-{formData.idNumber?.slice(-4) || 'OPEN'}
            </span>
          </div>
          <small className="text-muted fw-medium">Synced: {new Date().toLocaleTimeString()}</small>
        </div>
      </div>

      {/* ================= STATS ROW (MOVED UP) ================= */}
      <div className="row g-3 mb-4">
        <StatCard title="Academic Degrees" value={eduCount} icon={<FaGraduationCap />} color="info" />
        <StatCard title="Publications" value={pubCount} icon={<FaBook />} color="warning" />
        <StatCard title="Experience" value={expCount} icon={<FaBriefcase />} color="success" />
        <StatCard title="Referees" value={refCount} icon={<FaUserCheck />} color="primary" />
      </div>

      {/* ================= ALERTS ================= */}
      {applicantRemark && status === "need_correction" && (
        <div className="alert alert-warning border-0 shadow-sm rounded-4 p-4 mb-4 d-flex align-items-start gap-3">
          <div className="bg-warning text-white p-2 rounded-circle shadow-sm mt-1">
            <FaExclamationTriangle />
          </div>
          <div>
            <h5 className="fw-bold text-dark mb-1">Action Required</h5>
            <p className="mb-3 text-secondary">
              Admin has requested changes to your application. Please review the remarks below and update your form.
            </p>
            <div className="bg-white p-3 rounded-3 border border-warning-subtle text-dark fw-medium mb-3">
              "{applicantRemark}"
            </div>
            <button
              className="btn btn-warning text-dark fw-bold px-4"
              onClick={() => setView("application-status")}
            >
              Fix & Resubmit
            </button>
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT ROW ================= */}
      <div className="row g-4 mb-5">

        {/* ================= PROGRESS CARD (LEFT - WIDER) ================= */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm rounded-4 p-5 h-100 bg-white">

            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h4 className="fw-bold text-dark">Your Progress</h4>
                <p className="text-muted mb-0">
                  {completedStepsCount !== undefined
                    ? `${completedStepsCount} of ${steps.length - 1} steps completed`
                    : `Complete all ${steps.length - 1} steps to finalize.`}
                </p>
              </div>
              <div className="text-end">
                <h1 className="fw-bold text-primary mb-0">{completionPercent}%</h1>
              </div>
            </div>

            <div className="progress mb-5" style={{ height: "12px", borderRadius: "20px" }}>
              <div className="progress-bar" style={{ width: `${completionPercent}%` }}></div>
            </div>

            <div className="row g-3">
              {steps.map((s, i) => {
                const isComplete = stepCompletionStatuses ? stepCompletionStatuses[i] : (i <= currentStep);
                const isActive = i === currentStep;

                return (
                  <div key={i} className="col-6 col-md-3">
                    <div
                      className={`p-3 rounded-3 border text-center transition-all ${isComplete ? "border-success bg-success-subtle text-success fw-bold" : isActive ? "border-primary bg-primary-subtle text-primary fw-bold" : "border-light bg-light text-muted"} text-truncate`}
                      title={s}
                    >
                      <small style={{ fontSize: "0.75rem" }}>{s}</small>
                    </div>
                  </div>
                );
              })}
            </div>

            {isSubmitted && (
              <div className="mt-4 pt-4 border-top text-center">
                <button className="btn btn-outline-dark fw-bold px-4 py-2" onClick={downloadPDF}>
                  <FaFilePdf className="me-2" /> Download Application PDF
                </button>
              </div>
            )}

          </div>
        </div>

        {/* ================= STATUS CARD (RIGHT - NARROWER) ================= */}
        <div className="col-lg-4">
          <div
            className={`card border-0 shadow-lg rounded-4 p-4 h-100 position-relative overflow-hidden text-white`}
            style={{
              background: status === "approved" ? "linear-gradient(135deg, #059669 0%, #10b981 100%)" :
                status === "rejected" ? "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)" :
                  status === "need_correction" ? "linear-gradient(135deg, #d97706 0%, #f59e0b 100%)" :
                    isSubmitted ? "linear-gradient(135deg, #0891b2 0%, #22d3ee 100%)" :
                      "linear-gradient(135deg, #1e293b 0%, #334155 100%)"
            }}
          >
            {/* Background Texture */}
            <div className="position-absolute top-0 start-0 w-100 h-100 opacity-10"
              style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "20px 20px" }}></div>

            <div className="position-relative z-1 d-flex flex-column h-100 justify-content-center text-center">
              <div className="mb-4">
                <div className="bg-white bg-opacity-20 p-4 rounded-circle d-inline-block backdrop-blur shadow">
                  {status === "approved" && <FaCheckCircle size={40} />}
                  {status === "rejected" && <FaTimesCircle size={40} />}
                  {status === "need_correction" && <FaExclamationTriangle size={40} />}
                  {(status === "pending" || status === "seen") && <FaClock size={40} />}
                  {(status === "draft" || !status) && <FaRocket size={40} />}
                </div>
              </div>

              <h6 className="text-uppercase opacity-75 fw-bold letter-spacing-2 mb-2">Status</h6>
              <h3 className="fw-bolder mb-3">
                {status === "approved" && "SELECTED"}
                {status === "rejected" && "REJECTED"}
                {status === "need_correction" && "CHANGES NEEDED"}
                {(status === "pending" || status === "seen") && "UNDER REVIEW"}
                {(status === "draft" || !status) && "DRAFT"}
              </h3>


              {(!status && !isSubmitted) && (
                <button className="btn btn-light text-dark fw-bold px-4 py-2 rounded-pill shadow-sm mx-auto w-100" onClick={() => setView('form')}>
                  Continue <FaArrowRight className="ms-1" />
                </button>
              )}

              <div className="mt-3 pt-3 border-top border-white border-opacity-25 small opacity-75">
                Deadline: 15 Mar 2026
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= STAT CARD ================= */
const StatCard = ({ title, value, icon, color }) => (
  <div className="col-md-3">
    <div className="card border-0 shadow-sm rounded-4 p-4 bg-white h-100 hover-lift transition-all">
      <div className="d-flex align-items-center gap-3">
        <div className={`p-3 rounded-circle bg-${color}-subtle text-${color} fs-4`}>
          {icon}
        </div>
        <div>
          <h3 className="fw-bold mb-0 text-dark">{value}</h3>
          <p className="text-muted small mb-0 fw-medium">{title}</p>
        </div>
      </div>
    </div>
  </div>
);

export default Dashboard;
