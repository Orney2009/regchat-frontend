import { act, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  EXPIRED_RECOVERY_LINK_HASH,
  installFakeSupabase,
  recoveryLinkHash,
} from "../test/fakeSupabase";
import { chatInput, logIn, renderApp } from "../test/renderApp";

const ALICE = { email: "alice@exemple.bj", password: "motdepasse-alice" };
const BOB = { email: "bob@exemple.bj", password: "motdepasse-bob" };

const openRecoveryLink = (hash) => {
  window.history.replaceState(null, "", `/nouveau-mot-de-passe${hash}`);
  return renderApp("/nouveau-mot-de-passe");
};

const INVALID_LINK = "Ce lien de réinitialisation est invalide ou a expiré.";

// Un message affiché puis remplacé dans la foulée échappe aux findBy* :
// on garde tous les textes que la page a montrés.
const recordDisplayedTexts = () => {
  const texts = [];
  const observer = new MutationObserver(() => texts.push(document.body.textContent));
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  return {
    everShown: (text) => texts.some((t) => t.includes(text)),
    stop: () => observer.disconnect(),
  };
};

const chooseNewPassword = async (user, password, confirmation = password) => {
  await user.type(await screen.findByLabelText("Nouveau mot de passe"), password);
  await user.type(screen.getByLabelText("Confirmer le mot de passe"), confirmation);
  await user.click(screen.getByRole("button", { name: /enregistrer/i }));
};

describe("Demande de réinitialisation", () => {
  it("est accessible depuis la page de connexion", async () => {
    installFakeSupabase();
    const user = await renderApp("/login");

    await user.click(screen.getByRole("link", { name: "Mot de passe oublié ?" }));

    expect(
      screen.getByRole("heading", { name: "Mot de passe oublié" }),
    ).toBeInTheDocument();
  });

  it("envoie le lien vers la page de nouveau mot de passe et le confirme", async () => {
    const { requests } = installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), "  Alice@Exemple.bj ");
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Si un compte existe pour alice@exemple.bj, un e-mail contenant un lien de réinitialisation vient d'être envoyé.",
      ),
    );
    const recover = requests.find((r) => r.path === "/auth/v1/recover");
    expect(recover.body.email).toBe(ALICE.email);
    expect(new URLSearchParams(recover.query).get("redirect_to")).toBe(
      `${window.location.origin}/nouveau-mot-de-passe`,
    );
  });

  it("répond pareil pour une adresse sans compte, sans révéler qu'elle n'est pas inscrite", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), "inconnu@exemple.bj");
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Si un compte existe pour inconnu@exemple.bj, un e-mail contenant un lien de réinitialisation vient d'être envoyé.",
      ),
    );
  });

  it("signale une adresse mal formée plutôt que de faire réessayer plus tard", async () => {
    installFakeSupabase();
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), "alice@exemple");
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Adresse e-mail invalide. Vérifiez sa saisie.",
    );
  });

  it("demande une adresse avant d'envoyer quoi que ce soit", async () => {
    const { requests } = installFakeSupabase();
    const user = await renderApp("/mot-de-passe-oublie");

    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Veuillez renseigner votre adresse e-mail.",
    );
    expect(requests).toHaveLength(0);
  });

  it("relie l'erreur au champ d'adresse", async () => {
    installFakeSupabase();
    const user = await renderApp("/mot-de-passe-oublie");

    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));
    await screen.findByRole("alert");

    const email = screen.getByLabelText("Adresse Email");
    expect(email).toBeInvalid();
    expect(email).toHaveAccessibleDescription("Veuillez renseigner votre adresse e-mail.");
  });

  it("ne marque pas l'adresse invalide quand c'est le service qui échoue", async () => {
    installFakeSupabase({ unreachable: true });
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), ALICE.email);
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));
    await screen.findByRole("alert");

    expect(screen.getByLabelText("Adresse Email")).toBeValid();
  });

  it("demande de patienter quand trop d'e-mails ont été envoyés", async () => {
    installFakeSupabase({ rateLimited: true });
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), ALICE.email);
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Trop de demandes en peu de temps. Patientez quelques minutes avant de réessayer.",
    );
  });

  it("signale un échec d'envoi imprévu", async () => {
    installFakeSupabase({ failingRequests: ["POST /auth/v1/recover"] });
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), ALICE.email);
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "L'envoi du lien a échoué. Réessayez plus tard.",
    );
  });

  it("signale un service injoignable", async () => {
    installFakeSupabase({ unreachable: true });
    const user = await renderApp("/mot-de-passe-oublie");

    await user.type(screen.getByLabelText("Adresse Email"), ALICE.email);
    await user.click(screen.getByRole("button", { name: /envoyer le lien/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service injoignable. Vérifiez votre connexion internet et réessayez.",
    );
  });
});

