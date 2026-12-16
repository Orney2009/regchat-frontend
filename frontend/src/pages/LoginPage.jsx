import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import HomeTopNav from "../components/sections/home/HomeTopNav";
import { useAuth } from "../context/AuthContext";
import { toLoginErrorMessage } from "../utils/authErrors";

const loginHighlights = [
  {
    icon: "gavel",
    text: "Réponses sourcées sur les lois, décrets et arrêtés de la construction au Bénin.",
  },
  {
    icon: "history",
    text: "Historique de vos conversations conservé dans votre compte.",
  },
  {
    icon: "verified",
    text: "Chaque réponse cite les articles et textes de référence.",
  },
];

const footerLinks = ["Mentions Légales", "Confidentialité", "Contact"];

const LoginPage = () => {
  const navigate = useNavigate();
  const { signIn, isSupabaseEnabled, isAuthenticated, isLoading } = useAuth();
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const updateField = (field) => (event) => {
    const value =
      field === "remember" ? event.target.checked : event.target.value;

    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!isSupabaseEnabled) {
      setErrorMessage(
        "Configuration Supabase manquante. Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.",
      );
      return;
    }

    if (!form.email || !form.password) {
      setErrorMessage("Veuillez renseigner votre e-mail et votre mot de passe.");
      return;
    }

    setIsSubmitting(true);

    try {
      await signIn({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        remember: form.remember,
      });

      navigate("/chat", { replace: true });
    } catch (error) {
      setErrorMessage(toLoginErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/chat" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface font-body-md selection:bg-primary-fixed selection:text-on-primary-fixed">
      <HomeTopNav />

      <main className="flex-1 bg-surface pattern-overlay">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-xl px-gutter py-xl lg:flex-row lg:items-center">
          <section className="hidden w-full flex-col gap-lg lg:flex lg:w-1/2">
            <div className="space-y-md max-w-[560px]">
              <h1 className="font-h1 text-h1 text-primary">
                Bâtir le Bénin de demain, ensemble.
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Connectez-vous à RegChat pour retrouver vos conversations et
                interroger la réglementation de l'urbanisme et de la construction.
              </p>
            </div>

            <div className="relative h-[400px] w-full overflow-hidden rounded-xl border border-outline-variant shadow-sm">
              <img
                alt="Illustration : urbanisme au Bénin"
                className="h-full w-full object-cover"
                src="https://lh3.googleusercontent.com/aida/ADBb0ugRt_VBerkKas79y8P4R00jAYpyO9OvPe23Xx9Vk0M9I_zrh2UfFfXMwLVNaVDXwkPEqSmjctkudxQ4XnRLCtoiUjhNN4Ev_tvZZVEdpH0hNTUgbW89YD0wJmV252S--tpx_ByVXIwMjUlrhLh93JKbcvCB0AZyjU9P44hCi9r6gMa4sVgShBw_9nIFDHGq_FZXJxZJaRjC59uhnYBIAgmRSbP9MPFEQGS05XDeyBUA_xFpa4TxV9v7FiM"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/45 via-primary/10 to-transparent" />
            </div>

            <div className="grid gap-md">
              {loginHighlights.map((highlight) => (
                <div key={highlight.icon} className="flex items-center gap-md">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-secondary"
                    data-icon={highlight.icon}
                  >
                    {highlight.icon}
                  </span>
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    {highlight.text}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="w-full max-w-[520px] lg:ml-auto lg:w-1/2">
            <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest p-xl shadow-sm">
              <div className="absolute top-0 left-0 h-1 w-full bg-secondary" />
              <div className="beninese-pattern absolute inset-0 pointer-events-none" />

              <div className="relative z-10">
                <div className="mb-xl space-y-xs">
                  <h2 className="font-h2 text-h2 text-primary">Connexion</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Ravis de vous revoir. Veuillez entrer vos identifiants.
                  </p>
                </div>

                <form className="space-y-lg" onSubmit={handleSubmit}>
                  {errorMessage ? (
                    <div
                      className="rounded-lg border border-error/20 bg-error-container px-md py-sm text-sm text-on-error-container"
                      role="alert"
                    >
                      {errorMessage}
                    </div>
                  ) : null}

                  <div className="space-y-xs">
                    <label
                      className="font-label-bold text-label-bold text-on-surface-variant"
                      htmlFor="email"
                    >
                      Adresse Email
                    </label>
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline"
                        data-icon="mail"
                      >
                        mail
                      </span>
                      <input
                        className="w-full rounded-lg border border-outline-variant bg-surface-bright py-md pl-[48px] pr-md font-body-md outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                        autoComplete="email"
                        id="email"
                        name="email"
                        onChange={updateField("email")}
                        placeholder="nom@exemple.bj"
                        type="email"
                        value={form.email}
                      />
                    </div>
                  </div>

                  <div className="space-y-xs">
                    <label
                      className="font-label-bold text-label-bold text-on-surface-variant"
                      htmlFor="password"
                    >
                      Mot de passe
                    </label>

                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline"
                        data-icon="lock"
                      >
                        lock
                      </span>
                      <input
                        className="w-full rounded-lg border border-outline-variant bg-surface-bright py-md pl-[48px] pr-[52px] font-body-md outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
                        autoComplete="current-password"
                        id="password"
                        name="password"
                        onChange={updateField("password")}
                        placeholder="••••••••"
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                      />
                      <button
                        aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        aria-pressed={showPassword}
                        className="material-symbols-outlined absolute right-md top-1/2 -translate-y-1/2 text-outline transition-colors hover:text-primary"
                        data-icon={showPassword ? "visibility_off" : "visibility"}
                        onClick={() => setShowPassword((value) => !value)}
                        type="button"
                      >
                        {showPassword ? "visibility_off" : "visibility"}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-sm">
                    <input
                      checked={form.remember}
                      className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                      id="remember"
                      onChange={updateField("remember")}
                      type="checkbox"
                    />
                    <label
                      className="select-none font-body-md text-body-md text-on-surface-variant"
                      htmlFor="remember"
                    >
                      Se souvenir de moi
                    </label>
                  </div>

                  <button
                    className="flex w-full items-center justify-center gap-sm rounded-lg bg-primary py-md font-label-bold text-label-bold text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSubmitting}
                    type="submit"
                  >
                    {isSubmitting ? "CONNEXION EN COURS..." : "SE CONNECTER"}
                    <span aria-hidden="true" className="material-symbols-outlined text-[20px]" data-icon="arrow_forward">
                      arrow_forward
                    </span>
                  </button>
                </form>

                <div className="mt-xl flex flex-col items-center gap-md border-t border-outline-variant pt-lg">
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Vous n'avez pas de compte ?
                  </p>
                  <Link
                    className="w-full rounded-lg border border-secondary py-md text-center font-label-bold text-label-bold text-secondary transition-all hover:bg-secondary/5"
                    to="/signup"
                  >
                    Créer un compte
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-lg flex items-center justify-center gap-sm rounded-full bg-surface-container-low px-md py-sm">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-[18px] text-secondary"
                data-icon="verified_user"
              >
                verified_user
              </span>
              <p className="font-caption text-caption text-on-surface-variant">
                Connexion chiffrée et sécurisée
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="mt-auto border-t border-outline-variant bg-surface-container-highest">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center justify-between gap-md px-xl py-lg md:flex-row md:items-center">
          <div className="flex flex-col items-center gap-xs md:items-start">
            <span className="font-label-bold text-label-bold text-primary">
              RegChat
            </span>
            <p className="font-caption text-caption text-on-surface-variant opacity-80">
              © 2026 RegChat · Outil d'aide à la décision, sans valeur d'avis juridique
            </p>
          </div>

          <div className="flex gap-lg">
            {footerLinks.map((label) => (
              <a
                key={label}
                className="font-caption text-caption text-on-surface-variant opacity-80 transition-opacity hover:opacity-100 hover:text-secondary"
                href="#"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LoginPage;