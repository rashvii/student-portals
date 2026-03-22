import React, { useState, useEffect } from 'react';
import { FaUser, FaExclamationCircle, FaCheckCircle, FaHome } from 'react-icons/fa';
import { filters, validators } from '../../utils/facultyValidation';

const PersonalDetails = ({ formData, handleInput, setFormData, onFileUpload, COUNTRY_DATA, corrections = {}, verification = {}, isCorrectionMode = false, isReadOnly = false, errors = {} }) => {

  const [isSameAsCurrent, setIsSameAsCurrent] = useState(
    formData.currentAddress && formData.permanentAddress && formData.currentAddress === formData.permanentAddress
  );

  // Sync logic
  useEffect(() => {
    if (isSameAsCurrent && formData.currentAddress !== formData.permanentAddress) {
      setFormData(prev => ({
        ...prev,
        permanentAddress: prev.currentAddress
      }));
    }
  }, [isSameAsCurrent, formData.currentAddress, setFormData]);

  const handlePermanentAddressChange = (e) => {
    if (isSameAsCurrent) setIsSameAsCurrent(false);
    handleInput(e);
  };

  const getFieldClass = (fieldName, type = 'input') => {
    const baseClass = type === 'select' ? 'form-select' : 'form-control';
    if (errors[fieldName]) return `${baseClass} is-invalid shadow-sm border-danger`;
    if (corrections[fieldName]) return `${baseClass} correction-highlight`;
    if (isCorrectionMode && !corrections[fieldName]) return `${baseClass} field-locked`;
    if (verification[fieldName]?.status === 'match') return `${baseClass} border-success`;
    return baseClass;
  };

  const isFieldDisabled = (fieldName) => {
    if (isCorrectionMode) return !corrections[fieldName];
    return isReadOnly;
  };

  const FieldStatusMessage = ({ fieldName }) => {
    // Corrections shown FIRST — admin remark always takes priority
    if (corrections[fieldName]) {
      return (
        <div className="correction-message">
          <FaExclamationCircle /> {corrections[fieldName]}
        </div>
      );
    }
    if (errors[fieldName]) {
      const msg = errors[fieldName];
      const isGeneric = msg === 'Required.' || msg === 'Required' || msg.startsWith('This field is required');
      if (isGeneric) return null;
      return (
        <div className="text-danger small mt-1 d-flex align-items-center gap-1 animate-slide-down">
          <FaExclamationCircle /> {msg}
        </div>
      );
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

  const validateNameOnBlur = (fieldName, value) => {
    if (!value) return;
    if (!validators.name(value)) {
      setErrors(prev => ({ ...prev, [fieldName]: 'Only alphabetic characters and spaces are allowed.' }));
    } else {
      setErrors(prev => { const e = { ...prev }; delete e[fieldName]; return e; });
    }
  };

  const validateMobileOnBlur = () => {
    if (!formData.mobile) return;
    const rule = COUNTRY_DATA?.find(c => c.code === (formData.mobileCode || '+91'));
    const isVal = validators.mobile(formData.mobile, rule?.pattern);
    if (!isVal) {
      setErrors(prev => ({ ...prev, mobile: `Invalid mobile number for ${rule?.name || 'selected country'}. Expected format: ${rule?.placeholder || '10 digits'}.` }));
    } else {
      setErrors(prev => { const e = { ...prev }; delete e.mobile; return e; });
    }
  };

  const validateYearOnBlur = (fieldName, value) => {
    if (!value) return;
    if (!validators.year(value)) {
      setErrors(prev => ({ ...prev, [fieldName]: `Enter a valid year between 1900 and ${new Date().getFullYear()}.` }));
    } else {
      setErrors(prev => { const e = { ...prev }; delete e[fieldName]; return e; });
    }
  };

  return (
    <div className="row g-3 animate-fade-in">
      {Object.keys(corrections).length > 0 && (
        <div className="col-12 bg-red-100 text-red-800 p-4 rounded-xl border-2 border-red-500 font-bold mb-4">
          DEBUG CORRECTIONS: {JSON.stringify(corrections)}
        </div>
      )}
      {/* Full Name & Guardian */}
      <div className="col-md-6">
        <label className="small fw-bold">Full Name</label>
        <input
          name="fullName"
          value={formData.fullName}
          className={getFieldClass('fullName')}
          onChange={(e) => { e.target.value = filters.name(e.target.value); handleInput(e); }}
          onBlur={(e) => validateNameOnBlur('fullName', e.target.value)}
          placeholder="Enter full name"
          disabled={isFieldDisabled('fullName')}
        />
        <FieldStatusMessage fieldName="fullName" />
      </div>
      <div className="col-md-6">
        <label className="small fw-bold">Father/Mother/Guardian's Name</label>
        <input
          name="guardianName"
          value={formData.guardianName}
          className={getFieldClass('guardianName')}
          onChange={(e) => { e.target.value = filters.name(e.target.value); handleInput(e); }}
          onBlur={(e) => validateNameOnBlur('guardianName', e.target.value)}
          placeholder="Enter guardian name"
          disabled={isFieldDisabled('guardianName')}
        />
        <FieldStatusMessage fieldName="guardianName" />
      </div>

      {/* Contact Info */}
      <div className="col-md-6">
        <label className="small fw-bold">Email ID</label>
        <input type="email" name="email" value={formData.email} className={getFieldClass('email')} onChange={handleInput} placeholder="email@example.com" disabled />
        <FieldStatusMessage fieldName="email" />
      </div>
      <div className="col-md-6">
        <label className="small fw-bold">Mobile Number</label>
        <div className="input-group">
          <select
            name="mobileCode"
            value={formData.mobileCode || '+91'}
            className="form-select border-primary-half"
            style={{ maxWidth: '110px', fontSize: '0.85rem' }}
            onChange={handleInput}
            disabled={isFieldDisabled('mobileCode')}
          >
            {COUNTRY_DATA?.map(c => (
              <option key={c.code} value={c.code}>{c.code} ({c.name})</option>
            ))}
          </select>
          <input
            type="tel"
            name="mobile"
            value={formData.mobile}
            className={getFieldClass('mobile')}
            onChange={handleInput}
            onBlur={validateMobileOnBlur}
            onInput={(e) => {
              const rule = COUNTRY_DATA?.find(c => c.code === (formData.mobileCode || '+91'));
              const maxLen = rule ? rule.length : 10;
              e.target.value = filters.digits(e.target.value, maxLen);
            }}
            placeholder={COUNTRY_DATA?.find(c => c.code === (formData.mobileCode || '+91'))?.placeholder || 'Mobile Number'}
            disabled={isFieldDisabled('mobile')}
          />
        </div>
        <FieldStatusMessage fieldName="mobile" />
      </div>

      {/* Identity & Status */}
      <div className="col-md-3">
        <label className="small fw-bold">Date of Birth</label>
        <input type="date" name="dob" value={formData.dob} className={getFieldClass('dob')} onChange={handleInput} disabled={isFieldDisabled('dob')} />
        <FieldStatusMessage fieldName="dob" />
      </div>
      <div className="col-md-3">
        <label className="small fw-bold">Gender</label>
        <select name="gender" value={formData.gender} className={getFieldClass('gender', 'select')} onChange={handleInput} disabled={isFieldDisabled('gender')}>
          <option value="">Select</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>
        <FieldStatusMessage fieldName="gender" />
      </div>
      <div className="col-md-3">
        <label className="small fw-bold">Marital Status</label>
        <select name="maritalStatus" value={formData.maritalStatus} className={getFieldClass('maritalStatus', 'select')} onChange={handleInput} disabled={isFieldDisabled('maritalStatus')}>
          <option value="">Select</option>
          <option value="Single">Single</option>
          <option value="Married">Married</option>
        </select>
        <FieldStatusMessage fieldName="maritalStatus" />
      </div>
      <div className="col-md-3">
        <label className="small fw-bold">Nationality</label>
        <input
          name="nationality"
          value={formData.nationality}
          className={getFieldClass('nationality')}
          onChange={(e) => { e.target.value = filters.name(e.target.value); handleInput(e); }}
          placeholder="e.g. Indian"
          disabled={isFieldDisabled('nationality')}
        />
        <FieldStatusMessage fieldName="nationality" />
      </div>

      {/* Category & Disability */}
      <div className="col-md-4">
        <label className="small fw-bold">Category</label>
        <select name="category" value={formData.category} className={getFieldClass('category', 'select')} onChange={handleInput} disabled={isFieldDisabled('category')}>
          <option value="">Select</option>
          <option value="General">General</option>
          <option value="OBC">OBC</option>
          <option value="SC">SC</option>
          <option value="ST">ST</option>
          <option value="EWS">EWS</option>
        </select>
        <FieldStatusMessage fieldName="category" />
      </div>
      <div className="col-md-4">
        <label className="small fw-bold">Person with Disability (PwD)?</label>
        <select name="isDisabled" value={formData.isDisabled} className={getFieldClass('isDisabled', 'select')} onChange={handleInput} disabled={isFieldDisabled('isDisabled')}>
          <option value="">Select</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
        <FieldStatusMessage fieldName="isDisabled" />
      </div>
      <div className="col-md-4">
        <label className="small fw-bold">ID Card Number (Aadhar/Passport)</label>
        <input name="idNumber" value={formData.idNumber} className={getFieldClass('idNumber')} onChange={handleInput} placeholder="ID Number" disabled={isFieldDisabled('idNumber')} />
        <FieldStatusMessage fieldName="idNumber" />
      </div>

      {/* Addresses */}
      <div className="col-md-6">
        <label className="small fw-bold">Current Correspondence Address</label>
        <textarea name="currentAddress" value={formData.currentAddress} className={getFieldClass('currentAddress')} rows="3" onChange={handleInput} placeholder="Full address with Pincode" disabled={isFieldDisabled('currentAddress')}></textarea>
        <FieldStatusMessage fieldName="currentAddress" />
      </div>
      <div className="col-md-6">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <label className="small fw-bold mb-0">Permanent Address</label>
          <div className="form-check m-0 d-flex align-items-center gap-2">
            <input
              className="form-check-input"
              type="checkbox"
              id="sameAddressCheck"
              checked={isSameAsCurrent}
              onChange={(e) => setIsSameAsCurrent(e.target.checked)}
              disabled={isFieldDisabled('permanentAddress')}
            />
            <label className="form-check-label small fw-semibold text-dark cursor-pointer" htmlFor="sameAddressCheck" style={{ cursor: 'pointer' }}>
              Same as Current Address
            </label>
          </div>
        </div>
        <textarea
          name="permanentAddress"
          value={formData.permanentAddress}
          className={getFieldClass('permanentAddress')}
          rows="3"
          onChange={handlePermanentAddressChange}
          placeholder="Full address with Pincode"
          disabled={isFieldDisabled('permanentAddress') || isSameAsCurrent}
        ></textarea>
        <FieldStatusMessage fieldName="permanentAddress" />
      </div>

      {/* File Upload */}
      <div className="col-md-6">
        <label className="small fw-bold">Passport Size Photo</label>
        <div className={`p-3 border rounded d-flex align-items-center gap-3 ${errors['profilePhoto'] ? 'border-danger bg-danger-subtle' : formData.profilePhoto ? 'bg-light border-success' : 'bg-white'}`}
          style={{ borderStyle: formData.profilePhoto ? 'solid' : 'dashed', opacity: isFieldDisabled('profilePhoto') ? 0.6 : 1 }}>
          {formData.profilePhoto ? (
            <img src={formData.profilePhoto} alt="Profile" className="rounded shadow-sm" style={{ width: 50, height: 50, objectFit: 'cover' }} />
          ) : (
            <div className="bg-primary-subtle p-2 rounded-circle text-primary"><FaUser size={20} /></div>
          )}
          <div className="flex-grow-1">
            <input
              type="file"
              name="profilePhoto"
              className="form-control form-control-sm"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) onFileUpload('profilePhoto', file);
              }}
              disabled={isFieldDisabled('profilePhoto')}
            />
          </div>
        </div>
        <FieldStatusMessage fieldName="profilePhoto" />
        <small className="text-muted">Max size: 2MB (.jpg, .png)</small>
      </div>
    </div>
  );
};

export default PersonalDetails;
