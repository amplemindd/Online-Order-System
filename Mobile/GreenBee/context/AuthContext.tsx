
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = 'https://online-order-system-1.onrender.com/api';
const TOKEN_KEY = 'greenbee_auth_token';
const USER_KEY = 'greenbee_auth_user';

export type AuthUser = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  role?: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  authToken: string | null;
  isCheckingAuth: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    phone: string,
    password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function readResponse(response: Response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const error = new Error(
      data.message || `Request failed (${response.status})`
    ) as Error & { status?: number };

    error.status = response.status;
    throw error;
  }

  return data;
}

export const AuthProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const logout = useCallback(async () => {
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(USER_KEY),
    ]);

    setUser(null);
    setAuthToken(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    const data = await readResponse(response);

    if (!data.token || !data.user) {
      throw new Error('Login response did not contain a valid token and user.');
    }

    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, data.token),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user)),
    ]);

    setAuthToken(data.token);
    setUser(data.user as AuthUser);
  }, []);

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      phone: string,
      password: string
    ) => {
      const nameParts = fullName.trim().split(/\s+/);
      const first_name = nameParts.shift() || '';
      const last_name = nameParts.join(' ');

      if (!first_name || !last_name) {
        throw new Error('Please enter both first name and last name.');
      }

      const response = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          first_name,
          last_name,
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
        }),
      });

      await readResponse(response);

      // Registration does not return a JWT, so log in after registration.
      await login(email, password);
    },
    [login]
  );

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        const cachedUser = await AsyncStorage.getItem(USER_KEY);

        if (!token) return;

        if (mounted && cachedUser) {
  setUser(JSON.parse(cachedUser) as AuthUser);
}

        const response = await fetch(`${API_BASE}/user/profile`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await readResponse(response);

        if (mounted) {
  setUser(data.user as AuthUser);
  setAuthToken(token);

  await AsyncStorage.setItem(
    USER_KEY,
    JSON.stringify(data.user)
  );
}
      } catch (error) {
        // Clear the session only when the server explicitly rejects it.
        // Keep the saved session if the API is temporarily unreachable.
        const status = (error as { status?: number })?.status;

        if (status === 401 || status === 403 || status === 404) {
          await Promise.all([
            AsyncStorage.removeItem(TOKEN_KEY),
            AsyncStorage.removeItem(USER_KEY),
          ]);

          if (mounted) {
            setUser(null);
            setAuthToken(null);
          }
        }
      } finally {
        if (mounted) {
          setIsCheckingAuth(false);
        }
      }
    };

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      authToken,
      isCheckingAuth,
      login,
      register,
      logout,
    }),
    [user, authToken, isCheckingAuth, login, register, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};
