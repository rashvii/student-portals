import React from 'react';
import { FaPlus, FaTrash, FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { filters, validators } from '../../utils/facultyValidation';

const AcademicRecord = ({ academics, setAcademics, formData, handleInput, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {}, setErrors = () => { } }) => {

  const addRow = () => {
    setAcademics([...academics, { degree: '', univ: '', yearOrPassing: '', result: '' }]);
  };

  const removeRow = (index) => {
    if (academics.length > 1) {
      setAcademics(academics.filter((_, i) => i !== index));
    }
  };

  const handleTableChange = (index, field, value) => {
    let filteredValue = value;
    // Only filter year (digits only, max 4). Do NOT filter univ — university names can have numbers & special chars.
    if (field === 'yearOfPassing') filteredValue = filters.digits(value, 4);

    const updatedAcademics = academics.map((item, i) =>
      i === index ? { ...item, [field]: filteredValue } : item
    );
    setAcademics(updatedAcademics);
  };

  const validateYearOnBlur = (index, value) => {
    const fieldName = `academics_${index}_yearOfPassing`;
    if (!value) return;
    if (!validators.year(value)) {
      setErrors(prev => ({ ...prev, [fieldName]: `Enter a valid year between 1900 and ${new Date().getFullYear()}.` }));
    } else {
      setErrors(prev => { const e = { ...prev }; delete e[fieldName]; return e; });
    }
  };


  // Maps new field key → old row-level key for backwards compat (academic_0 → old admin format)
  const oldRowKey = (fn) => fn.replace(/^academics_(\d+)_.*$/, 'academic_$1');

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

  // Disable add/remove in correction mode unless we figure out a better way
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
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h6 className="fw-bold text-secondary mb-0">Educational Qualifications</h6>
        {/* Correction for general table issues */}
        {corrections['academic_table'] && (
          <div className="alert alert-danger py-2 px-3 mb-0 small d-flex align-items-center gap-2">
            <FaExclamationCircle /> {corrections['academic_table']}
          </div>
        )}
        <button className="btn btn-dark btn-sm d-flex align-items-center gap-2" onClick={addRow} disabled={isActionDisabled}>
          <FaPlus size={12} /> Add Qualification
        </button>
      </div>

      <div className="table-responsive">
        <table className="table table-bordered align-middle">
          <thead className="table-light">
            <tr>
              <th style={{ width: '25%' }}>Degree/Diploma</th>
              <th style={{ width: '35%' }}>University/Board</th>
              <th style={{ width: '15%' }}>Year</th>
              <th style={{ width: '15%' }}>Result (% or CGPA)</th>
              <th style={{ width: '10%' }} className="text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {academics.map((row, i) => (
              <React.Fragment key={i}>
                {/* Backwards-compat: show row-level correction banner for old admin format */}
                {corrections[`academic_${i}`] && (
                  <tr className="table-warning">
                    <td colSpan="5" className="py-1 px-2">
                      <div className="correction-message"><FaExclamationCircle /> {corrections[`academic_${i}`]}</div>
                    </td>
                  </tr>
                )}
                <tr>
                  <td>
                    <input
                      name={`academics_${i}_degree`}
                      className={getFieldClass(`academics_${i}_degree`)}
                      placeholder="e.g. M.Tech"
                      value={row.degree}
                      onChange={(e) => handleTableChange(i, 'degree', e.target.value)}
                      disabled={isFieldDisabled(`academics_${i}_degree`)}
                    />
                    <FieldStatusMessage fieldName={`academics_${i}_degree`} />
                  </td>
                  <td>
                    <input
                      name={`academics_${i}_univ`}
                      className={getFieldClass(`academics_${i}_univ`)}
                      placeholder="University Name"
                      value={row.univ}
                      onChange={(e) => handleTableChange(i, 'univ', e.target.value)}
                      disabled={isFieldDisabled(`academics_${i}_univ`)}
                    />
                    <FieldStatusMessage fieldName={`academics_${i}_univ`} />
                  </td>
                  <td>
                    <input
                      name={`academics_${i}_yearOfPassing`}
                      className={getFieldClass(`academics_${i}_yearOfPassing`)}
                      placeholder="YYYY"
                      value={row.yearOfPassing || row.year || ''}
                      onChange={(e) => handleTableChange(i, 'yearOfPassing', e.target.value)}
                      onBlur={(e) => validateYearOnBlur(i, e.target.value)}
                      disabled={isFieldDisabled(`academics_${i}_yearOfPassing`)}
                    />
                    <FieldStatusMessage fieldName={`academics_${i}_yearOfPassing`} />
                  </td>
                  <td>
                    <input
                      name={`academics_${i}_result`}
                      className={getFieldClass(`academics_${i}_result`)}
                      placeholder="85% / 9.0 CGPA"
                      value={row.result}
                      onChange={(e) => handleTableChange(i, 'result', e.target.value)}
                      disabled={isFieldDisabled(`academics_${i}_result`)}
                    />
                    <FieldStatusMessage fieldName={`academics_${i}_result`} />
                  </td>
                  <td className="text-center">
                    <button
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => removeRow(i)}
                      disabled={academics.length === 1 || isActionDisabled}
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

      {/* Ph.D. Detailed Information Section */}
      <div className="mt-5 p-4 border rounded bg-light shadow-sm">
        <h6 className="fw-bold mb-3 text-primary border-bottom pb-2">Ph.D. Information (If Applicable)</h6>
        <div className="row g-3">
          <div className="col-md-12">
            <label className="small fw-bold">Thesis Title</label>
            <input
              name="phdTitle"
              value={formData.phdTitle}
              className={getFieldClass('phdTitle')}
              placeholder="Full Title of Doctoral Thesis"
              onChange={handleInput}
              disabled={isFieldDisabled('phdTitle')}
            />
            <FieldStatusMessage fieldName="phdTitle" />
          </div>
          <div className="col-md-6">
            <label className="small fw-bold">University/Institute</label>
            <input
              name="phdUniv"
              value={formData.phdUniv}
              className={getFieldClass('phdUniv')}
              placeholder="University Name"
              onChange={(e) => { e.target.value = filters.name(e.target.value); handleInput(e); }}
              disabled={isFieldDisabled('phdUniv')}
            />
            <FieldStatusMessage fieldName="phdUniv" />
          </div>
          <div className="col-md-3">
            <label className="small fw-bold">Viva/Defense Date</label>
            <input
              type="date"
              name="phdVivaDate"
              value={formData.phdVivaDate}
              className={getFieldClass('phdVivaDate')}
              onChange={handleInput}
              disabled={isFieldDisabled('phdVivaDate')}
            />
            <FieldStatusMessage fieldName="phdVivaDate" />
          </div>
          <div className="col-md-3">
            <label className="small fw-bold">Status</label>
            <select
              name="phdStatus"
              value={formData.phdStatus}
              className={getFieldClass('phdStatus', 'select')}
              onChange={handleInput}
              disabled={isFieldDisabled('phdStatus')}
            >
              <option value="">Select Status</option>
              <option value="Awarded">Awarded</option>
              <option value="Submitted">Submitted</option>
              <option value="Ongoing">Ongoing</option>
            </select>
            <FieldStatusMessage fieldName="phdStatus" />
          </div>
        </div>
      </div>
    </div>
  );
};
export default AcademicRecord;