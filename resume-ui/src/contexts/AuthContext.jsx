'use client';
import { createContext, useState, useEffect } from 'react';
import axios from 'axios';
export const AuthContext = createContext();
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { checkAuth(); }, []);
  const checkAuth = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      setUser(response.data);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };
  const login = async (email, password) => {
    const response = await axios.post('/api/auth/login', { email, password });
    setUser(response.data);
    return response.data;
  };
  const signup = async (userData) => {
    const response = await axios.post('/api/auth/signup', userData);
    setUser(response.data);
    return response.data;
  };
  const logout = async () => {
    await axios.post('/api/auth/logout');
    setUser(null);
  };
  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}
