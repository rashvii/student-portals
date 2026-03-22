import React from 'react';
import { FaMicroscope, FaChalkboardTeacher, FaFileAlt, FaPlus, FaTrash, FaFlask, FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { filters } from '../../utils/facultyValidation';

const Research = ({ formData, handleInput, research, setResearch, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {} }) => {

  const addRow = () => {
    setResearch([...research, { title: '', agency: '', period: '', amount: '', status: '' }]);
  };

  const removeRow = (index) => {
    if (research.length > 1) {
      setResearch(research.filter((_, i) => i !== index));
    }
  };

  const handleTableChange = (index, field, value) => {
    let filteredValue = value;
    if (field === 'agency') filteredValue = filters.name(value);
    if (field === 'amount') filteredValue = filters.digits(value);

    const updated = research.map((item, i) =>
      i === index ? { ...item, [field]: filteredValue } : item
    );
    setResearch(updated);
  };

  // Maps new field key → old row-level key for backwards compat (research_0 → old admin format)
  const oldRowKey = (fn) => fn.replace(/^research_(\d+)_.*$/, 'research_$1');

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
      return (
        <div className="text-success small mt-1 d-flex align-items-center gap-1 animate-slide-down">
          <FaCheckCircle /> {isResubmitted ? 'updated' : 'Verified'}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in">
      <div className="row g-4 mb-5">

        {/* 1. Core Research Area */}
        <div className="col-md-12">
          {corrections['research_all'] && (
            <div className="alert alert-danger py-2 px-3 mb-3 small d-flex align-items-center gap-2">
              <FaExclamationCircle /> {corrections['research_all']}
            </div>
          )}
          <div className="d-flex align-items-center mb-2">
            <FaMicroscope className="text-primary me-2" />
            <label className="small fw-bold mb-0">Area of Specialization</label>
          </div>
          <input
            name="specialization"
            value={formData.specialization || ''}
            className={getFieldClass('specialization')}
            placeholder="e.g. Machine Learning, Structural Engineering, Applied Physics"
            onChange={(e) => { e.target.value = filters.name(e.target.value); handleInput(e); }}
            disabled={isFieldDisabled('specialization')}
          />
          <FieldStatusMessage fieldName="specialization" />
        </div>

        <div className="col-md-12">
          <label className="small fw-bold">Detailed Research Interests</label>
          <textarea
            name="researchInterests"
            value={formData.researchInterests || ''}
            className={getFieldClass('researchInterests')}
            rows="3"
            placeholder="List your specific research topics and themes..."
            onChange={handleInput}
            disabled={isFieldDisabled('researchInterests')}
          ></textarea>
          <FieldStatusMessage fieldName="researchInterests" />
        </div>
      </div>

      <hr className="my-4 opacity-10" />

      {/* 2. Research Projects Table */}
      <div className="mb-5">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold text-secondary mb-0">
            <FaFlask className="me-2" /> Funded Research Projects
          </h6>
          <button className="btn btn-dark btn-sm d-flex align-items-center gap-2" onClick={addRow} disabled={isActionDisabled}>
            <FaPlus size={12} /> Add Project
          </button>
        </div>

        <div className="table-responsive">
          <table className="table table-hover table-bordered align-middle">
            <thead className="table-light">
              <tr>
                <th style={{ width: '30%' }}>Project Title</th>
                <th style={{ width: '20%' }}>Funding Agency</th>
                <th style={{ width: '15%' }}>Period</th>
                <th style={{ width: '15%' }}>Amount</th>
                <th style={{ width: '15%' }}>Status</th>
                <th style={{ width: '5%' }}></th>
              </tr>
            </thead>
            <tbody>
              {research.map((row, i) => (
                <React.Fragment key={i}>
                  {/* Backwards-compat: show row-level correction banner for old admin format */}
                  {corrections[`research_${i}`] && (
                    <tr className="table-warning">
                      <td colSpan="6" className="py-1 px-2">
                        <div className="correction-message"><FaExclamationCircle /> {corrections[`research_${i}`]}</div>
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td>
                      <textarea
                        name={`research_${i}_title`}
                        className={getFieldClass(`research_${i}_title`)}
                        rows="2"
                        placeholder="Title of the research project"
                        value={row.title || ''}
                        onChange={(e) => handleTableChange(i, 'title', e.target.value)}
                        disabled={isFieldDisabled(`research_${i}_title`)}
                      />
                      <FieldStatusMessage fieldName={`research_${i}_title`} />
                    </td>
                    <td>
                      <input
                        name={`research_${i}_agency`}
                        className={getFieldClass(`research_${i}_agency`)}
                        placeholder="e.g. DST / SERB"
                        value={row.agency || ''}
                        onChange={(e) => handleTableChange(i, 'agency', e.target.value)}
                        disabled={isFieldDisabled(`research_${i}_agency`)}
                      />
                      <FieldStatusMessage fieldName={`research_${i}_agency`} />
                    </td>
                    <td>
                      <input
                        name={`research_${i}_period`}
                        className={getFieldClass(`research_${i}_period`)}
                        placeholder="3 Years"
                        value={row.period || ''}
                        onChange={(e) => handleTableChange(i, 'period', e.target.value)}
                        onInput={(e) => {
                          e.target.value = e.target.value.replace(/[^0-9-]/g, '').slice(0, 10);
                        }}
                        disabled={isFieldDisabled(`research_${i}_period`)}
                      />
                      <FieldStatusMessage fieldName={`research_${i}_period`} />
                    </td>
                    <td>
                      <input
                        name={`research_${i}_amount`}
                        className={getFieldClass(`research_${i}_amount`)}
                        placeholder="Approx Rs."
                        value={row.amount || ''}
                        onChange={(e) => handleTableChange(i, 'amount', e.target.value)}
                        onInput={(e) => {
                          e.target.value = filters.digits(e.target.value);
                        }}
                        disabled={isFieldDisabled(`research_${i}_amount`)}
                      />
                      <FieldStatusMessage fieldName={`research_${i}_amount`} />
                    </td>
                    <td>
                      <select
                        name={`research_${i}_status`}
                        className={getFieldClass(`research_${i}_status`, 'select')}
                        value={row.status || ''}
                        onChange={(e) => handleTableChange(i, 'status', e.target.value)}
                        disabled={isFieldDisabled(`research_${i}_status`)}
                      >
                        <option value="">Select</option>
                        <option value="Ongoing">Ongoing</option>
                        <option value="Completed">Completed</option>
                        <option value="Submitted">Submitted</option>
                      </select>
                      <FieldStatusMessage fieldName={`research_${i}_status`} />
                    </td>
                    <td className="text-center">
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => removeRow(i)}
                        disabled={research.length === 1 && !row.title || isActionDisabled}
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
          <small className="text-muted">* Leave empty if not applicable.</small>
        </div>
      </div>

      <hr className="my-4 opacity-10" />

      {/* 3. Statements Section */}
      <h6 className="fw-bold text-secondary mb-3">
        <FaFileAlt className="me-2" /> Statements
      </h6>
      <div className="row g-4">
        <div className="col-md-12">
          <label className="small fw-bold mb-1">Research Statement</label>
          <textarea
            name="researchStatement"
            value={formData.researchStatement || ''}
            className={getFieldClass('researchStatement')}
            rows="4"
            placeholder="Briefly describe your past research work and future research plans..."
            onChange={handleInput}
            disabled={isFieldDisabled('researchStatement')}
          ></textarea>
          <FieldStatusMessage fieldName="researchStatement" />
        </div>

        <div className="col-md-12">
          <div className="d-flex align-items-center mb-1">
            <FaChalkboardTeacher className="text-primary me-2" />
            <label className="small fw-bold mb-0">Teaching Statement</label>
          </div>
          <textarea
            name="teachingStatement"
            value={formData.teachingStatement || ''}
            className={getFieldClass('teachingStatement')}
            rows="4"
            placeholder="Describe your teaching philosophy and the subjects you can teach..."
            onChange={handleInput}
            disabled={isFieldDisabled('teachingStatement')}
          ></textarea>
          <FieldStatusMessage fieldName="teachingStatement" />
        </div>

        <div className="col-md-12">
          <label className="small fw-bold mb-1">Statement of Suitability</label>
          <textarea
            name="suitabilityStatement"
            value={formData.suitabilityStatement || ''}
            className={getFieldClass('suitabilityStatement')}
            rows="4"
            placeholder="Why are you a suitable candidate for this faculty position?"
            onChange={handleInput}
            disabled={isFieldDisabled('suitabilityStatement')}
          ></textarea>
          <FieldStatusMessage fieldName="suitabilityStatement" />
        </div>
      </div>

      <div className="mt-4 p-3 bg-light rounded">
        <small className="text-muted italic">
          <strong>Note:</strong> These statements are critical for the shortlisting process. Ensure they are concise and align with the department's requirements.
        </small>
      </div>
    </div>
  );
};
export default Research;