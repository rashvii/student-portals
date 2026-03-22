import React, { useState } from 'react';
import axios from 'axios';
import {
  FaUserGraduate,
  FaUserShield,
  FaEnvelope,
  FaLock,
  FaSpinner,
  FaKey,
  FaCheck,
  FaUniversity,
  FaArrowRight,
  FaEye,
  FaEyeSlash,
  FaExclamationCircle
} from 'react-icons/fa';

const API_BASE = "http://localhost:8000/api";

const Login = ({ onLogin }) => {
  const [role, setRole] = useState('user'); // user (applicant) | admin
  const [mode, setMode] = useState('login'); // login | signup

  // Form States
  const [email, setEmail] = useState('gmsoundarya3@gmail.com');
  const [password, setPassword] = useState('faculty123');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // UI States
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // ================= LOGIN =================
  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!email || !password) return;
    setError('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();

    try {
      const res = await axios.post(
        `${API_BASE}/login/`,
        { username: cleanEmail, password },
        { withCredentials: true }
      );

      sessionStorage.setItem('userEmail', cleanEmail);
      sessionStorage.setItem('mustReset', res.data.must_reset_password ? 'true' : 'false');

      if (res.data.is_staff || res.data.is_superuser) {
        onLogin("admin");
      } else {
        onLogin("user");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  // ================= SEND OTP =================
  const handleSendOtp = async () => {
    if (!email.includes("@")) {
      setError("Please enter a valid email");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(`${API_BASE}/send-otp/`, { email });
      setSuccessMsg("OTP sent to your email! (Check spam folder)");
      setShowOtpInput(true);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // ================= VERIFY & REGISTER =================
  const handleSignup = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!email || !otp || !password) return;
    setLoading(true);
    setError("");

    try {
      const res = await axios.post(`${API_BASE}/verify-otp-signup/`, {
        email,
        otp,
        password
      });

      // Auto login on success
      sessionStorage.setItem('userEmail', email);
      onLogin("user");
      alert("Signup Successful! Welcome.");
    } catch (err) {
      setError(err.response?.data?.error || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  // ================= SEND RESET OTP =================
  const handleSendResetOtp = async () => {
    if (!email.includes("@")) {
      setError("Please enter a valid email");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(`${API_BASE}/send-reset-otp/`, { email });
      setSuccessMsg("Reset code sent! Check your email.");
      setShowOtpInput(true);
    } catch (err) {
      setError(err.response?.data?.error || "Reset failed. Is the email registered?");
    } finally {
      setLoading(false);
    }
  };

  // ================= VERIFY & RESET PASSWORD =================
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!email || !otp || !password) return;
    setLoading(true);
    setError("");

    try {
      await axios.post(`${API_BASE}/verify-reset-otp/`, {
        email,
        otp,
        password
      });

      alert("Password Reset Successful! Please login.");
      setMode('login');
      setShowOtpInput(false);
      setSuccessMsg("Success! Login with your new password.");
      setPassword('');
      setOtp('');
    } catch (err) {
      setError(err.response?.data?.error || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
    setSuccessMsg('');
    setShowOtpInput(false);
    setSubmitted(false);
    setOtp('');
  };

  const switchRole = (newRole) => {
    setRole(newRole);
    setError('');
    setSuccessMsg('');
    if (newRole === 'admin') {
      setEmail('gmsoundarya8@gmail.com');
      setPassword('admin123');
    } else {
      setEmail('gmsoundarya3@gmail.com');
      setPassword('faculty123');
    }
  };

  return (
    <div className="d-flex min-vh-100 overflow-hidden bg-white animate-fade-in">

      {/* ================= LEFT SIDE (BRANDING) ================= */}
      <div className="d-none d-lg-flex flex-column justify-content-center align-items-center col-lg-6 position-relative text-white p-5 text-center"
        style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #3b82f6 100%)" }}>

        {/* Abstract Shapes */}
        <div className="position-absolute top-0 start-0 w-100 h-100 opacity-10"
          style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "40px 40px" }}>
        </div>
        <div className="position-absolute rounded-circle bg-white opacity-5 animate-pulse" style={{ width: 300, height: 300, top: -50, left: -50, filter: "blur(50px)" }}></div>
        <div className="position-absolute rounded-circle bg-info opacity-10 animate-pulse" style={{ width: 400, height: 400, bottom: -100, right: -100, filter: "blur(60px)", animationDelay: '1s' }}></div>

        <div className="position-relative z-1 animate-fade-in-right">
          <div className="bg-accent-subtle p-4 rounded-4 d-inline-flex mb-4 backdrop-blur shadow-lg border border-accent-subtle">
            <FaUniversity size={55} className="text-accent" />
          </div>
          <h1 className="fw-bolder mb-3 display-5 ls-tight">Faculty Recruitment <br /> <span className="text-accent">Portal 2026</span></h1>
          <p className="lead text-primary-subtle mb-5 px-5" style={{ fontWeight: 300 }}>
            Excellence in Education. Start your academic career with the nation's leading research university.
          </p>

          <div className="row g-3 w-75 mx-auto">
            <div className="col-6">
              <div className="bg-accent-subtle p-3 rounded-3 backdrop-blur border border-accent-subtle h-100 hover-lift pointer transition-all">
                <h3 className="fw-bold mb-0">2026</h3>
                <small className="opacity-75 text-uppercase ls-1" style={{ fontSize: "0.7rem" }}>Academic Session</small>
              </div>
            </div>
            <div className="col-6">
              <div className="bg-accent-subtle p-3 rounded-3 backdrop-blur border border-accent-subtle h-100 hover-lift pointer transition-all">
                <h3 className="fw-bold mb-0">15 Mar</h3>
                <small className="opacity-75 text-uppercase ls-1" style={{ fontSize: "0.7rem" }}>Application Deadline</small>
              </div>
            </div>
          </div>
        </div>

        <div className="position-absolute bottom-0 w-100 p-4 text-center text-white-50 small">
          &copy; 2026 University Administration. Secure & Confidential System.
        </div>
      </div>

      {/* ================= RIGHT SIDE (FORM) ================= */}
      <div className="col-12 col-lg-6 d-flex align-items-center justify-content-center p-4 position-relative bg-light bg-opacity-10">
        {/* Subtle Background Blobs for Right Side */}
        <div className="position-absolute top-0 end-0 bg-primary opacity-5 rounded-circle" style={{ width: 200, height: 200, filter: "blur(80px)", transform: "translate(50%, -50%)" }}></div>

        <div className="w-100 animate-fade-in" style={{ maxWidth: 440 }}>

          {/* MOBILE HEADER */}
          <div className="text-center d-lg-none mb-5">
            <div className="bg-primary text-white p-3 rounded-circle d-inline-block shadow-sm mb-3">
              <FaUniversity size={30} />
            </div>
            <h4 className="fw-bold text-dark">Faculty Portal</h4>
          </div>

          <div className="mb-5 text-center text-lg-start">
            <h2 className="fw-bold text-dark mb-2">
              {mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
            </h2>
            <p className="text-secondary">
              {mode === 'login' ? 'Enter your credentials to access your dashboard.' :
                mode === 'signup' ? 'Follow the steps to register a new applicant account.' :
                  'Follow the steps to securely reset your password.'}
            </p>
          </div>

          {/* ERROR / SUCCESS MSGS */}
          {error && (
            <div className="alert alert-danger border-danger-subtle bg-danger-subtle text-danger d-flex align-items-center gap-2 small shadow-sm mb-4 rounded-3 animate-fade-in">
              <FaLock /> {error}
            </div>
          )}
          {successMsg && (
            <div className="alert alert-success border-success-subtle bg-success-subtle text-success d-flex align-items-center gap-2 small shadow-sm mb-4 rounded-3 animate-fade-in">
              <FaCheck /> {successMsg}
            </div>
          )}

          {/* ================= LOGIN FORM ================= */}
          {mode === 'login' && (
            <div className="animate-fade-in">
              {/* ROLE SWITCH */}
              <div className="bg-white p-1 rounded-4 border d-flex mb-4 shadow-sm overflow-hidden">
                <button onClick={() => switchRole('user')} className={`flex-grow-1 p-3 border-0 transition-all rounded-3 d-flex align-items-center justify-content-center gap-2 ${role === 'user' ? 'bg-primary text-white fw-bold shadow' : 'bg-transparent text-muted'}`}>
                  <FaUserGraduate /> Faculty
                </button>
                <button onClick={() => switchRole('admin')} className={`flex-grow-1 p-3 border-0 transition-all rounded-3 d-flex align-items-center justify-content-center gap-2 ${role === 'admin' ? 'bg-primary text-white fw-bold shadow' : 'bg-transparent text-muted'}`}>
                  <FaUserShield /> Admin
                </button>
              </div>

              <form onSubmit={handleLogin} noValidate>
                <div className="mb-3">
                  <label className="fw-bold small text-secondary mb-1 ls-1">EMAIL ADDRESS</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0 ps-3 text-secondary" style={{ borderRadius: '12px 0 0 12px' }}><FaEnvelope /></span>
                    <input className={`form-control border-start-0 py-2 ps-2 shadow-none bg-white ${submitted && !email ? 'border-end-0' : ''}`} placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required style={{ borderColor: "#dee2e6", borderRadius: submitted && !email ? '0' : '0 12px 12px 0' }} />
                    {submitted && !email && (
                      <span className="input-group-text bg-white border-start-0 pe-3 text-danger" style={{ borderColor: "#dee2e6", borderRadius: '0 12px 12px 0' }}>
                        <FaExclamationCircle />
                      </span>
                    )}
                  </div>
                </div>

                <div className="mb-4">
                  <label className="fw-bold small text-secondary mb-1 ls-1">PASSWORD</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0 ps-3 text-secondary" style={{ borderRadius: '12px 0 0 12px' }}><FaLock /></span>
                    <input type={showPassword ? "text" : "password"} className="form-control border-start-0 border-end-0 py-2 ps-2 shadow-none bg-white" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{ borderColor: "#dee2e6" }} />
                    {submitted && !password && (
                      <span className="input-group-text bg-white border-start-0 border-end-0 pe-1 text-danger" style={{ borderColor: "#dee2e6" }}>
                        <FaExclamationCircle />
                      </span>
                    )}
                    <button type="button" className="input-group-text bg-white border-start-0 pe-3 text-secondary" onClick={() => setShowPassword(!showPassword)} style={{ borderLeft: 'none', cursor: 'pointer', borderRadius: '0 12px 12px 0' }}>
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  <div className="text-end mt-1">
                    <button type="button" onClick={() => switchMode('forgot_password')} className="btn btn-link p-0 text-decoration-none small text-primary fw-medium hover-lift">Forgot Password?</button>
                  </div>
                </div>

                <button disabled={loading} className={`btn w-100 py-3 rounded-3 fw-bold shadow hover-lift transition-all text-white ${role === 'admin' ? 'btn-dark' : 'btn-primary'}`}
                  style={{
                    background: role === 'admin' ? '#0f172a' : 'linear-gradient(to right, #2563eb, #3b82f6)',
                    border: 'none',
                    borderRadius: '12px'
                  }}>
                  {loading ? <FaSpinner className="spin" /> : 'Sign In to Portal'}
                </button>
              </form>
            </div>
          )}

          {/* ================= SIGNUP FORM ================= */}
          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="animate-fade-in" noValidate>
              <div className="mb-3">
                <label className="fw-bold small text-secondary mb-1 ls-1">EMAIL ADDRESS</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 ps-3 text-secondary"><FaEnvelope /></span>
                  <input
                    type="email"
                    className={`form-control border-start-0 py-2 ps-2 shadow-none ${submitted && !email && !showOtpInput ? 'border-end-0' : ''}`}
                    placeholder="name@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onInput={(e) => {
                      e.target.value = e.target.value.replace(/\s/g, '');
                    }}
                    disabled={showOtpInput}
                    required
                    style={{ borderRadius: submitted && !email && !showOtpInput ? '0' : '' }}
                  />
                  {submitted && !email && !showOtpInput && (
                    <span className="input-group-text bg-white border-start-0 pe-2 text-danger">
                      <FaExclamationCircle />
                    </span>
                  )}
                  {!showOtpInput && (
                    <button type="button" className="btn btn-dark px-4" onClick={handleSendOtp} disabled={loading} style={{ borderRadius: '0 12px 12px 0' }}>
                      {loading ? <FaSpinner className="spin" /> : "Get OTP"}
                    </button>
                  )}
                </div>
              </div>

              {showOtpInput && (
                <div className="animate-fade-in">
                  <div className="mb-3">
                    <label className="fw-bold small text-secondary mb-1 ls-1">VERIFICATION CODE</label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0 ps-3 text-secondary"><FaKey /></span>
                      <input
                        className={`form-control border-start-0 py-2 ps-2 shadow-none letter-spacing-2 fw-bold ${submitted && !otp ? 'border-end-0' : ''}`}
                        placeholder="123456"
                        maxLength={6}
                        value={otp}
                        onChange={e => setOtp(e.target.value)}
                        onInput={(e) => {
                          e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); // Numeric 6 digits
                        }}
                        required
                        style={{ borderRadius: submitted && !otp ? '0' : '0 12px 12px 0' }}
                      />
                      {submitted && !otp && (
                        <span className="input-group-text bg-white border-start-0 pe-3 text-danger" style={{ borderRadius: '0 12px 12px 0' }}>
                          <FaExclamationCircle />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="fw-bold small text-secondary mb-1 ls-1">CREATE PASSWORD</label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0 ps-3 text-secondary"><FaLock /></span>
                      <input type={showPassword ? "text" : "password"} className={`form-control border-start-0 border-end-0 py-2 ps-2 shadow-none ${submitted && !password ? 'border-danger-subtle' : ''}`} placeholder="Strong password" value={password} onChange={e => setPassword(e.target.value)} required />
                      {submitted && !password && (
                        <span className="input-group-text bg-white border-start-0 border-end-0 pe-1 text-danger">
                          <FaExclamationCircle />
                        </span>
                      )}
                      <button type="button" className="input-group-text bg-white border-start-0 pe-3 text-secondary" onClick={() => setShowPassword(!showPassword)} style={{ borderLeft: 'none', cursor: 'pointer' }}>
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>

                  <button disabled={loading} className="btn w-100 py-3 rounded-3 fw-bold shadow-sm text-white" style={{ background: 'linear-gradient(to right, #059669, #10b981)', border: 'none' }}>
                    {loading ? <FaSpinner className="spin" /> : 'Create Account'}
                  </button>
                </div>
              )}

              <div className="text-center mt-4 pt-3 border-top">
                <button type="button" className="btn btn-link fw-bold text-decoration-none" onClick={() => switchMode('login')}>
                  <FaArrowRight className="me-1" style={{ transform: "rotate(180deg)" }} /> Back to Login
                </button>
              </div>
            </form>
          )}

          {/* ================= FORGOT PASSWORD FORM ================= */}
          {mode === 'forgot_password' && (
            <form onSubmit={handleResetPassword} className="animate-fade-in" noValidate>
              <div className="mb-3">
                <label className="fw-bold small text-secondary mb-1 ls-1">REGISTERED EMAIL</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 ps-3 text-secondary"><FaEnvelope /></span>
                  <input
                    type="email"
                    className={`form-control border-start-0 py-2 ps-2 shadow-none ${submitted && !email && !showOtpInput ? 'border-end-0' : ''}`}
                    placeholder="name@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onInput={(e) => {
                      e.target.value = e.target.value.replace(/\s/g, '');
                    }}
                    disabled={showOtpInput}
                    required
                    style={{ borderRadius: submitted && !email && !showOtpInput ? '0' : '' }}
                  />
                  {submitted && !email && !showOtpInput && (
                    <span className="input-group-text bg-white border-start-0 pe-2 text-danger">
                      <FaExclamationCircle />
                    </span>
                  )}
                  {!showOtpInput && (
                    <button type="button" className="btn btn-dark px-4" onClick={handleSendResetOtp} disabled={loading} style={{ borderRadius: '0 12px 12px 0' }}>
                      {loading ? <FaSpinner className="spin" /> : "Send Code"}
                    </button>
                  )}
                </div>
              </div>

              {showOtpInput && (
                <div className="animate-fade-in">
                  <div className="mb-3">
                    <label className="fw-bold small text-secondary mb-1 ls-1">RESET CODE</label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0 ps-3 text-secondary"><FaKey /></span>
                      <input
                        className={`form-control border-start-0 py-2 ps-2 shadow-none letter-spacing-2 fw-bold ${submitted && !otp ? 'border-end-0' : ''}`}
                        placeholder="123456"
                        maxLength={6}
                        value={otp}
                        onChange={e => setOtp(e.target.value)}
                        onInput={(e) => {
                          e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); // Numeric 6 digits
                        }}
                        required
                        style={{ borderRadius: submitted && !otp ? '0' : '0 12px 12px 0' }}
                      />
                      {submitted && !otp && (
                        <span className="input-group-text bg-white border-start-0 pe-3 text-danger" style={{ borderRadius: '0 12px 12px 0' }}>
                          <FaExclamationCircle />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="fw-bold small text-secondary mb-1 ls-1">NEW PASSWORD</label>
                    <div className="input-group">
                      <span className="input-group-text bg-white border-end-0 ps-3 text-secondary"><FaLock /></span>
                      <input type={showPassword ? "text" : "password"} className={`form-control border-start-0 border-end-0 py-2 ps-2 shadow-none ${submitted && !password ? 'border-danger-subtle' : ''}`} placeholder="Set new password" value={password} onChange={e => setPassword(e.target.value)} required />
                      {submitted && !password && (
                        <span className="input-group-text bg-white border-start-0 border-end-0 pe-1 text-danger">
                          <FaExclamationCircle />
                        </span>
                      )}
                      <button type="button" className="input-group-text bg-white border-start-0 pe-3 text-secondary" onClick={() => setShowPassword(!showPassword)} style={{ borderLeft: 'none', cursor: 'pointer' }}>
                        {showPassword ? <FaEyeSlash /> : <FaEye />}
                      </button>
                    </div>
                  </div>

                  <button disabled={loading} className="btn w-100 py-3 rounded-3 fw-bold shadow-sm text-white" style={{ background: 'linear-gradient(to right, #6366f1, #4f46e5)', border: 'none' }}>
                    {loading ? <FaSpinner className="spin" /> : 'Update Password'}
                  </button>
                </div>
              )}

              <div className="text-center mt-4 pt-3 border-top">
                <button type="button" className="btn btn-link fw-bold text-decoration-none" onClick={() => switchMode('login')}>
                  <FaArrowRight className="me-1" style={{ transform: "rotate(180deg)" }} /> Back to Login
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};

export default Login;
