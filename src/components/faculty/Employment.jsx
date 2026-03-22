import React from 'react';
import { FaPlus, FaTrash, FaBriefcase, FaHistory, FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { filters } from '../../utils/facultyValidation';

// Sub-component for the Visual Timeline
const ExperienceTimeline = ({ employment }) => (
  <div className="timeline-wrapper mb-4 p-3 border-0 rounded bg-white shadow-sm animate-fade-in">
    <h6 className="text-primary small fw-bold mb-3 d-flex align-items-center">
      <FaHistory className="me-2" /> CAREER PATH VISUALIZATION
    </h6>
    <div className="d-flex align-items-center overflow-auto py-2 custom-scrollbar">
      {employment.map((exp, i) => (
        <React.Fragment key={i}>
          <div className="text-center px-2" style={{ minWidth: "150px" }}>
            <div className="badge bg-primary rounded-pill mb-2 px-3">
              {exp.from ? exp.from.split('-')[0] : 'Start'} — {exp.to ? exp.to.split('-')[0] : 'Present'}
            </div>
            <div className="small fw-bold text-dark text-truncate px-1">
              {exp.org || 'Organization'}
            </div>
            <div className="text-muted small italic" style={{ fontSize: '0.75rem' }}>
              {exp.post || 'Position'}
            </div>
          </div>
          {i < employment.length - 1 && (
            <div className="flex-grow-1 border-top border-primary border-2 opacity-25" style={{ minWidth: "40px" }}></div>
          )}
        </React.Fragment>
      ))}
    </div>
  </div>
);

const Employment = ({ formData, handleInput, employment, setEmployment, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {} }) => {

  const addRow = () => {
    setEmployment([...employment, { org: '', post: '', from: '', to: '' }]);
  };

  const removeRow = (index) => {
    if (employment.length > 1) {
      setEmployment(employment.filter((_, i) => i !== index));
    }
  };

  const handleUpdate = (index, field, value) => {
    let filteredValue = value;
    if (field === 'org' || field === 'post') filteredValue = filters.name(value);

    const updated = employment.map((item, i) =>
      i === index ? { ...item, [field]: filteredValue } : item
    );
    setEmployment(updated);
  };

  // Maps new field key → old row-level key for backwards compat (employment_0 → old admin format)
  const oldRowKey = (fn) => fn.replace(/^employment_(\d+)_.*$/, 'employment_$1');

  const getFieldClass = (fieldName, type = 'input') => {
    const baseClass = type === 'select' ? 'form-select' : 'form-control';
    if (errors[fieldName]) return `${baseClass} is-invalid shadow-sm border-danger`;
    if (corrections[fieldName] || corrections[oldRowKey(fieldName)]) return `${baseClass} correction-highlight`;
    if (isCorrectionMode && !corrections[fieldName] && !corrections[oldRowKey(fieldName)]) return `${baseClass} field-locked`;
    if (verification[fieldName]?.status === 'match') return `${baseClass} border-success`;
    return baseClass;
  };

  const isFieldDisabled = (fieldName) => {
    if (isCorrectionMode) return !corrections[fieldName] && !corrections[oldRowKey(fieldName)];
    return isReadOnly;
  };

  // Disable add/remove in correction mode
  const isActionDisabled = isCorrectionMode || isReadOnly;

  const FieldStatusMessage = ({ fieldName }) => {
    const remark = corrections[fieldName] || corrections[oldRowKey(fieldName)];
    if (remark) {
      return <div className="correction-message"><FaExclamationCircle /> {remark}</div>;
    }
    if (errors[fieldName]) {
      const msg = errors[fieldName];
      const isGeneric = msg === 'Required.' || msg === 'Required' || msg.startsWith('This field is required');
      if (isGeneric) return null;
      return <div className="text-danger small mt-1 d-flex align-items-center gap-1"><FaExclamationCircle /> {msg}</div>;
    }
    if (verification[fieldName]?.status === 'match') {
      const isResubmitted = verification[fieldName]?.resubmitted;
      return <div className="text-success small mt-1 d-flex align-items-center gap-1"><FaCheckCircle /> {isResubmitted ? 'updated' : 'Verified'}</div>;
    }
    return null;
  };

  return (
    <div className="animate-fade-in">
      {/* 1. Yes/No Question */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
        <label className="fw-bold text-dark mb-3 d-flex align-items-center gap-2">
          Do you have any prior employment/work experience to report?
        </label>
        <div className="d-flex gap-4">
          <div className="form-check custom-radio">
            <input
              className="form-check-input shadow-none"
              type="radio"
              name="hasNoEmployment"
              id="empYes"
              value="No"
              checked={formData.hasNoEmployment === 'No'}
              onChange={handleInput}
              disabled={isReadOnly}
            />
            <label className="form-check-label fw-bold cursor-pill cursor-pointer" htmlFor="empYes">Yes, I have experience</label>
          </div>
          <div className="form-check custom-radio text-primary">
            <input
              className="form-check-input shadow-none"
              type="radio"
              name="hasNoEmployment"
              id="empNo"
              value="Yes"
              checked={formData.hasNoEmployment === 'Yes'}
              onChange={handleInput}
              disabled={isReadOnly}
            />
            <label className="form-check-label fw-medium cursor-pointer" htmlFor="empNo">No, I am a fresher</label>
          </div>
        </div>
      </div>

      {formData.hasNoEmployment === 'No' ? (
        <>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h6 className="fw-bold text-secondary mb-0">
              <FaBriefcase className="me-2" /> Employment History
            </h6>
            {corrections['employment_all'] && (
              <div className="alert alert-danger py-2 px-3 mb-0 small d-flex align-items-center gap-2">
                <FaExclamationCircle /> {corrections['employment_all']}
              </div>
            )}
            <button className="btn btn-dark btn-sm d-flex align-items-center gap-2" onClick={addRow} disabled={isActionDisabled}>
              <FaPlus size={12} /> Add Experience
            </button>
          </div>

          <ExperienceTimeline employment={employment} />

          {/* Input Rows */}
          {employment.map((row, i) => (
            <React.Fragment key={i}>
              {/* Row content stays same */}
              {corrections[`employment_${i}`] && (
                <div className="alert alert-warning py-2 mb-2 mx-0 shadow-sm border-start border-4 border-warning">
                  <div className="correction-message"><FaExclamationCircle /> {corrections[`employment_${i}`]}</div>
                </div>
              )}
              <div className="row g-3 mb-3 border-0 p-3 rounded bg-white shadow-sm align-items-end mx-0">
                <div className="col-md-3">
                  <label className="small fw-bold text-muted">Organization</label>
                  <input
                    name={`employment_${i}_org`}
                    className={getFieldClass(`employment_${i}_org`)}
                    placeholder="e.g. University of Tech"
                    value={row.org || ''}
                    onChange={(e) => handleUpdate(i, 'org', e.target.value)}
                    disabled={isFieldDisabled(`employment_${i}_org`)}
                  />
                  <FieldStatusMessage fieldName={`employment_${i}_org`} />
                </div>
                <div className="col-md-3">
                  <label className="small fw-bold text-muted">Designation/Post</label>
                  <input
                    name={`employment_${i}_post`}
                    className={getFieldClass(`employment_${i}_post`)}
                    placeholder="e.g. Assistant Professor"
                    value={row.post || ''}
                    onChange={(e) => handleUpdate(i, 'post', e.target.value)}
                    disabled={isFieldDisabled(`employment_${i}_post`)}
                  />
                  <FieldStatusMessage fieldName={`employment_${i}_post`} />
                </div>
                <div className="col-md-2">
                  <label className="small fw-bold text-muted">From Date</label>
                  <input
                    name={`employment_${i}_from`}
                    type="date"
                    className={getFieldClass(`employment_${i}_from`)}
                    value={row.from || ''}
                    onChange={(e) => handleUpdate(i, 'from', e.target.value)}
                    disabled={isFieldDisabled(`employment_${i}_from`)}
                  />
                  <FieldStatusMessage fieldName={`employment_${i}_from`} />
                </div>
                <div className="col-md-2">
                  <label className="small fw-bold text-muted">To Date</label>
                  <input
                    name={`employment_${i}_to`}
                    type="date"
                    className={getFieldClass(`employment_${i}_to`)}
                    value={row.to || ''}
                    onChange={(e) => handleUpdate(i, 'to', e.target.value)}
                    disabled={isFieldDisabled(`employment_${i}_to`)}
                  />
                  <FieldStatusMessage fieldName={`employment_${i}_to`} />
                </div>
                <div className="col-md-2">
                  <button
                    className="btn btn-outline-danger w-100 d-flex align-items-center justify-content-center gap-2"
                    onClick={() => removeRow(i)}
                    disabled={employment.length === 1 || isActionDisabled}
                  >
                    <FaTrash size={14} /> Remove
                  </button>
                </div>
              </div>
            </React.Fragment>
          ))}
        </>
      ) : formData.hasNoEmployment === 'Yes' ? (
        <div className="alert alert-info border-info-subtle bg-info-subtle text-info-emphasis rounded-3 p-3 d-flex align-items-center gap-3 shadow-sm">
          <FaCheckCircle className="text-info" size={20} />
          <div>
            <div className="fw-bold small">Section Skipped</div>
            <p className="mb-0 x-small" style={{ fontSize: '0.8rem' }}>You have indicated that you have no prior employment history. This section is marked as complete.</p>
          </div>
        </div>
      ) : null}

      <div className="mt-4 p-3 bg-light rounded border-start border-4 border-primary">
        <p className="small text-muted mb-0">
          <strong>Tip:</strong> Start with your most recent employment. The timeline above will update automatically as you type.
        </p>
      </div>
    </div>
  );
};

export default Employment;