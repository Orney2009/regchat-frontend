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

const UNREACHABLE_MESSAGE =
  "Service injoignable. Vérifiez votre connexion internet et réessayez.";

/** Traduit une erreur de `requestPasswordReset` en message affichable. */
export const toPasswordResetErrorMessage = (error) => {
  if (isAuthRetryableFetchError(error)) {
    return UNREACHABLE_MESSAGE;
  }
  if (error?.code === "over_email_send_rate_limit") {
    return "Trop de demandes en peu de temps. Patientez quelques minutes avant de réessayer.";
  }
  if (error?.code === "validation_failed" || error?.code === "email_address_invalid") {
    return "Adresse e-mail invalide. Vérifiez sa saisie.";
  }
  return "L'envoi du lien a échoué. Réessayez plus tard.";
};

const PASSWORD_UPDATE_MESSAGES_BY_CODE = {
  same_password: "Le nouveau mot de passe doit être différent de l'ancien.",
  weak_password: "Ce mot de passe est trop faible. Choisissez-en un plus long ou plus varié.",
};

/** Traduit une erreur de `updatePassword` en message affichable. */
export const toPasswordUpdateErrorMessage = (error) => {
  if (isAuthRetryableFetchError(error)) {
    return UNREACHABLE_MESSAGE;
  }
  return (
    PASSWORD_UPDATE_MESSAGES_BY_CODE[error?.code] ??
    "La modification a échoué. Demandez un nouveau lien et réessayez."
  );
};
