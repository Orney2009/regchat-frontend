import { isAuthRetryableFetchError } from "@supabase/supabase-js";

const translator =
  ({ unreachable, byCode, fallback }) =>
  (error) => {
    if (isAuthRetryableFetchError(error)) {
      return unreachable;
    }
    return byCode[error?.code] ?? fallback;
  };

const UNREACHABLE_MESSAGE =
  "Service injoignable. Vérifiez votre connexion internet et réessayez.";

const INVALID_EMAIL_MESSAGE = "Adresse e-mail invalide. Vérifiez sa saisie.";

const EMAIL_INPUT_MESSAGES = {
  validation_failed: INVALID_EMAIL_MESSAGE,
  email_address_invalid: INVALID_EMAIL_MESSAGE,
};

const PASSWORD_INPUT_MESSAGES = {
  same_password: "Le nouveau mot de passe doit être différent de l'ancien.",
  weak_password: "Ce mot de passe est trop faible. Choisissez-en un plus long ou plus varié.",
};

/** Traduit une erreur de `signIn` en message affichable à l'utilisateur. */
export const toLoginErrorMessage = translator({
  unreachable:
    "Service de connexion injoignable. Vérifiez votre connexion internet et réessayez.",
  byCode: {
    invalid_credentials: "E-mail ou mot de passe incorrect.",
    email_not_confirmed:
      "Votre adresse e-mail n'est pas encore confirmée. Vérifiez votre boîte de réception.",
  },
  fallback: "La connexion a échoué. Réessayez plus tard.",
});

/** Traduit une erreur de `requestPasswordReset` en message affichable. */
export const toPasswordResetErrorMessage = translator({
  unreachable: UNREACHABLE_MESSAGE,
  byCode: {
    over_email_send_rate_limit:
      "Trop de demandes en peu de temps. Patientez quelques minutes avant de réessayer.",
    ...EMAIL_INPUT_MESSAGES,
  },
  fallback: "L'envoi du lien a échoué. Réessayez plus tard.",
});

/** Traduit une erreur de `updatePassword` en message affichable. */
export const toPasswordUpdateErrorMessage = translator({
  unreachable: UNREACHABLE_MESSAGE,
  byCode: PASSWORD_INPUT_MESSAGES,
  fallback: "La modification a échoué. Demandez un nouveau lien et réessayez.",
});

/** Vrai si l'erreur vient de l'adresse saisie, et non du service. */
export const isEmailInputError = (error) =>
  Object.hasOwn(EMAIL_INPUT_MESSAGES, error?.code ?? "");

/** Vrai si l'erreur vient du mot de passe saisi, et non du service. */
export const isPasswordInputError = (error) =>
  Object.hasOwn(PASSWORD_INPUT_MESSAGES, error?.code ?? "");
