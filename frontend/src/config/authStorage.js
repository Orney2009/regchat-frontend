const PERSISTENCE_KEY = "regchat.auth.persistence";

const preferredStorage = () =>
  window.localStorage.getItem(PERSISTENCE_KEY) === "tab"
    ? window.sessionStorage
    : window.localStorage;

const otherStorage = () =>
  preferredStorage() === window.localStorage ? window.sessionStorage : window.localStorage;

/**
 * Choisit où la prochaine session sera conservée : `true` dans le localStorage
 * (survit à la fermeture du navigateur), `false` dans le sessionStorage (onglet).
 * À appeler avant la connexion.
 */
export const setRememberSession = (remember) => {
  window.localStorage.setItem(PERSISTENCE_KEY, remember ? "browser" : "tab");
};

/** Stockage passé au client Supabase, qui suit le choix de `setRememberSession`. */
export const authStorage = {
  getItem: (key) => preferredStorage().getItem(key),
  setItem: (key, value) => {
    preferredStorage().setItem(key, value);
    // Une copie laissée dans l'autre stockage ressusciterait l'ancienne session
    // si le choix changeait à la connexion suivante.
    otherStorage().removeItem(key);
  },
  removeItem: (key) => {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};
