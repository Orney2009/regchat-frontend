import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { clearStoredSession, setRememberSession, storedAccessToken } from "../config/authStorage";
import {
  getPasswordRecoveryStatus,
  subscribeToPasswordRecovery,
} from "../config/passwordRecovery";
import { supabase } from "../config/supabaseClient";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(supabase));
  const passwordRecoveryStatus = useSyncExternalStore(
    subscribeToPasswordRecovery,
    getPasswordRecoveryStatus,
  );

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return undefined;
    }

    let isActive = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isActive) {
          return;
        }

        if (error) {
          console.error("Supabase session error:", error);
        }

        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setIsLoading(false);
      })
      .catch((error) => {
        if (!isActive) {
          return;
        }

        console.error("Supabase session bootstrap error:", error);
        setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // auth-js relaie aussi les changements des autres onglets, quel que soit
      // le stockage choisi : un onglet temporaire et un onglet durable n'ont pas
      // la même session. Seul ce que cet onglet a stocké fait foi.
      if ((nextSession?.access_token ?? null) !== storedAccessToken()) {
        return;
      }
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = {
    session,
    user,
    isLoading,
    isSupabaseEnabled: Boolean(supabase),
    isAuthenticated: Boolean(session?.access_token),
    isGuestMode: !session,
    passwordRecoveryStatus,
    async signUp({ email, password, metadata = {} }) {
      if (!supabase) {
        throw new Error("Supabase is not configured");
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
        },
      });

      if (error) {
        throw error;
      }

      return data;
    },
    async signIn({ email, password, remember }) {
      if (!supabase) {
        throw new Error("Supabase is not configured");
      }

      setRememberSession(remember);

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw error;
      }

      return data;
    },
    /** Envoie l'e-mail dont le lien ouvre la page `/nouveau-mot-de-passe`. */
    async requestPasswordReset(email) {
      if (!supabase) {
        throw new Error("Supabase is not configured");
      }

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/nouveau-mot-de-passe`,
      });

      if (error) {
        throw error;
      }
    },
    /** Remplace le mot de passe de l'utilisateur connecté, ici par le lien de réinitialisation. */
    async updatePassword(password) {
      if (!supabase) {
        throw new Error("Supabase is not configured");
      }

      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        throw error;
      }
    },
    async refreshSession() {
      if (!supabase) {
        return null;
      }

      const { data, error } = await supabase.auth.getSession();

      if (error) {
        throw error;
      }

      return data.session ?? null;
    },
    async signOut() {
      if (!supabase) {
        return;
      }

      const { error } = await supabase.auth.signOut();

      if (error) {
        // Si le serveur n'a pas pu révoquer la session (réseau, 5xx), auth-js la
        // garde, même en scope "local" : on la ferme au moins sur cet appareil.
        console.error("Supabase sign-out error:", error);
        clearStoredSession();
        setSession(null);
        setUser(null);
      }
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
};
