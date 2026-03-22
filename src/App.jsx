import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import Login from "./components/Login";
import SignUp from "./components/SignUp";
import StudentDetails from "./components/StudentDetails";
import Admission from "./components/Admission";
import Education from "./components/Education";
import Activities from "./components/Activities";
import ReviewApplication from "./components/ReviewApplication";
import Submit from "./components/submit";
import StudentDashboard from "./components/StudentDashboard";
import MyApplication from "./components/MyApplication";
import AdminLayout from "./components/admin/AdminLayout";
import AdminApplications from "./components/admin/AdminApplications";
import AdminFacultyApplications from "./components/admin/AdminFacultyApplications";
import AdminFacultyApplicationDetail from "./components/admin/AdminFacultyApplicationDetail";
import AdminDownloadApplication from "./components/admin/AdminDownloadApplication";
import AdminDashboard from "./components/admin/AdminDashboard";
import AdminApplicationDetail from "./components/admin/AdminApplicationDetail";
import AdminInviteStudents from "./components/admin/AdminInviteStudents";
import AdminInviteFaculty from "./components/admin/AdminInviteFaculty";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import FacultyDashboard from "./components/faculty/FacultyDashboard";
import FacultyPortalDashboard from "./components/faculty/FacultyPortalDashboard";
import 'bootstrap/dist/css/bootstrap.min.css';
import "./App.css";
import { FormProvider } from "./context/FormContext";
import { AuthProvider, useAuth } from "./context/AuthContext";

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function RequireStudent({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === "admin") return <Navigate to="/admin" replace />;
  if (user?.role === "faculty") return <Navigate to="/faculty" replace />;
  return children;
}

function RequireFaculty({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== "faculty") return <Navigate to="/" replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FormProvider>
          <Routes>
            {/* Login Route */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/register" element={<SignUp />} /> {/* Redirect for invitation links */}
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />


            {/* Student Dashboard (students only) */}
            <Route
              path="/"
              element={
                <RequireStudent>
                  <Layout />
                </RequireStudent>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="student-details" element={<StudentDetails />} />
              <Route path="admission" element={<Admission />} />
              <Route path="education" element={<Education />} />
              <Route path="activities" element={<Activities />} />
              <Route path="review" element={<ReviewApplication />} />
              <Route path="submit" element={<Submit />} />
              <Route path="my-application" element={<MyApplication />} />
            </Route>

            {/* Admin Dashboard (admins only) */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="applications/:id" element={<AdminApplicationDetail />} />
              <Route path="faculty-applications" element={<AdminFacultyApplications />} />
              <Route path="faculty-applications/:id" element={<AdminFacultyApplicationDetail />} />
              <Route path="invitations" element={<AdminInviteStudents />} />
              <Route path="invite-faculty" element={<AdminInviteFaculty />} />
              <Route path="download" element={<AdminDownloadApplication />} />
            </Route>

            {/* Faculty Dashboard (faculty only) */}
            <Route
              path="/faculty"
              element={
                <RequireFaculty>
                  <FacultyPortalDashboard />
                </RequireFaculty>
              }
            />

            {/* Fallback: redirect any unknown route to login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </FormProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
