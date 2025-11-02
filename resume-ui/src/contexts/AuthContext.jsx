'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      const userData = response.data;
      // Add isAdmin flag for easier checking
      setUser({ ...userData, isAdmin: userData.role === 'admin' });
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await axios.post('/api/auth/login', { email, password });
    const userData = response.data.user;
    setUser({ ...userData, isAdmin: userData.role === 'admin' });
  };

  const signup = async (userData) => {
    const response = await axios.post('/api/auth/signup', userData);
    const responseUser = response.data.user;
    setUser({ ...responseUser, isAdmin: responseUser.role === 'admin' });
  };

  const logout = async () => {
    await axios.post('/api/auth/logout');
    setUser(null);
  };

  const isAuthenticated = () => !!user;

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
