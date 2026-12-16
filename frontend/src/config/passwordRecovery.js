// Le fragment du lien disparaît dès que Supabase l'a lu : sans cette trace,
// recharger la page avant d'avoir choisi le mot de passe ferait croire à un
// lien invalide alors que la session de récupération est toujours ouverte.
const STORAGE_KEY = "regchat.auth.passwordRecovery";

let recoveringUserId = window.sessionStorage.getItem(STORAGE_KEY);
let status = recoveringUserId ? "active" : "idle";
const listeners = new Set();
let redirectPending = false;

const setStatus = (next, userId = null) => {
  status = next;
  recoveringUserId = userId;
  if (userId) {
    window.sessionStorage.setItem(STORAGE_KEY, userId);
  } else {
    window.sessionStorage.removeItem(STORAGE_KEY);
  }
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
    redirectPending = true;
    setStatus("checking");
  }

  client.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      setStatus("active", session.user.id);
    } else if (event === "USER_UPDATED" || event === "SIGNED_OUT") {
      setStatus("idle");
    } else if (recoveringUserId && !session) {
      // INITIAL_SESSION arrive aussi sans session quand le rafraîchissement du
      // jeton échoue faute de réseau, alors que la session stockée reste valable :
      // on ne clôt que si Supabase confirme l'absence sans erreur. Différé, car
      // appeler le client depuis ce callback bloque son verrou interne.
      setTimeout(async () => {
        const { data, error } = await client.auth.getSession();
        if (!data.session && !error) {
          setStatus("idle");
        }
      }, 0);
    } else if (recoveringUserId && session.user.id !== recoveringUserId) {
      // Pas de remise à zéro sur tout SIGNED_IN : auth-js l'émet aussi en
      // restaurant la session stockée, au rechargement de la page.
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

/**
 * Vrai une seule fois, pour l'onglet qui a ouvert le lien : Supabase le renvoie
 * vers la Site URL quand la page de nouveau mot de passe manque à ses Redirect URLs.
 */
export const takeRecoveryRedirect = () => {
  const pending = redirectPending;
  redirectPending = false;
  return pending;
};

/** Abonnement au format de `useSyncExternalStore`. */
export const subscribeToPasswordRecovery = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
