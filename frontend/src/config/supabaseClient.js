import { createClient } from "@supabase/supabase-js";
import { AUTH_STORAGE_KEY, authStorage } from "./authStorage";
import { SUPABASE_CONFIG, hasSupabaseConfig } from "./env";

export const supabase = hasSupabaseConfig
  ? createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: { storage: authStorage, storageKey: AUTH_STORAGE_KEY },
    })
  : null;

let passwordRecoveryPending = false;
const recoveryListeners = new Set();

// Abonnement pris dès la création du client : PASSWORD_RECOVERY n'est émis
// qu'une fois, pendant l'initialisation, souvent avant que React ait monté
// l'AuthProvider et ses propres écouteurs.
supabase?.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    passwordRecoveryPending = true;
  } else if (event === "USER_UPDATED" || event === "SIGNED_OUT") {
    passwordRecoveryPending = false;
  }
  recoveryListeners.forEach((listener) => listener());
});

/** Vrai entre l'ouverture d'un lien de réinitialisation et le changement de mot de passe. */
export const isPasswordRecoveryPending = () => passwordRecoveryPending;

/** Abonnement au format de `useSyncExternalStore`. */
export const subscribeToPasswordRecovery = (listener) => {
  recoveryListeners.add(listener);
  return () => recoveryListeners.delete(listener);
};
