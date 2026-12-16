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
import { MIN_PASSWORD_LENGTH } from "../config/authRules";
import { useAuth } from "../context/AuthContext";
import { isPasswordInputError, toPasswordUpdateErrorMessage } from "../utils/authErrors";

const NewPasswordPage = () => {
  const { isLoading, passwordRecoveryStatus, updatePassword } = useAuth();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const describedBy = (field) => {
    const ids = [];
    if (field === "password") {
      ids.push("password-hint");
    }
    if (error?.field === field) {
      ids.push("password-error");
    }
    return ids.length ? ids.join(" ") : undefined;
  };

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (form.password.length < MIN_PASSWORD_LENGTH) {
      setError({
        field: "password",
        message: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
      });
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError({
        field: "confirmPassword",
        message: "La confirmation du mot de passe ne correspond pas.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await updatePassword(form.password);
      setIsDone(true);
    } catch (caught) {
      setError({
        field: isPasswordInputError(caught) ? "password" : null,
        message: toPasswordUpdateErrorMessage(caught),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Supabase émet USER_UPDATED, qui clôt la récupération, avant que
  // updatePassword ne rende la main : le formulaire reste affiché jusque-là.
  const step = isDone
    ? "done"
    : passwordRecoveryStatus === "active" || isSubmitting
      ? "form"
      : isLoading || passwordRecoveryStatus === "checking"
        ? "checking"
        : "invalid";

  return (
    <AuthCard
      step={step}
      subtitleId="password-hint"
      title="Nouveau mot de passe"
      subtitle={
        step === "form"
          ? `Choisissez un mot de passe d'au moins ${MIN_PASSWORD_LENGTH} caractères.`
          : undefined
      }
    >
      {/* Zone d'annonce présente dans tous les états : une zone live insérée
          déjà remplie n'est pas toujours lue par les lecteurs d'écran. */}
      <div role="status">
        {step === "checking" ? (
          <p className="font-body-md text-body-md text-on-surface-variant">Vérification du lien…</p>
        ) : null}
        {step === "done" ? (
          <AuthNotice announce={false}>
            Votre mot de passe a été modifié. Vous êtes connecté avec ce nouveau mot de passe.
          </AuthNotice>
        ) : null}
      </div>

      {step === "done" ? (
        <Link className={`${authSubmitClassName} mt-lg`} to="/chat">
          ACCÉDER AU CHAT
        </Link>
      ) : null}

      {step === "invalid" ? (
        <div className="space-y-lg">
          <p className="font-body-md text-body-md text-on-surface">
            Ce lien de réinitialisation est invalide ou a expiré.
          </p>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Ouvrez le dernier lien reçu par e-mail, ou demandez-en un nouveau.
          </p>
          <Link className={authLinkClassName} to="/mot-de-passe-oublie">
            Demander un nouveau lien
          </Link>
        </div>
      ) : null}

      {step === "form" ? (
        <form className="space-y-lg" noValidate onSubmit={handleSubmit}>
          {error ? <AuthAlert id="password-error">{error.message}</AuthAlert> : null}

          <div className="space-y-xs">
            <label className={authLabelClassName} htmlFor="password">
              Nouveau mot de passe
            </label>
            <input
              aria-describedby={describedBy("password")}
              aria-invalid={error?.field === "password"}
              autoComplete="new-password"
              className={authInputClassName}
              id="password"
              onChange={updateField("password")}
              type="password"
              value={form.password}
            />
          </div>

          <div className="space-y-xs">
            <label className={authLabelClassName} htmlFor="confirmPassword">
              Confirmer le mot de passe
            </label>
            <input
              aria-describedby={describedBy("confirmPassword")}
              aria-invalid={error?.field === "confirmPassword"}
              autoComplete="new-password"
              className={authInputClassName}
              id="confirmPassword"
              onChange={updateField("confirmPassword")}
              type="password"
              value={form.confirmPassword}
            />
          </div>

          <button className={authSubmitClassName} disabled={isSubmitting} type="submit">
            {isSubmitting ? "ENREGISTREMENT..." : "ENREGISTRER"}
          </button>
        </form>
      ) : null}
    </AuthCard>
  );
};

export default NewPasswordPage;
