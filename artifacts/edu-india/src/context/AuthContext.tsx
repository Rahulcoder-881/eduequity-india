import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

export type UserRole = "student" | "educator" | "researcher" | "donor" | "advocate";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  organization?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: "login" | "register";
  openAuthModal: (tab?: "login" | "register") => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (input: RegisterInput) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  loginAsDemo: (type: "researcher" | "educator" | "student") => Promise<void>;
}

const STORAGE_KEY = "eduequity_auth_session";

const DEMO_ACCOUNTS = {
  researcher: {
    email: "researcher@eduequity.org",
    password: "equity2026",
    fallbackUser: {
      id: "demo-researcher",
      name: "Dr. Ananya Roy",
      email: "researcher@eduequity.org",
      role: "researcher" as UserRole,
      organization: "Centre for Policy Research, New Delhi",
    },
  },
  educator: {
    email: "educator@eduequity.org",
    password: "equity2026",
    fallbackUser: {
      id: "demo-educator",
      name: "Prof. Rajesh Kumar",
      email: "educator@eduequity.org",
      role: "educator" as UserRole,
      organization: "Government Model Secondary School, Ranchi",
    },
  },
  student: {
    email: "student@eduequity.org",
    password: "equity2026",
    fallbackUser: {
      id: "demo-student",
      name: "Priya Sharma",
      email: "student@eduequity.org",
      role: "student" as UserRole,
      organization: "Delhi University",
    },
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Ignore JSON parse errors
    }
    return { token: null, user: null };
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");

  // Keep api-client-react bearer token synced
  useEffect(() => {
    setAuthTokenGetter(() => authState.token);
  }, [authState.token]);

  // Persist session to localStorage
  useEffect(() => {
    try {
      if (authState.token && authState.user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(authState));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [authState]);

  // Optional: check session validity on mount
  useEffect(() => {
    if (!authState.token) return;

    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${authState.token}` },
    })
      .then((res) => {
        if (!res.ok) {
          // Token invalid or expired
          setAuthState({ token: null, user: null });
        } else {
          return res.json().then((data) => {
            if (data.user) {
              setAuthState((prev) => ({ ...prev, user: data.user }));
            }
          });
        }
      })
      .catch(() => {
        // In offline/dev situations, keep local user session
      });
  }, [authState.token]);

  const openAuthModal = useCallback((tab: "login" | "register" = "login") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data.error || "Login failed. Please check credentials." };
      }

      setAuthState({
        token: data.token,
        user: data.user,
      });
      setIsAuthModalOpen(false);
      return { success: true };
    } catch {
      return { success: false, error: "Network error. Please try again." };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: data.error || "Registration failed. Please try again." };
      }

      setAuthState({
        token: data.token,
        user: data.user,
      });
      setIsAuthModalOpen(false);
      return { success: true };
    } catch {
      return { success: false, error: "Network error. Please try again." };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (authState.token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${authState.token}` },
        });
      } catch {
        // Ignore logout network error
      }
    }
    setAuthState({ token: null, user: null });
  }, [authState.token]);

  const loginAsDemo = useCallback(async (type: "researcher" | "educator" | "student") => {
    const account = DEMO_ACCOUNTS[type];
    const res = await login(account.email, account.password);
    if (!res.success) {
      // Fallback in-memory demo login
      setAuthState({
        token: `demo-token-${Date.now()}`,
        user: account.fallbackUser,
      });
      setIsAuthModalOpen(false);
    }
  }, [login]);

  return (
    <AuthContext.Provider
      value={{
        user: authState.user,
        token: authState.token,
        isAuthenticated: !!authState.user,
        isLoading,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        loginAsDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
