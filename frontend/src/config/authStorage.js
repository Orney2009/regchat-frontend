const PERSISTENCE_KEY = "regchat.auth.persistence";
const PERSIST_IN_BROWSER = "browser";
const PERSIST_IN_TAB = "tab";

/** Clé sous laquelle le client Supabase range la session (et ses variantes suffixées). */
export const AUTH_STORAGE_KEY = "regchat.auth.session";

// Le choix est rangé dans l'onglet : partagé, une connexion durable dans un
// autre onglet ferait basculer celui-ci sur la session de l'autre. Un onglet
// sans choix (nouvel onglet, navigateur rouvert) suit la session durable.
const preferredStorage = () =>
  window.sessionStorage.getItem(PERSISTENCE_KEY) === PERSIST_IN_TAB
    ? window.sessionStorage
    : window.localStorage;

/**
 * Choisit où la prochaine session sera conservée : `true` dans le localStorage
 * (survit à la fermeture du navigateur), `false` dans le sessionStorage (onglet).
 * À appeler avant la connexion.
 */
export const setRememberSession = (remember) => {
  window.sessionStorage.setItem(PERSISTENCE_KEY, remember ? PERSIST_IN_BROWSER : PERSIST_IN_TAB);
};

/** Stockage passé au client Supabase, qui suit le choix de `setRememberSession`. */
export const authStorage = {
  getItem: (key) => preferredStorage().getItem(key),
  setItem: (key, value) => {
    preferredStorage().setItem(key, value);
    // Une copie d'onglet laissée en place ressusciterait l'ancienne session si
    // le choix redevenait « onglet ». Le localStorage, lui, appartient aussi aux
    // autres onglets : un onglet temporaire n'y touche jamais.
    if (preferredStorage() === window.localStorage) {
      window.sessionStorage.removeItem(key);
    }
  },
  removeItem: (key) => {
    preferredStorage().removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

/** Efface la session conservée sur cet appareil, sans passer par le serveur. */
export const clearStoredSession = () => {
  for (const suffix of ["", "-code-verifier", "-user"]) {
    authStorage.removeItem(`${AUTH_STORAGE_KEY}${suffix}`);
  }
};
