import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import ClerkBridge from "./ClerkBridge.jsx";
import { DEMO_LOGIN_ENABLED, isEmailAdmin } from "../utils/env";

const AuthContext = createContext(null);

// Clerk issues RS256 tokens; our own login issues HS256. A saved Clerk user also marks it.
const isClerkSession = (token, savedUserJson) => {
  try {
    if (savedUserJson && JSON.parse(savedUserJson)?.isClerk) return true;
  } catch {
    // ignore unreadable saved user
  }
  try {
    const header = JSON.parse(atob(token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/")));
    return header?.alg === "RS256";
  } catch {
    return false;
  }
};

const isSameUser = (a, b) =>
  Boolean(a && b) &&
  a.id === b.id &&
  a.email === b.email &&
  a.name === b.name &&
  a.avatar === b.avatar &&
  a.role === b.role &&
  a.isClerk === b.isClerk;

const STORAGE_KEY_USER = "shop_auth_user";
const STORAGE_KEY_TOKEN = "shop_auth_token";

const readSavedSession = () => {
  try {
    return {
      user: JSON.parse(localStorage.getItem(STORAGE_KEY_USER) || "null"),
      token: localStorage.getItem(STORAGE_KEY_TOKEN) || null,
    };
  } catch {
    return { user: null, token: null };
  }
};

// Only the tab where someone signs in or out saves the login; other tabs just read it. If every
// tab saved its own copy, an older tab could wipe a sign-in made a moment ago in another one.
const saveSession = (user, token) => {
  const userJson = JSON.stringify(user);
  if (localStorage.getItem(STORAGE_KEY_TOKEN) !== token) localStorage.setItem(STORAGE_KEY_TOKEN, token);
  if (localStorage.getItem(STORAGE_KEY_USER) !== userJson) localStorage.setItem(STORAGE_KEY_USER, userJson);
};

const clearSavedSession = () => {
  localStorage.removeItem(STORAGE_KEY_USER);
  localStorage.removeItem(STORAGE_KEY_TOKEN);
};

export const AuthProvider = ({ children, clerkEnabled = false }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem(STORAGE_KEY_TOKEN) || null;
  });

  const [clerkActions, setClerkActions] = useState(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState("user"); // 'user' | 'admin' | 'register'
  const [loading, setLoading] = useState(false);

  // The saved login is shared by every tab. Follow sign-ins and sign-outs made in another tab,
  // otherwise a shop tab keeps its old customer and later overwrites a newer admin login.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key && event.key !== STORAGE_KEY_USER && event.key !== STORAGE_KEY_TOKEN) return;
      const saved = readSavedSession();
      // The login is two values. With only one of them present, the other tab is still saving.
      if (Boolean(saved.user) !== Boolean(saved.token)) return;
      setUser((prev) => (isSameUser(prev, saved.user) ? prev : saved.user));
      setToken(saved.token);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Session verification on app initialization for local/seed tokens:
  // Validates the stored token against GET /api/auth/me to ensure:
  // 1. Expired/invalid tokens are automatically cleared from localStorage.
  // 2. Client-side user profile and roles match authoritative server data.
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      const savedToken = localStorage.getItem(STORAGE_KEY_TOKEN);
      if (!savedToken) return;
      // Google/Clerk sessions are restored by ClerkBridge. Their saved token is usually
      // expired after a reload (Clerk tokens live ~60s), so checking it here would wrongly
      // sign the person out.
      if (isClerkSession(savedToken, localStorage.getItem(STORAGE_KEY_USER))) return;

      try {
        const res = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        // Ignore the answer if the person signed in or out while this request was in flight.
        const stillSameSession = localStorage.getItem(STORAGE_KEY_TOKEN) === savedToken;

        if (res.ok) {
          const data = await res.json();
          if (isMounted && stillSameSession && data.success && data.user) {
            setUser(data.user);
            saveSession(data.user, savedToken);
          }
        } else if (res.status === 401 || res.status === 403) {
          if (isMounted && stillSameSession) {
            setUser(null);
            setToken(null);
            clearSavedSession();
          }
        }
      } catch (err) {
        console.warn("Could not verify session with server (offline mode)");
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  // Bridge Clerk state changes into unified Auth state.
  // Must be stable and must skip no-op updates: ClerkBridge re-syncs whenever this
  // callback changes, so a new function or a new user object on every render made
  // sign-in and sign-out loop forever and freeze the page.
  const userRef = useRef(user);
  userRef.current = user;

  const handleClerkStateChange = useCallback(({ user: cUser, token: cToken, isSignedIn }) => {
    if (isSignedIn && cUser) {
      const isUserAdmin = cUser.role === "admin" || isEmailAdmin(cUser.email);
      const effectiveUser =
        isUserAdmin && cUser.role !== "admin" ? { ...cUser, role: "admin" } : cUser;

      // If already signed in as admin (e.g. 1-click or credentials), never downgrade to customer
      if (userRef.current?.role === "admin" && !isUserAdmin) {
        return;
      }
      // Same when the admin signed in from another tab a moment ago.
      const savedUser = readSavedSession().user;
      if (savedUser?.role === "admin" && !savedUser.isClerk && !isUserAdmin) {
        return;
      }

      setUser((prev) => (isSameUser(prev, effectiveUser) ? prev : effectiveUser));
      setToken((prev) => (prev === cToken ? prev : cToken));
      if (cToken) saveSession(effectiveUser, cToken);
    } else if (!isSignedIn && userRef.current?.isClerk) {
      setUser(null);
      setToken(null);
      clearSavedSession();
    }
  }, []);

  const openAuthModal = (tab = "user") => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  // Email and Google sign-ins are separate. Without this, a Google session left open in the
  // browser would replace an email customer, or sign someone back in after they signed out.
  const endHiddenClerkSession = () => {
    clerkActions?.endHiddenSession?.().catch((e) => console.warn("Clerk sign-out notice:", e));
  };

  // Login handler for local seed/admin credentials
  const login = async (email, password, roleHint = null) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, roleHint }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to log in.");
      }

      setUser(data.user);
      setToken(data.token);
      saveSession(data.user, data.token);
      setIsAuthModalOpen(false);
      if (data.user.role !== "admin") endHiddenClerkSession();
      return { success: true, user: data.user, token: data.token };
    } catch (err) {
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Register handler (strictly registers as standard customer)
  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to register account.");
      }

      setUser(data.user);
      setToken(data.token);
      saveSession(data.user, data.token);
      setIsAuthModalOpen(false);
      if (data.user.role !== "admin") endHiddenClerkSession();
      return { success: true, user: data.user, token: data.token };
    } catch (err) {
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  // One-click demo login (dev mode)
  const quickLogin = async (role = "user") => {
    if (!DEMO_LOGIN_ENABLED) {
      return { success: false, message: "Demo sign-in is only available in local development." };
    }
    if (role === "admin") {
      return await login("admin@giftingwellness.com", "admin123", "admin");
    } else {
      return await login("user@giftingwellness.com", "user123", "user");
    }
  };

  // Logout handler (gracefully signs out from Clerk or local storage)
  const logout = () => {
    if (user?.isClerk && clerkActions?.signOut) {
      clerkActions.signOut().catch((e) => console.warn("Clerk sign-out notice:", e));
    } else {
      endHiddenClerkSession();
    }
    setUser(null);
    setToken(null);
    clearSavedSession();
  };

  const openClerkSignIn = (opts = {}) => {
    if (clerkActions?.openSignIn) {
      setIsAuthModalOpen(false);
      clerkActions.openSignIn(opts).catch((e) => console.warn("Clerk sign-in notice:", e));
    } else {
      openAuthModal("user");
    }
  };

  const openClerkSignUp = (opts = {}) => {
    if (clerkActions?.openSignUp) {
      setIsAuthModalOpen(false);
      clerkActions.openSignUp(opts).catch((e) => console.warn("Clerk sign-in notice:", e));
    } else {
      openAuthModal("register");
    }
  };

  const openUserProfile = () => {
    if (clerkActions?.openUserProfile) {
      clerkActions.openUserProfile();
    }
  };

  const value = {
    user,
    token,
    isAdmin: Boolean(user && (user.role === "admin" || isEmailAdmin(user.email))),
    isLoggedIn: !!user,
    isClerkUser: Boolean(user?.isClerk),
    isClerkEnabled: Boolean(clerkEnabled),
    loading,
    isAuthModalOpen,
    authModalTab,
    setAuthModalTab,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    quickLogin,
    logout,
    openClerkSignIn,
    openClerkSignUp,
    openUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {clerkEnabled && (
        <ClerkBridge
          onClerkStateChange={handleClerkStateChange}
          registerClerkActions={setClerkActions}
        />
      )}
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;
