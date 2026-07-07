import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { User, AuthState } from '../types.js';

interface AuthContextType extends AuthState {
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    token: localStorage.getItem('agri_token'),
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // Verify token and fetch profile on startup
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('agri_token');
      const savedUser = localStorage.getItem('agri_user');

      if (!token) {
        setState({
          token: null,
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
        return;
      }

      // Configure default Axios header for JWT
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      try {
        // Fetch fresh user profile from the backend
        const response = await axios.get('/api/user/profile');
        if (response.data.success) {
          const freshUser = response.data.user;
          localStorage.setItem('agri_user', JSON.stringify(freshUser));
          setState({
            token,
            user: freshUser,
            isAuthenticated: true,
            isLoading: false,
          });
        } else {
          throw new Error('Profile fetch returned success=false');
        }
      } catch (err) {
        console.warn('Session restoration failed, clearing token:', err);
        // Token is expired or invalid, clear everything
        localStorage.removeItem('agri_token');
        localStorage.removeItem('agri_user');
        delete axios.defaults.headers.common['Authorization'];
        setState({
          token: null,
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    };

    initializeAuth();
  }, []);

  const login = (token: string, user: User) => {
    localStorage.setItem('agri_token', token);
    localStorage.setItem('agri_user', JSON.stringify(user));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setState({
      token,
      user,
      isAuthenticated: true,
      isLoading: false,
    });
  };

  const logout = () => {
    localStorage.removeItem('agri_token');
    localStorage.removeItem('agri_user');
    delete axios.defaults.headers.common['Authorization'];
    setState({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
    });
  };

  const updateUser = (user: User) => {
    localStorage.setItem('agri_user', JSON.stringify(user));
    setState(prev => ({
      ...prev,
      user
    }));
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateUser }}>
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
