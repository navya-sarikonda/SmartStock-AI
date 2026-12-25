import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { clearStoredToken, getStoredToken, setStoredToken } from '../utils/tokenStorage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await authService.getMe();
      setUser(res.data.user);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredToken();
      setUser(null);
    };
    window.addEventListener('smartstock:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('smartstock:unauthorized', handleUnauthorized);
  }, []);

  const login = async ({ email, password, rememberMe = false }) => {
    const res = await authService.login({ email, password, rememberMe });
    setStoredToken(res.data.token, rememberMe);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    setStoredToken(res.data.token, true);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const res = await authService.updateProfile(payload);
    setUser(res.data.user);
    return res.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        canManage: user?.role === 'admin' || user?.role === 'manager',
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
