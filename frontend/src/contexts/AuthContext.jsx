import { createContext, useState, useCallback, useMemo } from 'react';

const AuthContext = createContext(null);

const API_BASE_URL = '/api';

export { AuthContext };

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cafe_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem('cafe_user');
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('cafe_token'));
  const [loading] = useState(false);

  // تابع ورود کاربر
  const login = useCallback(async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'خطا در ورود');
      }

      // استخراج اطلاعات کاربر از توکن JWT (با پشتیبانی از UTF-8)
      const base64Payload = data.token.split('.')[1];
      const jsonPayload = decodeURIComponent(
        atob(base64Payload)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const tokenPayload = JSON.parse(jsonPayload);
      const userData = {
        id: tokenPayload.id,
        email: tokenPayload.email,
        role: tokenPayload.role,
        name: tokenPayload.name || '',
      };

      // ذخیره در state و localStorage
      setToken(data.token);
      setUser(userData);
      localStorage.setItem('cafe_token', data.token);
      localStorage.setItem('cafe_user', JSON.stringify(userData));

      return { success: true, user: userData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, []);

  // تابع ثبت‌نام کاربر
  const register = useCallback(async (name, email, password, role = 'customer') => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'خطا در ثبت‌نام');
      }

      return { success: true, message: data.message };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }, []);

  // تابع خروج کاربر
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('cafe_token');
    localStorage.removeItem('cafe_user');
  }, []);

  // بررسی احراز هویت - با useMemo برای پایداری مرجع
  const isAuthenticated = useMemo(() => {
    return !!token && !!user;
  }, [token, user]);

  // بررسی نقش کاربر - با useCallback برای پایداری مرجع
  const hasRole = useCallback((roles) => {
    if (!user) return false;
    if (Array.isArray(roles)) {
      return roles.includes(user.role);
    }
    return user.role === roles;
  }, [user]);

  // دریافت هدر Authorization برای درخواست‌ها - با useCallback برای پایداری مرجع
  const getAuthHeader = useCallback(() => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  const value = useMemo(() => ({
    user,
    token,
    loading,
    login,
    register,
    logout,
    isAuthenticated,
    hasRole,
    getAuthHeader,
  }), [user, token, loading, login, register, logout, isAuthenticated, hasRole, getAuthHeader]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
