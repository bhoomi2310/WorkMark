import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in on mount
    const token = localStorage.getItem('token');
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const userData = await authService.getMe();
      setUser(userData);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password);
      localStorage.setItem('token', response.token);
      setUser(response);
      return response;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await authService.register(userData);
      localStorage.setItem('token', response.token);
      setUser(response);
      return response;
    } catch (error) {
      console.error('Register error:', error);
      throw error;
    }
  };

  const googleLogin = useCallback(async (token, role) => {
    try {
      const response = await authService.googleAuth(token, role);
      localStorage.setItem('token', response.token);
      setUser(response);
      return response;
    } catch (error) {
      console.error('Google login error:', error);
      throw error;
    }
  }, []);

  const linkedinLogin = useCallback(async (code, state, redirectUri) => {
    try {
      const response = await authService.linkedinAuth(code, state, redirectUri);
      localStorage.setItem('token', response.token);
      setUser(response);
      return response;
    } catch (error) {
      console.error('LinkedIn login error:', error);
      throw error;
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const value = {
    user,
    login,
    register,
    googleLogin,
    linkedinLogin,
    logout,
    loading,
    fetchUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

