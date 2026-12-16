import { useEffect, useState } from "react";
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
import { toPasswordUpdateErrorMessage } from "../utils/authErrors";

const MIN_PASSWORD_LENGTH = 8;

/**
 * Attend que Supabase ait lu le lien de réinitialisation présent dans l'URL.
 * Le client émet PASSWORD_RECOVERY dans un setTimeout(0) planifié juste avant
 * la fin de son initialisation (auth-js 2.105), donc après que `isLoading`
 * est passé à false : sans ce délai, la page afficherait brièvement
 * « lien invalide » à quelqu'un dont le lien est valide.
 */
const useRecoveryLinkChecked = (isLoading) => {
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    if (isLoading) {
      return undefined;
    }
    const timer = setTimeout(() => setIsChecked(true), 0);
    return () => clearTimeout(timer);
  }, [isLoading]);

  return isChecked;
};

const NewPasswordPage = () => {
  const { isLoading, isPasswordRecovery, updatePassword } = useAuth();
  const isLinkChecked = useRecoveryLinkChecked(isLoading);
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const updateField = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (form.password.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(
        `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
      );
      return;
    }
    if (form.password !== form.confirmPassword) {
      setErrorMessage("La confirmation du mot de passe ne correspond pas.");
      return;
    }

    setIsSubmitting(true);
    try {
      await updatePassword(form.password);
      setIsDone(true);
    } catch (error) {
      setErrorMessage(toPasswordUpdateErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isDone) {
    return (
      <AuthCard title="Nouveau mot de passe">
        <AuthNotice>
          Votre mot de passe a été modifié. Vous êtes connecté avec ce nouveau mot de passe.
        </AuthNotice>
        <Link className={`${authSubmitClassName} mt-lg`} to="/chat">
          ACCÉDER AU CHAT
        </Link>
      </AuthCard>
    );
  }

  // Supabase émet USER_UPDATED, qui clôt la récupération, avant que
  // updatePassword ne rende la main : le formulaire reste affiché jusque-là.
  if (!isPasswordRecovery && !isSubmitting) {
    return (
      <AuthCard title="Nouveau mot de passe">
        {isLinkChecked ? (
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
        ) : (
          <p className="font-body-md text-body-md text-on-surface-variant">
            Vérification du lien…
          </p>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Nouveau mot de passe"
      subtitle={`Choisissez un mot de passe d'au moins ${MIN_PASSWORD_LENGTH} caractères.`}
    >
      <form className="space-y-lg" noValidate onSubmit={handleSubmit}>
        {errorMessage ? <AuthAlert>{errorMessage}</AuthAlert> : null}

        <div className="space-y-xs">
          <label className={authLabelClassName} htmlFor="password">
            Nouveau mot de passe
          </label>
          <input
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
    </AuthCard>
  );
};

export default NewPasswordPage;
