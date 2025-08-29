import { createContext, useContext, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from './api';
import { useToast } from '@/hooks/use-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    enabled: !!token,
    retry: false,
    onError: () => {
      logout();
    }
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const response = await apiRequest('POST', '/api/auth/login', credentials);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        setToken(data.data.token);
        localStorage.setItem('token', data.data.token);
        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
        toast({
          title: "Login successful",
          description: "Welcome back!",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
    }
  });

  const logout = () => {
    setToken(null);
    localStorage.removeItem('token');
    queryClient.clear();
    window.location.href = '/login';
  };

  const isAuthenticated = !!token && !!user?.data;
  const currentUser = user?.data;

  const hasRole = (requiredRole) => {
    if (!currentUser) return false;
    if (requiredRole === 'admin') return currentUser.role === 'admin';
    if (requiredRole === 'editor') return ['admin', 'editor'].includes(currentUser.role);
    return true;
  };

  // Set up axios interceptor for authentication
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      const [resource, config = {}] = args;
      
      if (token && resource.toString().startsWith('/api')) {
        config.headers = {
          ...config.headers,
          'Authorization': `Bearer ${token}`,
        };
      }
      
      const response = await originalFetch(resource, config);
      
      if (response.status === 401 && token) {
        logout();
      }
      
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [token]);

  const value = {
    user: currentUser,
    isAuthenticated,
    isLoading,
    login: loginMutation.mutate,
    logout,
    hasRole,
    isLoginLoading: loginMutation.isPending,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
