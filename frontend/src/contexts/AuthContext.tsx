import React, { createContext, useEffect, useState, useContext, ReactNode } from 'react';
import { authAPI, api } from '../services/api';

type UserAny = { [k: string]: any };

interface AuthContextValue {
  user: UserAny | null;
  loading: boolean;
  login: (usernameOrPayload: any, password?: string) => Promise<any>;
  logout: () => Promise<void>;
  register: (payload: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

interface AuthProviderProps { children: ReactNode }

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserAny | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchCurrentUser = async () => {
    try {
      const profile = await authAPI.getProfile();
      const userData = (profile && (profile.user || profile)) || null;
      // Ensure user has required properties
      if (userData && !userData.user_type) {
        console.warn('[AuthContext] User data missing user_type, setting to null');
        setUser(null);
      } else {
        setUser(userData);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    fetchCurrentUser();
  }, []);

  const login = async (a: any, b?: any) => {
    // support login(username, password) and login(payload)
    const res = await authAPI.login(a, b);
    console.log('[AuthContext] Login response (raw):', JSON.stringify(res, null, 2));
    
    // Backend returns { access, refresh, user } - unwrap extracts res.data
    // So res is already the data object: { access, refresh, user }
    const userPayload = res?.user || null;
    const accessToken = res?.access || res?.token;
    
    console.log('[AuthContext] Extracted userPayload:', userPayload);
    console.log('[AuthContext] User type from payload:', userPayload?.user_type);
    
    if (!accessToken) {
      throw new Error('No access token in response');
    }

    // Store the access token (backend returns 'access' key)
    localStorage.setItem('token', accessToken);
    api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    
    // Also store refresh token if provided
    if (res?.refresh) {
      localStorage.setItem('refresh_token', res.refresh);
    }

    // Validate user payload has user_type before setting
    let finalUser = userPayload;
    if (userPayload && userPayload.user_type) {
      console.log('[AuthContext] Setting user with type:', userPayload.user_type);
      setUser(userPayload);
    } else {
      console.warn('[AuthContext] User payload missing user_type, fetching profile...');
      console.warn('[AuthContext] UserPayload keys:', userPayload ? Object.keys(userPayload) : 'null');
      // If user_type is missing, fetch profile to get complete user data
      try {
        const profile = await authAPI.getProfile();
        console.log('[AuthContext] Profile response:', profile);
        // Profile endpoint returns user object directly or wrapped in 'user' key
        const profileUser = profile?.user || profile || null;
        console.log('[AuthContext] Profile user:', profileUser);
        console.log('[AuthContext] Profile user_type:', profileUser?.user_type);
        if (profileUser && profileUser.user_type) {
          console.log('[AuthContext] Profile fetched, user_type:', profileUser.user_type);
          finalUser = profileUser;
          setUser(profileUser);
        } else {
          console.error('[AuthContext] Profile also missing user_type. Profile keys:', profileUser ? Object.keys(profileUser) : 'null');
          // Try to get user_type directly from the user instance if available
          if (profileUser && profileUser.id) {
            // If we have user data but no user_type, try to infer or use a default
            // But don't set to null - keep the user data
            console.warn('[AuthContext] Keeping user data without user_type - will use fallback routing');
            setUser(profileUser);
            finalUser = profileUser;
          } else {
            // Last resort: keep original payload
            setUser(userPayload);
            finalUser = userPayload;
          }
        }
      } catch (err) {
        console.error('[AuthContext] Failed to fetch profile:', err);
        // Keep the original payload even if profile fetch fails
        setUser(userPayload);
        finalUser = userPayload;
      }
    }
    
    return { ...res, user: finalUser };
  };

  const register = async (payload: any) => {
    await authAPI.register(payload);
  };

  const logout = async () => {
    try { await authAPI.logout(); } catch { /* ignore */ }
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    delete api.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};
