import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { installFakeSupabase } from "../test/fakeSupabase";
import { chatInput, logIn, renderApp } from "../test/renderApp";

const ALICE = { email: "alice@exemple.bj", password: "motdepasse-alice" };

describe("Connexion", () => {
  it("mène au chat avec des identifiants valides", async () => {
    const { requests } = installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
    const user = await renderApp();

    await logIn(user, { email: "  Alice@Exemple.bj ", password: ALICE.password });

    expect(await chatInput()).toBeInTheDocument();
    expect(requests.find((r) => r.path === "/auth/v1/token").body.email).toBe(ALICE.email);
  });
});

describe("Adresse /connexion", () => {
  it("mène à la même page de connexion", async () => {
    installFakeSupabase();
    await renderApp("/connexion");

    expect(await screen.findByRole("heading", { name: "Connexion" })).toBeInTheDocument();
  });
});

describe("Erreurs de connexion", () => {
  it("demande les deux champs avant d'appeler le serveur", async () => {
    const { requests } = installFakeSupabase();
    const user = await renderApp();
    await screen.findByLabelText("Adresse Email");

    await user.click(screen.getByRole("button", { name: /se connecter/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Veuillez renseigner votre e-mail et votre mot de passe.",
    );
    expect(requests).toEqual([]);
  });

  it("affiche un message générique sur une erreur serveur inattendue", async () => {
    installFakeSupabase({ signInFailure: true });
    const user = await renderApp();

    await logIn(user, ALICE);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La connexion a échoué. Réessayez plus tard.",
    );
  });

  it("signale en français des identifiants incorrects, sans quitter la page", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
    const user = await renderApp();

    await logIn(user, { email: ALICE.email, password: "mauvais" });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "E-mail ou mot de passe incorrect.",
    );
    expect(screen.getByRole("heading", { name: "Connexion" })).toBeInTheDocument();
  });

  it("explique qu'un e-mail non confirmé doit l'être", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE, confirmed: false } } });
    const user = await renderApp();

    await logIn(user, ALICE);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Votre adresse e-mail n'est pas encore confirmée. Vérifiez votre boîte de réception.",
    );
  });

  it("distingue un service injoignable d'un mauvais mot de passe", async () => {
    installFakeSupabase({ unreachable: true });
    const user = await renderApp();

    await logIn(user, ALICE);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service de connexion injoignable. Vérifiez votre connexion internet et réessayez.",
    );
  });
});

describe("Connexion sans Supabase configuré", () => {
  it("affiche un message générique, sans détail de configuration", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    installFakeSupabase();
    const user = await renderApp();

    await logIn(user, ALICE);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Connexion indisponible pour le moment. Réessayez plus tard.");
    expect(alert).not.toHaveTextContent(/VITE_|supabase/i);
  });
});

describe("Contenu de la page de connexion", () => {
  it("ne se présente pas comme un service de l'État", async () => {
    installFakeSupabase();
    await renderApp();
    await screen.findByRole("heading", { name: "Connexion" });

    expect(screen.queryByText(/gouvernement|portail national/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/urbanassist|urbanplan/i)).not.toBeInTheDocument();
    expect(screen.queryByAltText(/government|gouvernement/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/regchat/i).length).toBeGreaterThan(0);
  });

  it("ne propose pas de lien de réinitialisation qui ne mène nulle part", async () => {
    installFakeSupabase();
    await renderApp();
    await screen.findByRole("heading", { name: "Connexion" });

    expect(screen.queryByRole("link", { name: /mot de passe oublié/i })).not.toBeInTheDocument();
  });

  // La barre du haut est partagée avec l'accueil : ses liens n'entrent pas ici.
  it("ne contient aucun lien vers une page inexistante", async () => {
    installFakeSupabase();
    await renderApp();
    await screen.findByRole("heading", { name: "Connexion" });

    const deadLinks = [screen.getByRole("main"), screen.getByRole("contentinfo")]
      .flatMap((region) => within(region).queryAllByRole("link"))
      .filter((link) => link.getAttribute("href") === "#");
    expect(deadLinks).toEqual([]);
  });
});

describe("Accessibilité du formulaire", () => {
  it("permet d'afficher puis de masquer le mot de passe avec un bouton nommé", async () => {
    installFakeSupabase();
    const user = await renderApp();
    const password = await screen.findByLabelText("Mot de passe");

    await user.click(screen.getByRole("button", { name: "Afficher le mot de passe" }));

    expect(password).toHaveAttribute("type", "text");
    const hide = screen.getByRole("button", { name: "Masquer le mot de passe" });
    expect(hide).toHaveAttribute("aria-pressed", "true");

    await user.click(hide);

    expect(password).toHaveAttribute("type", "password");
  });

  it("ne lit pas le nom des icônes et aide les gestionnaires de mots de passe", async () => {
    installFakeSupabase();
    await renderApp();

    expect(await screen.findByRole("button", { name: "SE CONNECTER" })).toBeInTheDocument();
    expect(screen.getByLabelText("Adresse Email")).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
  });
});
