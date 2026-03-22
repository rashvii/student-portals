import React from 'react';
import { FaPlus, FaTrash, FaBook, FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { filters, validators } from '../../utils/facultyValidation';

const Publications = ({ formData, handleInput, publications, setPublications, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {} }) => {

  const addRow = () => {
    setPublications([...publications, { title: '', journal: '', year: '', impact: '' }]);
  };

  const removeRow = (index) => {
    if (publications.length > 1) {
      setPublications(publications.filter((_, i) => i !== index));
    }
  };

  const handleTableChange = (index, field, value) => {
    let filteredValue = value;
    if (field === 'journal') filteredValue = filters.name(value);
    if (field === 'year') filteredValue = filters.digits(value, 4);

    const updatedPublications = publications.map((item, i) =>
      i === index ? { ...item, [field]: filteredValue } : item
    );
    setPublications(updatedPublications);
  };

  const validateYearOnBlur = (i, value) => {
    const fieldName = `publications_${i}_year`;
    if (!value) return;
    if (!validators.year(value)) {
      setErrors(prev => ({ ...prev, [fieldName]: `Enter a valid year between 1900 and ${new Date().getFullYear()}.` }));
    } else {
      setErrors(prev => { const e = { ...prev }; delete e[fieldName]; return e; });
    }
  };

  // Maps new field key → old row-level key for backwards compat (publication_0 → old admin format)
  const oldRowKey = (fn) => fn.replace(/^publications_(\d+)_.*$/, 'publication_$1');

  const getFieldClass = (fieldName, type = 'input') => {
    const baseClass = type === 'select' ? 'form-select' : 'form-control form-control-sm';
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
          Do you have any research publications to report?
        </label>
        <div className="d-flex gap-4">
          <div className="form-check custom-radio">
            <input
              className="form-check-input shadow-none"
              type="radio"
              name="hasNoPublications"
              id="pubYes"
              value="No"
              checked={formData.hasNoPublications === 'No'}
              onChange={handleInput}
              disabled={isReadOnly}
            />
            <label className="form-check-label fw-bold cursor-pointer" htmlFor="pubYes">Yes, I have publications</label>
          </div>
          <div className="form-check custom-radio text-primary">
            <input
              className="form-check-input shadow-none"
              type="radio"
              name="hasNoPublications"
              id="pubNo"
              value="Yes"
              checked={formData.hasNoPublications === 'Yes'}
              onChange={handleInput}
              disabled={isReadOnly}
            />
            <label className="form-check-label fw-medium cursor-pointer" htmlFor="pubNo">No, I have none research published</label>
          </div>
        </div>
      </div>

      {formData.hasNoPublications === 'No' ? (
        <>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold text-secondary mb-0">
              <FaBook className="me-2" /> List of Research Publications
            </h6>
            {corrections['publication_all'] && (
              <div className="alert alert-danger py-2 px-3 mb-0 small d-flex align-items-center gap-2">
                <FaExclamationCircle /> {corrections['publication_all']}
              </div>
            )}
            <button className="btn btn-dark btn-sm d-flex align-items-center gap-2" onClick={addRow} disabled={isActionDisabled}>
              <FaPlus size={12} /> Add Paper
            </button>
          </div>

          <div className="table-responsive">
            <table className="table table-hover table-bordered align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '35%' }}>Paper Title</th>
                  <th style={{ width: '30%' }}>Journal Name</th>
                  <th style={{ width: '12%' }}>Year</th>
                  <th style={{ width: '15%' }}>Impact/DOI</th>
                  <th style={{ width: '8%' }} className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {publications.map((row, i) => (
                  <React.Fragment key={i}>
                    {/* Backwards-compat: show row-level correction banner for old admin format */}
                    {corrections[`publication_${i}`] && (
                      <tr className="table-warning">
                        <td colSpan="5" className="py-1 px-2">
                          <div className="correction-message"><FaExclamationCircle /> {corrections[`publication_${i}`]}</div>
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td>
                        <textarea
                          name={`publications_${i}_title`}
                          className={getFieldClass(`publications_${i}_title`)}
                          rows="2"
                          placeholder="Enter full title of the research paper"
                          value={row.title || ''}
                          onChange={(e) => handleTableChange(i, 'title', e.target.value)}
                          disabled={isFieldDisabled(`publications_${i}_title`)}
                        />
                        <FieldStatusMessage fieldName={`publications_${i}_title`} />
                      </td>
                      <td>
                        <input
                          name={`publications_${i}_journal`}
                          className={getFieldClass(`publications_${i}_journal`)}
                          placeholder="e.g. IEEE Access / Nature"
                          value={row.journal || ''}
                          onChange={(e) => handleTableChange(i, 'journal', e.target.value)}
                          disabled={isFieldDisabled(`publications_${i}_journal`)}
                        />
                        <FieldStatusMessage fieldName={`publications_${i}_journal`} />
                      </td>
                      <td>
                        <input
                          name={`publications_${i}_year`}
                          className={getFieldClass(`publications_${i}_year`)}
                          placeholder="YYYY"
                          value={row.year || ''}
                          onChange={(e) => handleTableChange(i, 'year', e.target.value)}
                          onBlur={(e) => validateYearOnBlur(i, e.target.value)}
                          disabled={isFieldDisabled(`publications_${i}_year`)}
                        />
                        <FieldStatusMessage fieldName={`publications_${i}_year`} />
                      </td>
                      <td>
                        <input
                          name={`publications_${i}_impact`}
                          className={getFieldClass(`publications_${i}_impact`)}
                          placeholder="e.g. 5.2 / Link"
                          value={row.impact || ''}
                          onChange={(e) => handleTableChange(i, 'impact', e.target.value)}
                          disabled={isFieldDisabled(`publications_${i}_impact`)}
                        />
                        <FieldStatusMessage fieldName={`publications_${i}_impact`} />
                      </td>
                      <td className="text-center">
                        <button
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => removeRow(i)}
                          disabled={publications.length === 1 || isActionDisabled}
                        >
                          <FaTrash />
                        </button>
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : formData.hasNoPublications === 'Yes' ? (
        <div className="alert alert-info border-info-subtle bg-info-subtle text-info-emphasis rounded-3 p-3 d-flex align-items-center gap-3 shadow-sm">
          <FaCheckCircle className="text-info" size={20} />
          <div>
            <div className="fw-bold small">Section Skipped</div>
            <p className="mb-0 x-small" style={{ fontSize: '0.8rem' }}>You have indicated that you have no research publications to report. This section is marked as complete.</p>
          </div>
        </div>
      ) : null}

      <div className="mt-3">
        <small className="text-muted">
          * Please list your publications in reverse chronological order (newest first).
        </small>
      </div>
    </div>
  );
};
export default Publications;