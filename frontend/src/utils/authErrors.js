import { isAuthRetryableFetchError } from "@supabase/supabase-js";

const LOGIN_MESSAGES_BY_CODE = {
  invalid_credentials: "E-mail ou mot de passe incorrect.",
  email_not_confirmed:
    "Votre adresse e-mail n'est pas encore confirmée. Vérifiez votre boîte de réception.",
};

/** Traduit une erreur de `signIn` en message affichable à l'utilisateur. */
export const toLoginErrorMessage = (error) => {
  if (isAuthRetryableFetchError(error)) {
    return "Service de connexion injoignable. Vérifiez votre connexion internet et réessayez.";
  }
  return LOGIN_MESSAGES_BY_CODE[error?.code] ?? "La connexion a échoué. Réessayez plus tard.";
};
