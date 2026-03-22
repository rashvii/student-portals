import React, { useState } from "react";
import axios from "axios";
import {
  FaFilePdf,
  FaEdit,
  FaCheckDouble,
  FaSave,
  FaUser,
  FaExclamationTriangle
} from "react-icons/fa";

const ReviewSubmit = ({
  formData,
  academics,
  publications,
  employment,
  research,
  referees,
  onEdit,
  downloadPDF,
  syncWithDB,
  isSubmitted,
  corrections = {},
  handleResubmit,
  resubmitting,
  isCorrectionMode
}) => {
  const [declared, setDeclared] = useState(false);

  const getFieldClass = (fieldName) => {
    if (corrections[fieldName]) return 'correction-highlight';
    return '';
  };

  return (
    <div className="review-container animate-fade-in p-2">

      {/* INFO ALERT */}
      <div className="alert alert-warning d-flex align-items-center small shadow-sm border-0 mb-4">
        <FaCheckDouble className="me-3 fs-4" />
        <div>
          <strong>Final Review:</strong> Please verify all details carefully.
          <br />
          After final submission, editing will be permanently disabled.
        </div>
      </div>

      {/* APPLICATION SUMMARY */}
      <div className="bg-white p-4 border shadow-sm rounded mb-4">

        <div className="text-center mb-4 border-bottom pb-3">
          <h5 className="fw-bold mb-1">FACULTY RECRUITMENT PORTAL 2026</h5>
          <p className="text-muted small mb-0">
            Application Summary / Acknowledgement
          </p>
        </div>

        {/* Status Banner */}
        {isSubmitted && (
          <div className="mb-4 text-center">
            <span className={`badge fs-6 px-3 py-2 ${formData.status === 'approved' ? 'bg-success' :
              formData.status === 'rejected' ? 'bg-danger' :
                formData.status === 'need_correction' ? 'bg-warning text-dark' :
                  formData.status === 'resubmitted' ? 'bg-info' :
                    'bg-warning text-dark'
              }`}>
              Status: {formData.status ? formData.status.replace('_', ' ').toUpperCase() : 'SUBMITTED'}
            </span>
            {formData.status === 'need_correction' && (
              <div className="alert alert-warning mt-2 small">
                <strong>Action Required:</strong> Please check the dashboard for specific corrections requested by the admin.
              </div>
            )}
          </div>
        )}

        {isCorrectionMode && corrections && Object.keys(corrections).length > 0 && (
          <div className="alert alert-danger mb-4 shadow-sm border-0">
            <h6 className="fw-bold mb-2 text-danger"><FaExclamationTriangle className="me-2" />Corrections Required</h6>
            <p className="small mb-2">The following sections require updates before resubmission:</p>
            <ul className="mb-0 small bg-white p-3 rounded border">
              {Object.entries(corrections).map(([field, remark]) => (
                <li key={field} className="mb-1">
                  <strong>{field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}:</strong> <span className="text-danger">{remark}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* PERSONAL DETAILS */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          1. PERSONAL INFORMATION
        </h6>

        <table className="table table-bordered table-sm small mb-4">
          <tbody>
            <tr>
              <th className="bg-light" style={{ width: '25%' }}>Full Name</th>
              <td className={getFieldClass('fullName')}>{formData.fullName || "N/A"}</td>
              <th className="bg-light" rowSpan="3" style={{ width: '15%' }}>Photo</th>
              <td rowSpan="3" className="text-center align-middle" style={{ width: '20%' }}>
                {formData.profilePhoto ? (
                  <div style={{ display: 'inline-block', border: '2px solid #dee2e6', borderRadius: 4, padding: 3 }}>
                    <img
                      src={formData.profilePhoto}
                      alt="Passport Photo"
                      style={{ width: 100, height: 120, objectFit: 'cover', display: 'block' }}
                    />
                    <div className="text-muted" style={{ fontSize: '0.65rem', marginTop: 3 }}>Passport Photo</div>
                  </div>
                ) : (
                  <div className="text-muted d-flex flex-column align-items-center" style={{ gap: 4 }}>
                    <FaUser size={36} />
                    <span style={{ fontSize: '0.7rem' }}>No Photo</span>
                  </div>
                )}
              </td>
            </tr>
            <tr>
              <th className="bg-light">Guardian Name</th>
              <td className={getFieldClass('guardianName')}>{formData.guardianName || "N/A"}</td>
            </tr>
            <tr>
              <th className="bg-light">Email</th>
              <td className={getFieldClass('email')}>{formData.email || "N/A"}</td>
            </tr>
            <tr>
              <th className="bg-light">Mobile</th>
              <td className={getFieldClass('mobile')}>
                {formData.mobileCode || '+91'} {formData.mobile || "N/A"}
              </td>
              <th className="bg-light">DOB</th>
              <td className={getFieldClass('dob')}>{formData.dob || "N/A"}</td>
            </tr>
            <tr>
              <th className="bg-light">Gender / Marital Status</th>
              <td>
                <span className={getFieldClass('gender')}>{formData.gender || "N/A"}</span> / <span className={getFieldClass('maritalStatus')}>{formData.maritalStatus || "N/A"}</span>
              </td>
              <th className="bg-light">Nationality</th>
              <td className={getFieldClass('nationality')}>{formData.nationality || "N/A"}</td>
            </tr>
            <tr>
              <th className="bg-light">Category / PwD</th>
              <td>
                <span className={getFieldClass('category')}>{formData.category || "N/A"}</span> / <span className={getFieldClass('isDisabled')}>{formData.isDisabled || "N/A"}</span>
              </td>
              <th className="bg-light">ID Number</th>
              <td className={getFieldClass('idNumber')}>{formData.idNumber || "N/A"}</td>
            </tr>
            <tr>
              <th className="bg-light">Current Address</th>
              <td colSpan="3" className={getFieldClass('currentAddress')}>{formData.currentAddress || "N/A"}</td>
            </tr>
            <tr>
              <th className="bg-light">Permanent Address</th>
              <td colSpan="3" className={getFieldClass('permanentAddress')}>{formData.permanentAddress || "N/A"}</td>
            </tr>
          </tbody>
        </table>

        {/* ACADEMICS */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          2. ACADEMIC DETAILS
        </h6>

        <table className="table table-bordered table-sm small text-center mb-4">
          <thead className="bg-light">
            <tr>
              <th>Degree</th>
              <th>University</th>
              <th>Year</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {academics.map((a, i) => (
              <tr key={i}>
                <td className={getFieldClass(`academic_${i}_degree`)}>{a.degree || "-"}</td>
                <td className={getFieldClass(`academic_${i}_univ`)}>{a.univ || "-"}</td>
                <td className={getFieldClass(`academic_${i}_yearOfPassing`)}>{a.yearOfPassing || "-"}</td>
                <td className={getFieldClass(`academic_${i}_result`)}>{a.result || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* PhD & Specialization Detailed View */}
        <div className="card bg-light border-0 p-3 mb-4 small">
          <div className="row g-2">
            <div className="col-md-4"><strong>PhD Status:</strong> {formData.phdStatus || "N/A"}</div>
            <div className="col-md-8"><strong>Specialization:</strong> {formData.specialization || "N/A"}</div>
            {formData.phdStatus === 'Awarded' && (
              <>
                <div className="col-12 mt-2"><strong>Thesis Title:</strong> {formData.phdTitle || "N/A"}</div>
                <div className="col-md-6 mt-1"><strong>University:</strong> {formData.phdUniv || "N/A"}</div>
                <div className="col-md-6 mt-1"><strong>Viva Date:</strong> {formData.phdVivaDate || "N/A"}</div>
              </>
            )}
          </div>
        </div>

        {/* 3. PUBLICATIONS */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          3. PUBLICATIONS
        </h6>
        <table className="table table-bordered table-sm small mb-4">
          <thead className="bg-light">
            <tr>
              <th>Title</th>
              <th>Journal</th>
              <th>Year</th>
            </tr>
          </thead>
          <tbody>
            {publications.map((p, i) => (
              <tr key={i}>
                <td>{p.title || "-"}</td>
                <td>{p.journal || "-"}</td>
                <td>{p.year || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* 4. EMPLOYMENT */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          4. EMPLOYMENT HISTORY
        </h6>
        <table className="table table-bordered table-sm small mb-4">
          <thead className="bg-light">
            <tr>
              <th>Organization</th>
              <th>Post</th>
              <th>From - To</th>
            </tr>
          </thead>
          <tbody>
            {employment.map((e, i) => (
              <tr key={i}>
                <td>{e.org || "-"}</td>
                <td>{e.post || "-"}</td>
                <td>{e.from || "-"} - {e.to || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* 5. RESEARCH */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          5. RESEARCH PROJECTS
        </h6>
        <table className="table table-bordered table-sm small mb-4">
          <thead className="bg-light">
            <tr>
              <th>Title</th>
              <th>Agency</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {research.map((r, i) => (
              <tr key={i}>
                <td>{r.title || "-"}</td>
                <td>{r.agency || "-"}</td>
                <td>{r.amount || "-"}</td>
                <td>{r.status || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Research & Teaching Statements Summary */}
        <div className="bg-light p-3 rounded mb-4 small border-start border-3 border-primary">
          <div className="mb-2"><strong>Research Interests:</strong> <p className="text-muted mb-0 mt-1">{formData.researchInterests || "N/A"}</p></div>
          <div className="mb-2"><strong>Research Statement:</strong> <p className="text-muted mb-0 mt-1">{formData.researchStatement || "N/A"}</p></div>
          <div className="mb-2"><strong>Teaching Statement:</strong> <p className="text-muted mb-0 mt-1">{formData.teachingStatement || "N/A"}</p></div>
          <div><strong>Suitability Statement:</strong> <p className="text-muted mb-0 mt-1">{formData.suitabilityStatement || "N/A"}</p></div>
        </div>

        {/* 6. REFEREES */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          6. REFEREES
        </h6>
        <div className="mb-4">
          {formData.needsReferees === 'Yes' ? (
            referees.filter(r => r.name || r.email).length > 0 ? (
              referees.filter(r => r.name || r.email).map((r, i) => (
                <div key={i} className="mb-2 p-2 border rounded bg-light small animate-fade-in">
                  <strong>{r.name || "Unnamed"}</strong> ({r.designation || "-"}, {r.org || "-"}) - {r.email || "-"}, {r.phone || "-"}
                </div>
              ))
            ) : (
              <div className="text-muted small p-2">No referee details provided.</div>
            )
          ) : (
            <div className="alert alert-secondary py-2 px-3 small mb-0 d-flex align-items-center gap-2">
              <FaCheckDouble className="text-secondary" />
              <span>Section skipped (Optional)</span>
            </div>
          )}
        </div>

        {/* 7. UPLOADED DOCUMENTS */}
        <h6 className="bg-light p-2 fw-bold small border-start border-4 border-primary">
          7. UPLOADED DOCUMENTS
        </h6>
        <p className="text-muted small mb-4">Please verify all uploaded documents before final submission.</p>

        <div className="row g-3">
          {[
            { label: "10th Marksheet", key: "tenthMarksheet" },
            { label: "12th Marksheet", key: "twelfthMarksheet" },
            { label: "UG Degree", key: "ugDegree" },
            { label: "PG Degree", key: "pgDegree" },
            { label: "PhD Degree", key: "phdDegree" },
            { label: "Experience Certs", key: "expCerts" },
            { label: "CV / Resume", key: "cv" },
            { label: "ID Proof", key: "idProof" },
          ].map(doc => (
            <div key={doc.key} className="col-md-6 col-lg-4">
              <div className="p-2 border rounded d-flex align-items-center justify-content-between bg-light small h-100">
                <span className="text-muted">{doc.label}</span>
                {formData[doc.key] ? (
                  <button
                    onClick={() => {
                      window.open(formData[doc.key], "_blank");
                    }}
                    className="btn btn-xs btn-outline-success py-0 px-2"
                    style={{ fontSize: '0.65rem' }}
                  >
                    View
                  </button>
                ) : (
                  <span className="text-danger fw-bold" style={{ fontSize: '0.65rem' }}>Missing</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* DECLARATION */}
        {(!isSubmitted || isCorrectionMode) && (
          <div className="form-check mt-3">
            <input
              className="form-check-input"
              type="checkbox"
              checked={declared}
              onChange={(e) => setDeclared(e.target.checked)}
            />
            <label className="form-check-label small">
              I hereby declare that the information furnished above is true and correct.
            </label>
          </div>
        )}
      </div>

      {/* ACTION BUTTONS */}
      <div className="d-flex justify-content-center gap-3 flex-wrap">

        {/* SAVE DRAFT */}
        {!isSubmitted && (
          <button
            className="btn btn-success px-4 d-flex align-items-center gap-2"
            onClick={() => syncWithDB(false)}
          >
            <FaSave /> Save Draft
          </button>
        )}

        {/* EDIT */}
        {!isSubmitted && (
          <button
            className="btn btn-outline-secondary px-4 d-flex align-items-center gap-2"
            onClick={onEdit}
          >
            <FaEdit /> Edit
          </button>
        )}

        {/* FINAL SUBMIT — ONE TIME ONLY */}
        {!isSubmitted && (
          <button
            className="btn btn-danger px-5 fw-bold d-flex align-items-center gap-2"
            disabled={!declared}
            onClick={() => {
              if (!declared) {
                alert("Please accept the declaration.");
                return;
              }
              syncWithDB(true); // 🔒 FINAL SUBMIT
            }}
          >
            <FaCheckDouble /> Final Submit
          </button>
        )}
      </div>

      {/* SUBMITTED MESSAGE */}
      {isSubmitted && (
        <div className="alert alert-success text-center mt-4 fw-semibold">
          ✅ Application submitted successfully.
        </div>
      )}

      {/* RESUBMIT APPLICATION */}
      {isCorrectionMode && (
        <div className="mt-4 text-center border-top pt-4">
          <p className="text-muted small mb-3">
            Please ensure you have addressed all requested corrections before resubmitting.
          </p>
          <button
            className="btn btn-success btn-lg px-5 rounded-pill shadow fw-bold animate-pulse"
            onClick={() => {
              if (!declared) {
                alert("Please accept the declaration before resubmitting.");
                return;
              }
              handleResubmit();
            }}
            disabled={resubmitting || !declared}
          >
            {resubmitting ? "Resubmitting..." : "Resubmit Application"}
          </button>
        </div>
      )}

    </div>
  );
};

export default ReviewSubmit;
