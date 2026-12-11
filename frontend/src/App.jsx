import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import AppLayout from './components/common/AppLayout';

import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import Landing from './pages/Landing';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Groups from './pages/Groups';
import GroupDetails from './pages/GroupDetails';
import AddExpense from './pages/AddExpense';
import Expenses from './pages/Expenses';
import Settlements from './pages/Settlements';
import Analytics from './pages/Analytics';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import AcceptInvitation from './pages/AcceptInvitation';
import NotFound from './pages/NotFound';

const ProtectedPage = ({ children }) => (
  <ProtectedRoute>
    <AppLayout>{children}</AppLayout>
  </ProtectedRoute>
);

export default function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  const content = (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Toaster position="top-right" />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              <Route path="/" element={<Landing />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedPage>
                    <Dashboard />
                  </ProtectedPage>
                }
              />
              <Route
                path="/groups"
                element={
                  <ProtectedPage>
                    <Groups />
                  </ProtectedPage>
                }
              />
              <Route
                path="/groups/:groupId"
                element={
                  <ProtectedPage>
                    <GroupDetails />
                  </ProtectedPage>
                }
              />
              <Route
                path="/expenses"
                element={
                  <ProtectedPage>
                    <Expenses />
                  </ProtectedPage>
                }
              />
              <Route
                path="/expenses/new"
                element={
                  <ProtectedPage>
                    <AddExpense />
                  </ProtectedPage>
                }
              />
              <Route
                path="/settlements"
                element={
                  <ProtectedPage>
                    <Settlements />
                  </ProtectedPage>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedPage>
                    <Analytics />
                  </ProtectedPage>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedPage>
                    <Notifications />
                  </ProtectedPage>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedPage>
                    <Profile />
                  </ProtectedPage>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedPage>
                    <Settings />
                  </ProtectedPage>
                }
              />
              <Route
                path="/invitations/:token"
                element={
                  <ProtectedPage>
                    <AcceptInvitation />
                  </ProtectedPage>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );

  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>{content}</GoogleOAuthProvider>
  ) : (
    content
  );
}
