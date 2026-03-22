import React, { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = async (email, password, role) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const loginRes = await fetch(`http://${apiHost}:8000/api/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: email, password, role }), // Send role to backend
      });

      if (loginRes.ok) {
        const data = await loginRes.json();
        setUser(data);
        localStorage.setItem('user', JSON.stringify(data));
        return data;
      }

      // Login failed
      const errorData = await loginRes.json().catch(() => ({}));
      throw new Error(errorData.error || 'Login failed. Please check your credentials.');

    } catch (err) {
      console.error("Login Error:", err);
      setError(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const requestOTP = async (email) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/login/otp-request/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (email, otp) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/login/otp-verify/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');

      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const requestSignupOTP = async (email) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/signup/otp-request/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const registerVerified = async (email, password, otp, role = 'student', adminCode = '') => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/signup/verify/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, otp, role, admin_code: adminCode }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const requestPhoneSignupOTP = async (phone, email) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/signup/phone-otp-request/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone, email }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const registerPhoneVerified = async (phone, password, otp) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/signup/phone-verify/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ phone, password, otp }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      setUser(data);
      localStorage.setItem('user', JSON.stringify(data));
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };



  const requestPasswordReset = async (email) => {
    setLoading(true);
    setError(null);
    // Use current hostname so mobile devices reach the right server
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/password-reset/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          frontend_url: window.location.origin, // So email link matches current host/port
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send reset link');
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const confirmPasswordReset = async (uid, token, password) => {
    setLoading(true);
    setError(null);
    const apiHost = window.location.hostname;
    try {
      const res = await fetch(`http://${apiHost}:8000/api/password-reset-confirm/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, token, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset password');
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        requestOTP,
        verifyOTP,
        requestSignupOTP,
        registerVerified,
        requestPhoneSignupOTP,
        registerPhoneVerified,
        requestPasswordReset,
        confirmPasswordReset,
        logout,
        loading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};
