import { useState } from "react";
import { Link } from "react-router-dom";
import AuthCard, {
  AuthAlert,
  AuthNotice,
  authInputClassName,
  authLabelClassName,
  authLinkClassName,
  authSubmitClassName,
} from "../components/auth/AuthCard";
import { useAuth } from "../context/AuthContext";
import { isEmailInputError, toPasswordResetErrorMessage } from "../utils/authErrors";

const ForgotPasswordPage = () => {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setIsEmailInvalid(false);
    setSentTo("");

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMessage("Veuillez renseigner votre adresse e-mail.");
      setIsEmailInvalid(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await requestPasswordReset(normalizedEmail);
      setSentTo(normalizedEmail);
    } catch (error) {
      setErrorMessage(toPasswordResetErrorMessage(error));
      setIsEmailInvalid(isEmailInputError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Mot de passe oublié"
      subtitle="Indiquez l'adresse de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe."
    >
      {/* Zone présente avant l'envoi : une zone live insérée déjà remplie
          n'est pas toujours lue par les lecteurs d'écran. */}
      <div className={sentTo ? "mb-lg" : undefined} role="status">
        {sentTo ? (
          // Même message que le compte existe ou non : la page ne doit pas
          // permettre de savoir quelles adresses sont inscrites.
          <AuthNotice announce={false}>
            Si un compte existe pour {sentTo}, un e-mail contenant un lien de
            réinitialisation vient d'être envoyé.
          </AuthNotice>
        ) : null}
      </div>

      <form className="space-y-lg" noValidate onSubmit={handleSubmit}>
        {errorMessage ? <AuthAlert id="email-error">{errorMessage}</AuthAlert> : null}

        <div className="space-y-xs">
          <label className={authLabelClassName} htmlFor="email">
            Adresse Email
          </label>
          <input
            aria-describedby={errorMessage ? "email-error" : undefined}
            aria-invalid={isEmailInvalid}
            autoComplete="email"
            className={authInputClassName}
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nom@exemple.bj"
            type="email"
            value={email}
          />
        </div>

        <button className={authSubmitClassName} disabled={isSubmitting} type="submit">
          {isSubmitting ? "ENVOI EN COURS..." : "ENVOYER LE LIEN"}
        </button>
      </form>

      <div className="mt-xl border-t border-outline-variant pt-lg text-center">
        <Link className={authLinkClassName} to="/login">
          Retour à la connexion
        </Link>
      </div>
    </AuthCard>
  );
};

export default ForgotPasswordPage;
