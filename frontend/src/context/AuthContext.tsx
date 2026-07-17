import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

interface User {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (usernameOrEmail: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('mediassist_token');
      if (token) {
        try {
          const response = await api.get('/auth/me');
          setUser(response.data);
          localStorage.setItem('mediassist_user', JSON.stringify(response.data));
        } catch (error) {
          console.error('Failed to authenticate token', error);
          localStorage.removeItem('mediassist_token');
          localStorage.removeItem('mediassist_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (usernameOrEmail: string, password: string) => {
    const response = await api.post('/auth/login', {
      username_or_email: usernameOrEmail,
      password,
    });
    const { access_token, user: userData } = response.data;
    localStorage.setItem('mediassist_token', access_token);
    localStorage.setItem('mediassist_user', JSON.stringify(userData));
    setUser(userData);
  };

  const register = async (username: string, email: string, password: string) => {
    // Register
    await api.post('/auth/register', {
      username,
      email,
      password,
    });
    // Auto-login after registration
    await login(username, password);
  };

  const logout = () => {
    localStorage.removeItem('mediassist_token');
    localStorage.removeItem('mediassist_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
