import React, { createContext, useState, useEffect, useCallback } from 'react';
import {
  getMeApi,
  loginApi,
  registerApi,
  verifyEmailApi,
  resendVerificationApi,
  logoutApi,
  googleAuthApi,
} from '../services/auth.api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('splitwise_token'));
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const savedToken = localStorage.getItem('splitwise_token');
    if (!savedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await getMeApi();
      setUser(res.data.user);
    } catch (_err) {
      localStorage.removeItem('splitwise_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const res = await loginApi(credentials);
    const { user: loggedInUser, token: jwtToken } = res.data;
    localStorage.setItem('splitwise_token', jwtToken);
    setToken(jwtToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload) => {
    const res = await registerApi(payload);
    return res.data;
  };

  const verifyEmail = async (payload) => {
    const res = await verifyEmailApi(payload);
    const { user: verifiedUser, token: jwtToken } = res.data;
    localStorage.setItem('splitwise_token', jwtToken);
    setToken(jwtToken);
    setUser(verifiedUser);
    return verifiedUser;
  };

  const resendVerification = async (email) => {
    const res = await resendVerificationApi(email);
    return res.data;
  };

  const loginWithGoogle = async (credential) => {
    const res = await googleAuthApi(credential);
    const { user: googleUser, token: jwtToken } = res.data;
    localStorage.setItem('splitwise_token', jwtToken);
    setToken(jwtToken);
    setUser(googleUser);
    return googleUser;
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch (_err) {
      // Ignore network error on logout
    } finally {
      localStorage.removeItem('splitwise_token');
      setToken(null);
      setUser(null);
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        verifyEmail,
        resendVerification,
        loginWithGoogle,
        logout,
        updateUser,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
