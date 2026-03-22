import React from 'react';
import { FaUserTie, FaEnvelope, FaBuilding, FaPhoneAlt, FaExclamationCircle, FaCheckCircle, FaPlus, FaCheck } from 'react-icons/fa';
import { filters, validators } from '../../utils/facultyValidation';

const Referees = ({ formData, handleInput, referees = [], setReferees, COUNTRY_DATA, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {}, setErrors }) => {

  const handleUpdate = (num, field, value) => {
    let filteredValue = value;
    if (field === 'name' || field === 'designation' || field === 'org') {
      filteredValue = filters.name(value);
    }

    const updated = referees.map((ref, i) =>
      i === num ? { ...ref, [field]: filteredValue } : ref
    );
    setReferees(updated);
  };

  const addReferee = () => {
    setReferees(prev => [...prev, { name: '', designation: '', org: '', email: '', phone: '', phoneCode: '+91' }]);
  };

  const removeReferee = (index) => {
    if (referees.length <= 1) return; // keep at least 1
    setReferees(prev => prev.filter((_, i) => i !== index));
  };

  // Real-time email validator
  const validateEmailOnBlur = (fieldName, value) => {
    if (!value) return;
    if (!validators.email(value)) {
      setErrors?.(prev => ({ ...prev, [fieldName]: 'Please enter a valid email address.' }));
    } else {
      setErrors?.(prev => { const e = { ...prev }; delete e[fieldName]; return e; });
    }
  };

  const validatePhoneOnBlur = (i, value) => {
    const fieldName = `referees_${i}_phone`;
    if (!value) return;
    const rule = COUNTRY_DATA?.find(c => c.code === (referees[i]?.phoneCode || '+91'));
    if (!validators.mobile(value, rule?.pattern)) {
      setErrors?.(prev => ({ ...prev, [fieldName]: `Invalid phone number for ${rule?.name || 'selected country'}.` }));
    } else {
      setErrors?.(prev => { const e = { ...prev }; delete e[fieldName]; return e; });
    }
  };

  // Maps new field key → old row-level key for backwards compat (referee_0 → old admin format)
  const oldRowKey = (fn) => fn.replace(/^referees_(\d+)_.*$/, 'referee_$1');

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
          Do you want to add professional referees?
        </label>
        <div className="d-flex gap-4">
          <div className="form-check custom-radio">
            <input
              className="form-check-input shadow-none"
              type="radio"
              name="needsReferees"
              id="refNo"
              value="No"
              checked={formData.needsReferees === 'No'}
              onChange={handleInput}
              disabled={isReadOnly}
            />
            <label className="form-check-label fw-medium cursor-pointer" htmlFor="refNo">No, I'll skip this</label>
          </div>
          <div className="form-check custom-radio text-primary">
            <input
              className="form-check-input shadow-none"
              type="radio"
              name="needsReferees"
              id="refYes"
              value="Yes"
              checked={formData.needsReferees === 'Yes'}
              onChange={handleInput}
              disabled={isReadOnly}
            />
            <label className="form-check-label fw-bold cursor-pointer" htmlFor="refYes">Yes, add referees</label>
          </div>
        </div>
      </div>

      {formData.needsReferees === 'Yes' ? (
        <>
          <p className="text-muted small mb-4 px-2">
            Professional references who can comment on your academic and research capabilities. Add one or more referees.
          </p>

          {corrections['referees_all'] && (
            <div className="alert alert-danger py-2 px-3 mb-3 small d-flex align-items-center gap-2">
              <FaExclamationCircle /> {corrections['referees_all']}
            </div>
          )}

          <div className="d-flex flex-column gap-3">
            {referees.map((_, num) => (
              <React.Fragment key={num}>
                {/* Backwards-compat: show card-level correction banner for old admin format */}
                {corrections[`referee_${num}`] && (
                  <div className="alert alert-warning py-2 mb-2 mx-0 shadow-sm border-start border-4 border-warning animate-slide-up">
                    <div className="correction-message"><FaExclamationCircle /> {corrections[`referee_${num}`]}</div>
                  </div>
                )}
                <div className="animate-slide-up">
                  <div className="card border-0 bg-light shadow-sm hover-lift transition-all">
                    <div className="card-header bg-white border-0 pt-3 d-flex justify-content-between align-items-center">
                      <h6 className="fw-bold text-primary d-flex align-items-center mb-0">
                        <FaUserTie className="me-2" /> Referee {num + 1}
                      </h6>
                      {num > 0 && !isReadOnly && !isCorrectionMode && (
                        <button
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => removeReferee(num)}
                        >Remove</button>
                      )}
                    </div>
                    <div className="card-body row g-3">
                      <div className="col-md-6">
                        <input
                          name={`referees_${num}_name`}
                          className={getFieldClass(`referees_${num}_name`)}
                          placeholder="Full Name"
                          value={referees[num]?.name || ''}
                          onChange={(e) => handleUpdate(num, 'name', e.target.value)}
                          disabled={isFieldDisabled(`referees_${num}_name`)}
                        />
                        <FieldStatusMessage fieldName={`referees_${num}_name`} />
                      </div>
                      <div className="col-md-6">
                        <input
                          name={`referees_${num}_designation`}
                          className={getFieldClass(`referees_${num}_designation`)}
                          placeholder="Designation"
                          value={referees[num]?.designation || ''}
                          onChange={(e) => handleUpdate(num, 'designation', e.target.value)}
                          disabled={isFieldDisabled(`referees_${num}_designation`)}
                        />
                        <FieldStatusMessage fieldName={`referees_${num}_designation`} />
                      </div>
                      <div className="col-md-4">
                        <div className="input-group input-group-sm">
                          <span className="input-group-text"><FaBuilding /></span>
                          <input
                            name={`referees_${num}_org`}
                            className={getFieldClass(`referees_${num}_org`)}
                            placeholder="Organization/University"
                            value={referees[num]?.org || ''}
                            onChange={(e) => handleUpdate(num, 'org', e.target.value)}
                            disabled={isFieldDisabled(`referees_${num}_org`)}
                          />
                        </div>
                        <FieldStatusMessage fieldName={`referees_${num}_org`} />
                      </div>
                      <div className="col-md-4">
                        <div className="input-group input-group-sm">
                          <span className="input-group-text"><FaEnvelope /></span>
                          <input
                            name={`referees_${num}_email`}
                            type="email"
                            className={getFieldClass(`referees_${num}_email`)}
                            placeholder="Email Address"
                            value={referees[num]?.email || ''}
                            onChange={(e) => handleUpdate(num, 'email', e.target.value)}
                            onBlur={(e) => validateEmailOnBlur(`referees_${num}_email`, e.target.value)}
                            disabled={isFieldDisabled(`referees_${num}_email`)}
                          />
                        </div>
                        <FieldStatusMessage fieldName={`referees_${num}_email`} />
                      </div>
                      <div className="col-md-4">
                        <div className="input-group input-group-sm">
                          <span className="input-group-text"><FaPhoneAlt /></span>
                          <select
                            name={`referees_${num}_phoneCode`}
                            value={referees[num]?.phoneCode || '+91'}
                            className="form-select"
                            style={{ maxWidth: '85px', fontSize: '0.75rem' }}
                            onChange={(e) => handleUpdate(num, 'phoneCode', e.target.value)}
                            disabled={isFieldDisabled(`referees_${num}_phoneCode`)}
                          >
                            {COUNTRY_DATA?.map(c => (
                              <option key={c.code} value={c.code}>{c.code}</option>
                            ))}
                          </select>
                          <input
                            name={`referees_${num}_phone`}
                            className={getFieldClass(`referees_${num}_phone`)}
                            placeholder={COUNTRY_DATA?.find(c => c.code === (referees[num]?.phoneCode || '+91'))?.placeholder || 'Phone'}
                            value={referees[num]?.phone || ''}
                            onChange={(e) => handleUpdate(num, 'phone', e.target.value)}
                            onBlur={(e) => validatePhoneOnBlur(num, e.target.value)}
                            onInput={(e) => {
                              const rule = COUNTRY_DATA?.find(c => c.code === (referees[num]?.phoneCode || '+91'));
                              const maxLen = rule ? rule.length : 10;
                              e.target.value = filters.digits(e.target.value, maxLen);
                            }}
                            disabled={isFieldDisabled(`referees_${num}_phone`)}
                          />
                        </div>
                        <FieldStatusMessage fieldName={`referees_${num}_phone`} />
                      </div>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>

          {!isReadOnly && !isCorrectionMode && (
            <button
              className="btn btn-outline-primary btn-sm mt-3 d-flex align-items-center gap-2"
              onClick={addReferee}
            >
              <FaPlus /> Add Another Referee
            </button>
          )}
        </>
      ) : (
        <div className="alert alert-info border-info-subtle bg-info-subtle text-info-emphasis rounded-3 p-3 d-flex align-items-center gap-3 shadow-sm">
          <FaCheckCircle className="text-info" size={20} />
          <div>
            <div className="fw-bold small">Section Skipped</div>
            <p className="mb-0 x-small" style={{ fontSize: '0.8rem' }}>You have opted to skip adding referees. This section is marked as complete.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Referees;
