/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginUser, handleSsoCallback, checkBackendHealth, invalidateApiCache } from '../api/borderoApi';
import apiClient from '../utils/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [incomingTokenOnLoad] = useState(() =>
    new URLSearchParams(window.location.search).has('token')
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serverOnline, setServerOnline] = useState(null); // null = checking, true = online, false = offline

  /**
   * Memeriksa konektivitas dan kesehatan server backend.
   */
  const checkHealth = useCallback(async () => {
    try {
      const health = await checkBackendHealth();
      setServerOnline(health.online);
      return health.online;
    } catch {
      setServerOnline(false);
      return false;
    }
  }, []);

  // Verifikasi token dan status server saat inisialisasi aplikasi
  useEffect(() => {
    let isMounted = true;

    async function verifyAuthAndServer() {
      setLoading(true);
      localStorage.removeItem('indore_auth_token');
      localStorage.removeItem('indore_refresh_token');

      // 1. Verifikasi koneksi server backend terlebih dahulu
      const isOnline = await checkHealth();

      if (!isMounted) return;

      if (!isOnline) {
        setUser(null);
        setLoading(false);
        return;
      }

      // The login page verifies its URL token. Do not race it with a prior session.
      if (incomingTokenOnLoad) {
        setLoading(false);
        return;
      }

      // Ignore legacy browser tokens and verify the server-managed cookie.
      try {
        const response = await apiClient.get('/auth/profile');
        if (isMounted) setUser(response.data?.data || null);
      } catch {
        if (isMounted) setUser(null);
      }

      if (isMounted) {
        setLoading(false);
      }
    }

    verifyAuthAndServer();

    return () => {
      isMounted = false;
    };
  }, [checkHealth, incomingTokenOnLoad]);

  /**
   * Login pengguna ke Backend.
   */
  const login = useCallback(async (username_or_email, password, externalToken) => {
    // 1. Pastikan server dalam status online sebelum mencoba login
    const isOnline = await checkHealth();
    if (!isOnline) {
      throw new Error('Service is currently unavailable. Please try again later.');
    }

    if (externalToken) {
      // A failed link must never silently fall back to an older browser session.
      await apiClient.post('/auth/logout');
      setUser(null);
      try {
        await apiClient.post('/auth/session', { token: externalToken });
      } catch {
        throw new Error('The sign-in link is invalid or has expired. Please sign in with your credentials.');
      }
    } else {
      await loginUser(username_or_email, password);
    }

    invalidateApiCache();
    const response = await apiClient.get('/auth/profile');
    const profile = response.data?.data;
    if (!profile?.id || !profile?.username) {
      throw new Error('Session verification failed. Please sign in again.');
    }
    setUser(profile);
    setServerOnline(true);
    return { user: profile };
  }, [checkHealth]);

  /**
   * Login pengguna via SSO (Google / Microsoft OAuth 2.0).
   * Strict Policy: Pre-registered Users Only.
   */
  const loginSso = useCallback(async (provider, code, state, redirectUri) => {
    const isOnline = await checkHealth();
    if (!isOnline) {
      throw new Error('Service is currently unavailable. Please try again later.');
    }

    // Clean any previous session
    await apiClient.post('/auth/logout').catch(() => {});
    setUser(null);

    const ssoData = await handleSsoCallback(provider, code, state, redirectUri);
    invalidateApiCache();

    try {
      const response = await apiClient.get('/auth/profile');
      const profile = response.data?.data || ssoData?.data || null;
      setUser(profile);
      setServerOnline(true);
      return { user: profile };
    } catch {
      const profile = ssoData?.data || null;
      setUser(profile);
      setServerOnline(true);
      return { user: profile };
    }
  }, [checkHealth]);

  const logout = async () => {
    await apiClient.post('/auth/logout');
    invalidateApiCache();
    setUser(null);
  };

  const value = {
    user,
    isAuthenticated: Boolean(user && serverOnline === true),
    isAdmin: (user?.role_code === 'ADMIN' || String(user?.role).toUpperCase() === 'ADMIN'),
    loading,
    serverOnline,
    checkHealth,
    login,
    loginSso,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
