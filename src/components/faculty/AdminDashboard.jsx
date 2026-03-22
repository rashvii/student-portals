import AdminApplicationView from "./AdminApplicationView";
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  FaSearch,
  FaCheckCircle,
  FaTimesCircle,
  FaChartBar,
  FaUsers,
  FaSignOutAlt,
  FaUserClock,
  FaUserCheck,
  FaUserTimes,
  FaFileInvoice,
  FaEye,
  FaEyeSlash,
  FaUserShield,
  FaHourglassHalf,
  FaEnvelope,
  FaTrash,
  FaExclamationTriangle,
  FaInfoCircle,
  FaGraduationCap,
  FaFileUpload,
  FaFilter,
  FaCalendarAlt,
  FaUser,
  FaCheck
} from "react-icons/fa";

const API = "http://localhost:8000/api";

const AdminDashboard = ({ onLogout }) => {
  const [activeView, setActiveView] = useState("dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const [selectedApp, setSelectedApp] = useState(null);
  const [reviewAppId, setReviewAppId] = useState(null);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [bulkReport, setBulkReport] = useState(null);

  // Advanced Onboarding Layout States
  const [userSubView, setUserSubView] = useState("onboard"); // list | onboard
  const [facultyList, setFacultyList] = useState([]);
  const [onboardStep, setOnboardStep] = useState(1); // 1: Upload, 2: Preview, 3: Success
  const [onboardingPreview, setOnboardingPreview] = useState(null);
  const [onboardFile, setOnboardFile] = useState(null);

  // Edit Faculty State
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [editFormData, setEditFormData] = useState({ full_name: '', department: '', designation: '' });

  /* ================= FETCH APPLICATIONS ================= */
  const fetchApplications = async () => {
    try {
      const res = await axios.get(`${API}/applications/`);
      setApplications(res.data || []);
    } catch (err) {
      console.error("FETCH ERROR:", err);
    } finally {
      setLoading(false);
      setLastUpdated(new Date());
    }
  };

  useEffect(() => {
    fetchApplications();
    fetchFacultyList();

    const interval = setInterval(() => {
      fetchApplications();
      fetchFacultyList();
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  const fetchFacultyList = async () => {
    try {
      const res = await axios.get(`${API}/faculty-list/`);
      setFacultyList(res.data);
    } catch (err) { console.error("Faculty Fetch Error", err); }
  };

  /* ================= UPDATE STATUS ================= */
  const updateStatus = async (id, status) => {
    try {
      await axios.put(`${API}/applications/${id}/status/`, { status });

      setApplications(prev =>
        prev.map(app =>
          app.id === id ? { ...app, status } : app
        )
      );

      if (selectedApp?.id === id) {
        setSelectedApp(prev => ({ ...prev, status }));
      }
    } catch {
      alert("Failed to update status");
    }
  };

  /* ================= DELETE APPLICATION ================= */
  const deleteApplication = async (id) => {
    if (!window.confirm("Are you sure you want to PERMANENTLY delete this application? This action cannot be undone.")) {
      return;
    }

    try {
      await axios.delete(`${API}/applications/${id}/`);
      setApplications(prev => prev.filter(app => app.id !== id));
      if (selectedApp?.id === id) setSelectedApp(null);
      if (reviewAppId === id) setReviewAppId(null);
      showToast("Application deleted successfully.");
    } catch (err) {
      console.error("DELETE ERROR:", err);
      showToast("Failed to delete application.", "error");
    }
  };

  /* ================= INVITE USER ================= */
  const handleInviteUser = async () => {
    setInviteError("");
    setInviteSuccess("");

    if (!inviteEmail || !inviteName) {
      setInviteError("Please enter both Name and Email.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail)) {
      setInviteError("Please enter a valid email address.");
      return;
    }
    if (inviteName.trim().length < 3) {
      setInviteError("Name must be at least 3 characters long.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API}/invite-user/`, {
        email: inviteEmail,
        full_name: inviteName
      });
      setInviteSuccess(res.data.message || "Invitation sent successfully!");
      setInviteEmail("");
      setInviteName("");
      fetchFacultyList(); // Refresh list to show the new invite

      // Clear success message after 3 seconds
      setTimeout(() => setInviteSuccess(""), 5000);
    } catch (err) {
      setInviteError(err.response?.data?.error || "Failed to send invitation.");
    } finally {
      setLoading(false);
    }
  };

  /* ================= BULK UPLOAD ================= */
  const handleBulkUpload = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    setBulkReport(null);
    try {
      const res = await axios.post(`${API}/bulk-create-users/`, formData);
      setBulkReport(res.data);
      if (res.data.success_count > 0) {
        showToast(`Successfully created ${res.data.success_count} users!`);
      }
    } catch (err) {
      showToast(err.response?.data?.error || "Bulk upload failed", "error");
    } finally {
      setLoading(false);
    }
  };

  /* ================= REAL-WORLD ONBOARDING WIZARD ================= */
  const handleOnboardFileUpload = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", "preview");

    setLoading(true);
    try {
      const res = await axios.post(`${API}/bulk-create-users/`, formData);
      setOnboardingPreview(res.data.preview);
      setOnboardFile(file);
      setOnboardStep(2);
    } catch (err) {
      alert(err.response?.data?.error || "File validation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleProcessOnboarding = async () => {
    const formData = new FormData();
    formData.append("file", onboardFile);
    formData.append("mode", "save");

    setLoading(true);
    try {
      const res = await axios.post(`${API}/bulk-create-users/`, formData);
      setBulkReport(res.data);
      setOnboardStep(3);
      fetchFacultyList();
    } catch (err) {
      alert("Processing failed");
    } finally {
      setLoading(false);
    }
  };

  const [actionLoading, setActionLoading] = useState(false);

  const handleToggleUserStatus = async (id) => {
    setActionLoading(true);
    try {
      await axios.post(`${API}/toggle-user/${id}/`);
      await fetchFacultyList();
      showToast("User account status updated successfully.");
    } catch (err) {
      showToast(err.response?.data?.error || "Action failed. Please try again.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleResendInvite = async (id) => {
    setActionLoading(true);
    try {
      const res = await axios.post(`${API}/resend-invite/${id}/`);
      showToast(res.data.message || "Invitation reminder sent successfully.");
    } catch (err) {
      // Show specific error from backend (e.g. "User account already active")
      showToast(err.response?.data?.error || "Resend failed. Please check mail server settings.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditFaculty = (faculty) => {
    setEditingFaculty(faculty);
    setEditFormData({
      full_name: faculty.full_name,
      department: faculty.department,
      designation: faculty.designation
    });
  };

  const handleUpdateFaculty = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await axios.put(`${API}/edit-faculty/${editingFaculty.id}/`, editFormData);
      await fetchFacultyList();
      showToast("Faculty details updated successfully!");
      setEditingFaculty(null);
    } catch (err) {
      showToast(err.response?.data?.error || "Update failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  /* ================= TOAST NOTIFICATIONS ================= */
  const [toast, setToast] = useState(null); // { message, type: 'success' | 'error' }

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* ================= STATS ================= */
  const stats = {
    total: applications.length,
    pending: applications.filter(a => a.status === "pending").length,
    seen: applications.filter(a => a.status === "seen").length,
    approved: applications.filter(a => a.status === "approved").length,
    rejected: applications.filter(a => a.status === "rejected").length
  };

  const filteredApps = applications.filter(app =>
    app.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100 bg-light">
        <div className="spinner-border text-primary" role="status"></div>
        <span className="ms-3 fw-medium text-secondary">Loading Admin Dashboard...</span>
      </div>
    );
  }

  return (
    <div className="d-flex" style={{ minHeight: "100vh", background: "#f8fafc" }}>

      {/* TOAST COMPONENT */}
      {toast && (
        <div className={`position-fixed bottom-0 end-0 m-4 p-3 rounded-3 shadow-lg d-flex align-items-center gap-3 animate-fade-in text-white ${toast.type === 'error' ? 'bg-danger' : 'bg-success'}`} style={{ zIndex: 1050, minWidth: 300 }}>
          {toast.type === 'error' ? <FaExclamationTriangle className="fs-5" /> : <FaCheckCircle className="fs-5" />}
          <div className="fw-medium">{toast.message}</div>
        </div>
      )}

      {/* ================= SIDEBAR ================= */}_
      <div className="d-flex flex-column shadow-lg position-fixed start-0 top-0 bottom-0 text-white"
        style={{ width: 260, zIndex: 100, background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #3b82f6 100%)" }}>

        <div className="p-4 border-bottom border-white border-opacity-10">
          <div className="d-flex align-items-center gap-3">
            <div className="bg-accent-subtle p-2 rounded-3 shadow-sm backdrop-blur border border-accent-subtle">
              <FaUserShield size={22} className="text-accent" />
            </div>
            <div>
              <h6 className="fw-bold mb-0 text-white">Faculty Admin</h6>
              <small className="text-white-50 text-uppercase letter-spacing-2" style={{ fontSize: "0.65rem" }}>Recruitment Portal</small>
            </div>
          </div>
        </div>

        <div className="p-3 mt-2">
          <p className="text-uppercase text-white-50 fw-bold mb-3 ps-3 letter-spacing-2" style={{ fontSize: "0.7rem" }}>Main Menu</p>

          <SidebarItem label="Dashboard" icon={<FaChartBar />}
            active={activeView === "dashboard"}
            onClick={() => setActiveView("dashboard")} />

          <SidebarItem label="Applications" icon={<FaFileInvoice />}
            active={activeView === "applications"}
            onClick={() => setActiveView("applications")}
            badge={stats.pending > 0 ? stats.pending : null} />

          <SidebarItem label="Invite User" icon={<FaUsers />}
            active={activeView === "users"}
            onClick={() => setActiveView("users")} />
        </div>

        <div className="mt-auto p-3 border-top border-white border-opacity-10">
          <button onClick={onLogout} className="btn btn-outline-light border-0 w-100 d-flex align-items-center justify-content-center gap-2 text-danger-custom hover-bg-white-10">
            <FaSignOutAlt /> Log Out
          </button>
        </div>
      </div>

      {/* ================= MAIN CONTENT ================= */}
      <div className="flex-grow-1 p-4 p-lg-5" style={{ marginLeft: 260 }}>

        <header className="mb-5 d-flex justify-content-between align-items-center animate-fade-in">
          <div>
            <h4 className="fw-bolder text-dark mb-1">
              {activeView === 'dashboard' && "Overview"}
              {activeView === 'applications' && "Application Management"}
              {activeView === 'users' && "User Management"}
            </h4>
            <div className="d-flex align-items-center gap-2">
              <span className="text-muted small">Welcome back, Administrator</span>
              <span className="text-muted small">•</span>
              <span className="text-muted small">{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
            </div>
          </div>
          <div className="d-flex align-items-center gap-3">
            <span className="text-muted small me-2 d-none d-md-inline" title="Last background fetch">
              Last Sync: {lastUpdated.toLocaleTimeString()}
            </span>
            <span className="badge bg-white text-success border shadow-sm px-3 py-2 rounded-pill d-flex align-items-center gap-2">
              <span className="position-relative d-flex h-2 w-2">
                <span className="animate-ping position-absolute d-inline-flex h-100 w-100 rounded-circle bg-success opacity-75"></span>
                <span className="position-relative d-inline-flex rounded-circle h-2 w-2 bg-success" style={{ width: 8, height: 8 }}></span>
              </span>
              System Online
            </span>
          </div>
        </header>

        {/* ================= DASHBOARD VIEW ================= */}
        {activeView === "dashboard" && (
          <div className="animate-fade-in">
            {/* STAT CARDS */}
            <div className="row g-4 mb-5">
              <StatCard title="Total Applications" value={stats.total} icon={<FaFileInvoice />} color="primary" />
              <StatCard title="Pending Review" value={stats.pending} icon={<FaUserClock />} color="warning" />
              <StatCard title="Approved" value={stats.approved} icon={<FaCheckCircle />} color="success" />
              <StatCard title="Rejected" value={stats.rejected} icon={<FaTimesCircle />} color="danger" />
            </div>

            {/* RECENT TABLE */}
            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="card-header bg-white p-4 border-bottom d-flex justify-content-between align-items-center">
                <h6 className="fw-bold mb-0">Recent Activity</h6>
                <button className="btn btn-sm btn-link text-decoration-none fw-bold" onClick={() => setActiveView('applications')}>View All</button>
              </div>
              <div className="table-responsive">
                <table className="table align-middle mb-0 table-hover">
                  <thead className="bg-light">
                    <tr>
                      <th className="ps-4 text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Applicant</th>
                      <th className="text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Submitted</th>
                      <th className="text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Status</th>
                      <th className="text-end pe-4 text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.slice(0, 5).map(app => (
                      <tr key={app.id}>
                        <td className="ps-4">
                          <div className="d-flex align-items-center gap-3">
                            <div className="bg-primary-subtle rounded-circle d-flex align-items-center justify-content-center text-primary fw-bold" style={{ width: 40, height: 40 }}>
                              {app.full_name?.charAt(0)}
                            </div>
                            <div>
                              <div className="fw-bold text-dark">{app.full_name}</div>
                              <div className="text-muted small">{app.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="text-muted small fw-medium">
                          {new Date(app.created_at).toLocaleDateString()}
                        </td>
                        <td><StatusBadge status={app.status} /></td>
                        <td className="text-end pe-4">
                          <button className="btn btn-sm btn-light border shadow-sm rounded-pill px-3 fw-medium transition-all hover-lift" onClick={() => setReviewAppId(app.id)}>
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= APPLICATIONS VIEW ================= */}
        {activeView === "applications" && (
          <div className="animate-fade-in">

            <div className="d-flex justify-content-between mb-4">
              <div className="input-group shadow-sm rounded-pill overflow-hidden" style={{ maxWidth: 350 }}>
                <span className="input-group-text bg-white border-0 ps-3"><FaSearch className="text-muted" /></span>
                <input
                  className="form-control border-0 ps-2"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
              <div className="table-responsive">
                <table className="table align-middle mb-0 table-hover">
                  <thead className="bg-light">
                    <tr>
                      <th className="ps-4 text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Applicant Detail</th>
                      <th className="text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Mobile</th>
                      <th className="text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Applied Date</th>
                      <th className="text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Current Status</th>
                      <th className="text-end pe-4 text-uppercase text-muted small fw-bold letter-spacing-2" style={{ fontSize: '0.7rem' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApps.map(app => (
                      <tr key={app.id}>
                        <td className="ps-4">
                          <div className="fw-bold text-dark">{app.full_name}</div>
                          <div className="text-muted small">{app.email}</div>
                        </td>
                        <td className="text-muted small fw-medium">{app.mobile}</td>
                        <td className="text-muted small fw-medium">{new Date(app.created_at).toLocaleDateString()}</td>
                        <td><StatusBadge status={app.status} /></td>
                        <td className="text-end pe-4">
                          <div className="d-flex justify-content-end gap-2">
                            <button className="btn btn-sm btn-white border shadow-sm rounded-pill" title="Quick View" onClick={() => setSelectedApp(app)}>
                              <FaEye className="text-secondary" />
                            </button>
                            <button className="btn btn-sm btn-white border shadow-sm rounded-pill text-danger" title="Delete Application" onClick={() => deleteApplication(app.id)}>
                              <FaTrash />
                            </button>
                            <button className="btn btn-sm btn-primary shadow-sm fw-medium px-3 rounded-pill" onClick={() => setReviewAppId(app.id)}>
                              Review
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredApps.length === 0 && (
                      <tr>
                        <td colSpan="5" className="text-center p-5 text-muted">No applications found matching your search.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= BULK ONBOARDING VIEW ================= */}
        {activeView === "users" && (
          <div className="animate-fade-in p-2">
            <div className="animate-fade-in" style={{ maxWidth: 900 }}>
              <div className="card border-0 shadow-lg rounded-4 p-0 overflow-hidden mb-4">
                <div className="bg-primary p-4 text-white">
                  <h5 className="fw-bold mb-1">Faculty Onboarding Wizard</h5>
                  <p className="mb-0 opacity-75 small">Streamlined process to onboard multiple faculty members.</p>
                </div>

                <div className="p-5">
                  {/* WIZARD STEPS INDICATOR */}
                  <div className="d-flex justify-content-center gap-5 mb-5">
                    <WizardStep num={1} label="Upload" active={onboardStep === 1} completed={onboardStep > 1} />
                    <WizardStep num={2} label="Preview & Validate" active={onboardStep === 2} completed={onboardStep > 2} />
                    <WizardStep num={3} label="Process" active={onboardStep === 3} completed={onboardStep > 3} />
                  </div>

                  {/* STEP 1: RESTORED ORIGINAL INVITE + NEW BULK OPTION */}
                  {onboardStep === 1 && (
                    <div className="animate-fade-in" style={{ maxWidth: 850 }}>
                      <div className="row g-4">
                        {/* ORIGINAL INVITE USER CARD */}
                        <div className="col-lg-6">
                          <div className="card border-0 shadow-sm rounded-4 p-4 h-100">
                            <div className="d-flex align-items-center gap-3 mb-4">
                              <div className="bg-primary-subtle p-3 rounded-circle text-primary">
                                <FaEnvelope size={24} />
                              </div>
                              <div>
                                <h5 className="fw-bold mb-0">Invite New Faculty</h5>
                                <p className="text-muted small mb-0">Send a single email invitation.</p>
                              </div>
                            </div>

                            {inviteError && (
                              <div className="alert alert-danger border-danger-subtle bg-danger-subtle text-danger d-flex align-items-center gap-2 small shadow-sm mb-3 rounded-3 p-2">
                                <FaExclamationTriangle /> {inviteError}
                              </div>
                            )}

                            {inviteSuccess && (
                              <div className="alert alert-success border-success-subtle bg-success-subtle text-success d-flex align-items-center gap-2 small shadow-sm mb-3 rounded-3 p-2">
                                <FaCheckCircle /> {inviteSuccess}
                              </div>
                            )}

                            <div className="mb-3">
                              <label className="form-label fw-bold small text-secondary text-uppercase letter-spacing-2" style={{ fontSize: '0.7rem' }}>Full Name</label>
                              <div className="input-group">
                                <span className="input-group-text bg-light border-end-0 text-muted"><FaUser /></span>
                                <input className="form-control border-start-0 bg-light shadow-none" placeholder="John Doe" value={inviteName} onChange={e => setInviteName(e.target.value)} />
                              </div>
                            </div>

                            <div className="mb-4">
                              <label className="form-label fw-bold small text-secondary text-uppercase letter-spacing-2" style={{ fontSize: '0.7rem' }}>Email Address</label>
                              <div className="input-group">
                                <span className="input-group-text bg-light border-end-0 text-muted"><FaEnvelope /></span>
                                <input className="form-control border-start-0 bg-light shadow-none" placeholder="user@university.edu" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
                              </div>
                            </div>

                            <button className="btn btn-primary w-100 py-3 shadow-lg fw-bold rounded-3" onClick={handleInviteUser}>
                              Send Invitation
                            </button>
                          </div>
                        </div>

                        {/* BULK CREATE CARD (SIDE BY SIDE) */}
                        <div className="col-lg-6">
                          <div className="card border-0 shadow-sm rounded-4 p-4 h-100">
                            <div className="d-flex align-items-center gap-3 mb-4">
                              <div className="bg-success-subtle p-3 rounded-circle text-success">
                                <FaUsers size={24} />
                              </div>
                              <div>
                                <h5 className="fw-bold mb-0">Create Bulk Faculty</h5>
                                <p className="text-muted small mb-0">Upload CSV to create multiple accounts.</p>
                              </div>
                            </div>

                            <div className="mb-4 text-center p-4 border border-2 border-dashed rounded-4 bg-light">
                              <input
                                type="file"
                                id="onboardCsv"
                                className="d-none"
                                accept=".csv"
                                onChange={(e) => {
                                  const file = e.target.files[0];
                                  if (file) handleOnboardFileUpload(file);
                                }}
                              />
                              <label htmlFor="onboardCsv" className="btn btn-outline-success fw-bold px-4 py-2 rounded-pill mb-2" style={{ cursor: 'pointer' }}>
                                Choose CSV File
                              </label>
                              <div className="mb-2">
                                <p className="small text-muted mb-0"><strong>Mandatory:</strong> Email (Unique)</p>
                                <p className="small text-muted mb-0"><strong>Optional:</strong> Full Name</p>
                              </div>
                              <button className="btn btn-link text-decoration-none small fw-bold text-success mt-1 p-0" onClick={() => {
                                const content = "Full Name,Email\n" +
                                  "John Doe,john.doe@example.com\n" +
                                  ",faculty.member@example.com";
                                const link = document.createElement('a'); link.href = 'data:text/csv;charset=utf-8,' + encodeURI(content);
                                link.download = 'faculty_onboarding_template.csv'; link.click();
                              }}>Download CSV Template</button>
                            </div>

                            <div className="mt-auto opacity-50 small text-center">
                              <FaInfoCircle className="me-1" /> Preview step follows after upload
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: PREVIEW & VALIDATE */}
                  {onboardStep === 2 && onboardingPreview && (
                    <div className="animate-fade-in">
                      <div className="d-flex justify-content-between align-items-center mb-4">
                        <h6 className="fw-bold mb-0">Record Validation Summary</h6>
                        <span className="badge bg-light text-dark border p-2 px-3 rounded-pill fw-medium">
                          {onboardingPreview.filter(p => p.is_valid).length} Valid / {onboardingPreview.filter(p => !p.is_valid).length} Invalid
                        </span>
                      </div>
                      <div className="table-responsive border rounded-4 mb-4" style={{ maxHeight: 350 }}>
                        <table className="table align-middle table-hover mb-0">
                          <thead className="bg-light sticky-top">
                            <tr style={{ zIndex: 10 }}>
                              <th className="small ps-3">Full Name</th>
                              <th className="small">Email Address</th>
                              <th className="small text-end pe-3">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {onboardingPreview.map((p, i) => (
                              <tr key={i} className={p.is_valid ? '' : 'table-danger-subtle'}>
                                <td className="ps-3">
                                  <div className="fw-bold small">{p.full_name || 'Anonymous Faculty'}</div>
                                </td>
                                <td className="small">{p.email}</td>
                                <td className="text-end pe-3">
                                  {p.is_valid ? <FaUserCheck className="text-success" /> : <div title={p.errors.join(", ")}><FaTimesCircle className="text-danger" /></div>}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="d-flex justify-content-between">
                        <button className="btn btn-light px-4 fw-bold" onClick={() => setOnboardStep(1)}>Back</button>
                        <button className="btn btn-primary px-5 fw-bold shadow-lg" onClick={handleProcessOnboarding} disabled={onboardingPreview.filter(p => p.is_valid).length === 0}>
                          Confirm & Trigger Onboarding ({onboardingPreview.filter(p => p.is_valid).length} Users)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: PROCESS RESULTS */}
                  {onboardStep === 3 && bulkReport && (
                    <div className="text-center animate-fade-in">
                      <div className="mb-4">
                        <div className="bg-success-subtle d-inline-flex p-4 rounded-circle text-success mb-3">
                          <FaCheckCircle size={40} />
                        </div>
                        <h4>Onboarding Complete</h4>
                        <p className="text-muted">Invitation emails have been dispatched to successful accounts.</p>
                      </div>

                      <div className="row g-3 mb-5">
                        <div className="col-4">
                          <div className="p-3 border rounded-4">
                            <h2 className="fw-bold mb-0 text-primary">{bulkReport.success_count + bulkReport.failure_count}</h2>
                            <small className="text-muted text-uppercase fw-bold ls-1" style={{ fontSize: '0.6rem' }}>Total Processed</small>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="p-3 border rounded-4 border-success-subtle bg-success-subtle text-success">
                            <h2 className="fw-bold mb-0">{bulkReport.success_count}</h2>
                            <small className="text-uppercase fw-bold ls-1" style={{ fontSize: '0.6rem' }}>Successful</small>
                          </div>
                        </div>
                        <div className="col-4">
                          <div className="p-3 border rounded-4 border-danger-subtle bg-danger-subtle text-danger">
                            <h2 className="fw-bold mb-0">{bulkReport.failure_count}</h2>
                            <small className="text-uppercase fw-bold ls-1" style={{ fontSize: '0.6rem' }}>Failed</small>
                          </div>
                        </div>
                      </div>

                      {bulkReport.failure_count > 0 && (
                        <div className="text-start mb-5 animate-fade-in">
                          <h6 className="fw-bold text-danger mb-3 d-flex align-items-center gap-2">
                            <FaExclamationTriangle /> Failed Rows ({bulkReport.failure_count})
                          </h6>
                          <div className="table-responsive border rounded-4 bg-white" style={{ maxHeight: 250 }}>
                            <table className="table table-sm align-middle mb-0">
                              <thead className="bg-light">
                                <tr>
                                  <th className="small ps-3">Row</th>
                                  <th className="small">Name</th>
                                  <th className="small">Issue</th>
                                </tr>
                              </thead>
                              <tbody>
                                {bulkReport.failures?.map((f, i) => (
                                  <tr key={i}>
                                    <td className="ps-3 small fw-bold">{f.row}</td>
                                    <td className="small">{f.name || 'Unknown'}</td>
                                    <td className="small text-danger">{f.error}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <p className="small text-muted mt-2 ps-1">Tip: Correct these issues in your CSV and re-upload only the failed rows.</p>
                        </div>
                      )}

                      <div className="d-flex gap-3 justify-content-center">
                        <button className="btn btn-primary px-5 fw-bold rounded-pill shadow-sm" onClick={() => { setOnboardStep(1); setBulkReport(null); }}>Onboard More Faculty</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* AUDIT LOG PREVIEW */}
              <div className="card border-0 shadow-sm rounded-4 p-4 opacity-75">
                <h6 className="fw-bold text-muted mb-3"><FaUserShield className="me-2" /> Security Audit Preview</h6>
                <div className="small text-muted border-start ps-3">
                  <div>• Admin performed bulk onboarding of {bulkReport?.success_count || '...'} users at {new Date().toLocaleTimeString()}</div>
                  <div className="mt-1">• Secure credentials encrypted and dispatched via verified SMTP channel.</div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ================= MODALS ================= */}

      {selectedApp && (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center p-4" style={{ zIndex: 1050, background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)" }}>
          <div className="bg-white rounded-4 shadow-2xl p-0 overflow-hidden animate-slide-up" style={{ width: 500, maxWidth: "100%" }}>
            <div className="p-4 border-bottom bg-light d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0">Quick Preview</h5>
              <button className="btn-close" onClick={() => setSelectedApp(null)}></button>
            </div>
            <div className="p-4">
              <div className="d-flex align-items-center gap-3 mb-4">
                <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold fs-4 shadow-sm" style={{ width: 60, height: 60 }}>
                  {selectedApp.full_name?.charAt(0)}
                </div>
                <div>
                  <h5 className="fw-bold mb-0">{selectedApp.full_name}</h5>
                  <p className="text-muted mb-0">{selectedApp.email}</p>
                </div>
              </div>
              <div className="row g-3">
                <div className="col-6">
                  <small className="text-muted text-uppercase fw-bold" style={{ fontSize: "0.7rem" }}>Status</small>
                  <div className="mt-1"><StatusBadge status={selectedApp.status} /></div>
                </div>
                <div className="col-6">
                  <small className="text-muted text-uppercase fw-bold" style={{ fontSize: "0.7rem" }}>Applied On</small>
                  <div className="fw-medium mt-1">{new Date(selectedApp.created_at).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
            <div className="p-3 bg-light border-top text-end">
              <button className="btn btn-primary w-100 py-2 shadow-sm fw-bold" onClick={() => { setSelectedApp(null); setReviewAppId(selectedApp.id); }}>
                Open Full Review
              </button>
            </div>
          </div>
        </div>
      )}

      {reviewAppId && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-white" style={{ zIndex: 2000, overflowY: "auto" }}>
          <AdminApplicationView id={reviewAppId} onClose={() => setReviewAppId(null)} />
        </div>
      )}

      {/* ================= EDIT FACULTY MODAL ================= */}
      {editingFaculty && (
        <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center animate-fade-in" style={{ zIndex: 2050, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="card border-0 shadow-lg rounded-4 w-100 mx-3" style={{ maxWidth: 500 }}>
            <div className="card-header bg-primary text-white p-4 border-0 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0">Update Faculty Details</h5>
              <button className="btn-close btn-close-white shadow-none" onClick={() => setEditingFaculty(null)}></button>
            </div>
            <form onSubmit={handleUpdateFaculty} noValidate>
              <div className="card-body p-4">
                <div className="mb-3">
                  <label className="form-label fw-bold small text-secondary">FULL NAME</label>
                  <input className="form-control" value={editFormData.full_name} onChange={e => setEditFormData({ ...editFormData, full_name: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-bold small text-secondary">DEPARTMENT</label>
                  <input className="form-control" value={editFormData.department} onChange={e => setEditFormData({ ...editFormData, department: e.target.value })} />
                </div>
                <div className="mb-4">
                  <label className="form-label fw-bold small text-secondary">DESIGNATION</label>
                  <input className="form-control" value={editFormData.designation} onChange={e => setEditFormData({ ...editFormData, designation: e.target.value })} />
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" disabled={actionLoading} className="btn btn-primary flex-grow-1 py-3 fw-bold rounded-3">
                    {actionLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" className="btn btn-light px-4 fw-bold rounded-3" onClick={() => setEditingFaculty(null)}>Cancel</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

/* ================= HELPERS ================= */

const WizardStep = ({ num, label, active, completed }) => (
  <div className={`d-flex flex-column align-items-center gap-2 ${active ? 'text-primary' : completed ? 'text-success' : 'text-muted'}`} style={{ width: 100 }}>
    <div className={`rounded-circle d-flex align-items-center justify-content-center fw-bold border-2 ${active ? 'bg-primary text-white border-primary shadow' : completed ? 'bg-success text-white border-success' : 'bg-white border-light-subtle'}`} style={{ width: 40, height: 40 }}>
      {completed ? <FaCheckCircle /> : num}
    </div>
    <span className="small fw-bold text-center" style={{ fontSize: '0.7rem' }}>{label}</span>
  </div>
);


const SidebarItem = ({ icon, label, active, onClick, badge }) => (
  <div onClick={onClick}
    className={`d-flex align-items-center justify-content-between p-3 rounded-3 mb-2 transition-all ${active ? "bg-accent-subtle text-white shadow-sm border border-accent-subtle" : "text-white-50 hover-bg-accent"}`}
    style={{ cursor: "pointer", transition: "all 0.2s" }}>
    <div className="d-flex align-items-center gap-3">
      {icon} <span className="fw-medium" style={{ fontSize: '0.9rem' }}>{label}</span>
    </div>
    {badge && <span className="badge bg-danger rounded-pill shadow-sm">{badge}</span>}
  </div>
);

const StatCard = ({ title, value, icon, color }) => (
  <div className="col-lg-3 col-md-6">
    <div className={`card border-0 shadow-sm rounded-4 h-100 overflow-hidden position-relative hover-lift transition-all`}>
      <div className="card-body p-4 position-relative z-1">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div className={`p-3 rounded-4 bg-${color}-subtle text-${color} shadow-sm`}>
            {icon}
          </div>
        </div>
        <h3 className="fw-bold mb-1 text-dark">{value}</h3>
        <p className="text-muted small mb-0 fw-medium text-uppercase letter-spacing-1">{title}</p>
      </div>
    </div>
  </div>
);

const StatusBadge = ({ status }) => {
  const map = {
    pending: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
    seen: "bg-info-subtle text-info-emphasis border-info-subtle",
    approved: "bg-success-subtle text-success border-success-subtle",
    rejected: "bg-danger-subtle text-danger border-danger-subtle",
    need_correction: "bg-warning text-dark border-warning",
    draft: "bg-warning-subtle text-warning-emphasis border-warning-subtle"
  };
  return (
    <span className={`badge border px-3 py-2 rounded-pill fw-medium ${map[status] || "bg-secondary-subtle text-secondary"}`}>
      {status?.replace("_", " ").toUpperCase()}
    </span>
  );
};

export default AdminDashboard;
