let status = "idle";
const listeners = new Set();

const setStatus = (next) => {
  status = next;
  listeners.forEach((listener) => listener());
};

/**
 * Vrai si l'URL courante vient d'un lien de réinitialisation reçu par e-mail.
 * À lire avant `createClient`, qui efface ce fragment une fois traité.
 */
export const isRecoveryLinkInUrl = () =>
  new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";

/**
 * Suit le parcours de réinitialisation sur `client`, à appeler juste après sa
 * création : PASSWORD_RECOVERY n'est émis qu'une fois, pendant l'initialisation,
 * souvent avant que React ait monté ses propres écouteurs.
 */
export const trackPasswordRecovery = (client, { linkInUrl }) => {
  if (linkInUrl) {
    setStatus("checking");
  }

  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      setStatus("active");
    } else if (event === "USER_UPDATED" || event === "SIGNED_OUT") {
      setStatus("idle");
    }
  });

  if (linkInUrl) {
    // Un lien expiré ou déjà utilisé n'émet aucun événement : seule l'erreur
    // d'initialisation le signale.
    client.auth.initialize().then(({ error }) => {
      if (error) {
        setStatus("idle");
      }
    });
  }
};

/**
 * État du parcours : `checking` pendant que Supabase vérifie le lien, `active`
 * quand le lien est valide et qu'un mot de passe reste à choisir, `idle` sinon.
 */
export const getPasswordRecoveryStatus = () => status;

/** Abonnement au format de `useSyncExternalStore`. */
export const subscribeToPasswordRecovery = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