describe("Nouveau mot de passe", () => {
  it("remplace le mot de passe, qui sert ensuite à se connecter", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "nouveau-secret-42");

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Votre mot de passe a été modifié."),
    );

    await user.click(screen.getByRole("button", { name: "Se déconnecter" }));
    const nextUser = await renderApp("/login");
    await logIn(nextUser, { email: ALICE.email, password: "nouveau-secret-42" });
    expect(await chatInput()).toBeInTheDocument();
  });

  it("n'affiche jamais « lien invalide » à l'ouverture d'un lien valide", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const display = recordDisplayedTexts();

    await openRecoveryLink(recoveryLinkHash(ALICE.email));
    await screen.findByLabelText("Nouveau mot de passe");

    display.stop();
    expect(display.everShown(INVALID_LINK)).toBe(false);
  });

  it("place le focus sur le titre une fois le mot de passe changé", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "nouveau-secret-42");
    await screen.findByText(/votre mot de passe a été modifié/i);

    expect(screen.getByRole("heading", { name: "Nouveau mot de passe" })).toHaveFocus();
  });

  it("annonce la vérification du lien aux lecteurs d'écran", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } }, latencyMs: 200 });
    await openRecoveryLink(recoveryLinkHash(ALICE.email));

    const announcements = await screen.findByRole("status");
    expect(announcements).toHaveTextContent("Vérification du lien…");
    await screen.findByLabelText("Nouveau mot de passe");

    // Une zone live insérée déjà remplie n'est pas toujours lue : la même zone
    // doit rester en place et seul son texte change.
    expect(announcements).toBeInTheDocument();
    expect(announcements).toHaveTextContent("");
  });

  it("n'affiche jamais « lien invalide » après un changement réussi", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));
    await screen.findByLabelText("Nouveau mot de passe");
    const display = recordDisplayedTexts();

    await chooseNewPassword(user, "nouveau-secret-42");
    await screen.findByText(/votre mot de passe a été modifié/i);

    display.stop();
    expect(display.everShown(INVALID_LINK)).toBe(false);
  });

  it("mène au formulaire même si Supabase renvoie le lien vers l'accueil", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    window.history.replaceState(null, "", `/${recoveryLinkHash(ALICE.email)}`);
    await renderApp("/");

    expect(await screen.findByLabelText("Nouveau mot de passe")).toBeInTheDocument();
  });

  it("garde le formulaire quand on recharge la page avant d'avoir choisi", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    await openRecoveryLink(recoveryLinkHash(ALICE.email));
    await screen.findByLabelText("Nouveau mot de passe");

    await renderApp("/nouveau-mot-de-passe");

    expect(await screen.findByLabelText("Nouveau mot de passe")).toBeInTheDocument();
  });

  it("ne propose plus le formulaire si la session a disparu entre-temps", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    await openRecoveryLink(recoveryLinkHash(ALICE.email));
    await screen.findByLabelText("Nouveau mot de passe");

    window.localStorage.clear();
    await renderApp("/nouveau-mot-de-passe");

    expect(await screen.findByText(INVALID_LINK)).toBeInTheDocument();
    expect(screen.queryByLabelText("Nouveau mot de passe")).not.toBeInTheDocument();
  });

  it("garde le formulaire si le réseau coupe pendant le rafraîchissement de la session", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    await openRecoveryLink(recoveryLinkHash(ALICE.email));
    await screen.findByLabelText("Nouveau mot de passe");

    const key = Object.keys(window.localStorage).find((k) => k.endsWith("-auth-token"));
    const stored = JSON.parse(window.localStorage.getItem(key));
    window.localStorage.setItem(key, JSON.stringify({ ...stored, expires_at: 1 }));
    const { requests } = installFakeSupabase({ unreachable: true });
    // auth-js réessaie le rafraîchissement pendant ~30 s avant d'émettre une
    // session vide : on fait passer ce temps.
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    try {
      await renderApp("/nouveau-mot-de-passe");
      await act(() => vi.advanceTimersByTimeAsync(70_000));
    } finally {
      vi.useRealTimers();
    }

    expect(requests.some((r) => r.query.includes("refresh_token"))).toBe(true);
    expect(await screen.findByLabelText("Nouveau mot de passe")).toBeInTheDocument();
    expect(screen.queryByText(INVALID_LINK)).not.toBeInTheDocument();
  });

  it("ne laisse pas un autre compte, connecté ensuite, changer son mot de passe par ce biais", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE }, [BOB.email]: BOB } });
    await openRecoveryLink(recoveryLinkHash(ALICE.email));
    await screen.findByLabelText("Nouveau mot de passe");

    // Même client que l'application : une connexion depuis un autre onglet
    // arrive par le même événement SIGNED_IN.
    const { supabase } = await import("../config/supabaseClient");
    await act(() => supabase.auth.signInWithPassword(BOB));

    expect(await screen.findByText(INVALID_LINK)).toBeInTheDocument();
    expect(screen.queryByLabelText("Nouveau mot de passe")).not.toBeInTheDocument();
  });

  it("refuse une confirmation différente sans appeler Supabase", async () => {
    const { requests } = installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "nouveau-secret-42", "autre-secret-42");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La confirmation du mot de passe ne correspond pas.",
    );
    expect(requests.some((r) => r.method === "PUT")).toBe(false);
  });

  it("relie la consigne de longueur et l'erreur au champ du mot de passe", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));
    const password = await screen.findByLabelText("Nouveau mot de passe");

    expect(password).toHaveAccessibleDescription(/au moins 8 caractères/);
    expect(password).toBeValid();

    await chooseNewPassword(user, "court");
    await screen.findByRole("alert");

    expect(password).toBeInvalid();
    expect(password).toHaveAccessibleDescription(
      /Le mot de passe doit contenir au moins 8 caractères\./,
    );
  });

  it("ne marque pas le mot de passe invalide quand c'est le service qui échoue", async () => {
    installFakeSupabase({
      accounts: { [ALICE.email]: { ...ALICE } },
      failingRequests: ["PUT /auth/v1/user"],
    });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "nouveau-secret-42");
    await screen.findByRole("alert");

    expect(screen.getByLabelText("Nouveau mot de passe")).toBeValid();
  });

  it("exige au moins 8 caractères, comme à l'inscription", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "court");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Le mot de passe doit contenir au moins 8 caractères.",
    );
  });

  it("refuse de reprendre l'ancien mot de passe", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } } });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, ALICE.password);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Le nouveau mot de passe doit être différent de l'ancien.",
    );
  });

  it("relaie la politique de mot de passe du projet Supabase", async () => {
    installFakeSupabase({ accounts: { [ALICE.email]: { ...ALICE } }, minPasswordLength: 12 });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "secret-dix");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ce mot de passe est trop faible. Choisissez-en un plus long ou plus varié.",
    );
  });

  it("propose un nouveau lien quand l'enregistrement échoue", async () => {
    installFakeSupabase({
      accounts: { [ALICE.email]: { ...ALICE } },
      failingRequests: ["PUT /auth/v1/user"],
    });
    const user = await openRecoveryLink(recoveryLinkHash(ALICE.email));

    await chooseNewPassword(user, "nouveau-secret-42");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La modification a échoué. Demandez un nouveau lien et réessayez.",
    );
  });

  it("explique qu'un lien expiré doit être redemandé", async () => {
    installFakeSupabase();
    await openRecoveryLink(EXPIRED_RECOVERY_LINK_HASH);

    expect(
      await screen.findByText("Ce lien de réinitialisation est invalide ou a expiré."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Nouveau mot de passe")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Demander un nouveau lien" }),
    ).toHaveAttribute("href", "/mot-de-passe-oublie");
  });

  it("ne propose pas le formulaire sans lien de réinitialisation", async () => {
    installFakeSupabase();
    await renderApp("/nouveau-mot-de-passe");

    expect(
      await screen.findByText("Ce lien de réinitialisation est invalide ou a expiré."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Nouveau mot de passe")).not.toBeInTheDocument();
  });
});
