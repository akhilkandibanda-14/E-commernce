import { useEffect, useRef } from "react";
import { useUser, useAuth as useClerkAuth, useClerk } from "@clerk/clerk-react";
import { isEmailAdmin } from "../utils/env";

/**
 * ClerkBridge Component
 * Safely bridges Clerk user session and actions into the unified AuthContext
 * Only mounted when VITE_CLERK_PUBLISHABLE_KEY is configured
 */
export const ClerkBridge = ({ onClerkStateChange, registerClerkActions }) => {
  const { isLoaded, isSignedIn, user: clerkUser } = useUser();
  const { getToken, signOut } = useClerkAuth();
  const clerk = useClerk();

  // Set while a Google session is open: hands that session to the shop again.
  const resumeSessionRef = useRef(null);

  // Register Clerk UI triggers (Sign In, Sign Up, User Profile, Sign Out)
  useEffect(() => {
    if (typeof registerClerkActions === "function") {
      // Clerk refuses to open its window while a Google session is still open, so the button
      // would do nothing. Use that session, or end it if it no longer works.
      const openWhenSignedOut = async (open) => {
        if (clerk.user) {
          if (await resumeSessionRef.current?.()) return;
          await signOut(() => {});
        }
        open();
      };
      registerClerkActions({
        openSignIn: (opts = {}) => openWhenSignedOut(() => clerk.openSignIn(opts)),
        openSignUp: (opts = {}) => openWhenSignedOut(() => clerk.openSignUp(opts)),
        openUserProfile: (opts = {}) => clerk.openUserProfile(opts),
        signOut: () => signOut(),
        // For people signed in by email: end a Google session left open in this browser,
        // without Clerk's redirect to the home page.
        endHiddenSession: async () => {
          if (clerk.user) await signOut(() => {});
        },
        isClerkActive: true,
      });
    }
  }, [clerk, signOut, registerClerkActions]);

  // Keep the latest callback in a ref so a new function identity never re-triggers the sync.
  const onChangeRef = useRef(onClerkStateChange);
  onChangeRef.current = onClerkStateChange;

  // Synchronize Clerk user identity & JWT session token with AuthContext.
  // Keyed on the user id and profile timestamp (not the user object) so it runs once per
  // real change: sign-in, sign-out, profile edit.
  const clerkUserId = clerkUser?.id;
  const clerkUserUpdatedAt = clerkUser?.updatedAt?.getTime?.() ?? null;

  useEffect(() => {
    if (!isLoaded) return undefined;
    let cancelled = false;
    const onClerkStateChange = (state) => {
      if (!cancelled) onChangeRef.current?.(state);
    };

    let refreshTimer = null;
    const onVisible = () => {
      if (document.visibilityState === "visible") syncSignedIn();
    };

    function syncSignedIn() {
      return getToken()
        .then((token) => {
          const primaryEmail =
            clerkUser.primaryEmailAddress?.emailAddress ||
            clerkUser.emailAddresses?.[0]?.emailAddress ||
            "";

          const isAdmin =
            clerkUser.publicMetadata?.role === "admin" || isEmailAdmin(primaryEmail);

          const normalizedUser = {
            id: clerkUser.id,
            name:
              `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
              clerkUser.username ||
              (primaryEmail ? primaryEmail.split("@")[0] : "Customer"),
            email: primaryEmail,
            avatar: clerkUser.imageUrl || null,
            role: isAdmin ? "admin" : "customer",
            isClerk: true,
          };

          onClerkStateChange({
            user: normalizedUser,
            token: token || null,
            isSignedIn: true,
          });
          return Boolean(token) && !cancelled;
        })
        .catch((err) => {
          console.warn("[ClerkBridge] Could not retrieve session token:", err);
          return false;
        });
    }

    if (isSignedIn && clerkUser) {
      resumeSessionRef.current = syncSignedIn;
      syncSignedIn();
      // Clerk session tokens expire after about a minute. Refresh before that, and when the
      // tab comes back into view, so API calls always carry a valid token.
      refreshTimer = setInterval(syncSignedIn, 45 * 1000);
      document.addEventListener("visibilitychange", onVisible);
    } else {
      onClerkStateChange({
        user: null,
        token: null,
        isSignedIn: false,
      });
    }
    // Ignore a token that resolves after the session already changed (e.g. sign-out mid-request).
    return () => {
      cancelled = true;
      resumeSessionRef.current = null;
      clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // clerkUser is read inside but intentionally keyed by id/updatedAt to avoid re-running on new object identities.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, clerkUserId, clerkUserUpdatedAt, getToken]);

  return null;
};

export default ClerkBridge;
