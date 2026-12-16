import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeSupabase } from "./test/fakeSupabase";
import { chatInput, logIn, renderApp } from "./test/renderApp";

const ALICE = { email: "alice@exemple.bj", password: "motdepasse-alice" };

const logInAsAlice = async () => {
  const network = installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
  const user = await renderApp("/login");
  await logIn(user, ALICE);
  await chatInput();
  return network;
};

describe("Session ouverte", () => {
  it("renvoie vers le chat l'utilisateur déjà connecté qui revient sur /login", async () => {
    await logInAsAlice();

    await renderApp("/login");

    expect(await chatInput()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Connexion" })).not.toBeInTheDocument();
  });

  it("affiche l'utilisateur connecté et un bouton de déconnexion dans le chat", async () => {
    await logInAsAlice();

    const sidebar = screen.getByRole("complementary");
    expect(within(sidebar).getByText(ALICE.email)).toBeInTheDocument();
    expect(within(sidebar).getByRole("button", { name: "Se déconnecter" })).toBeInTheDocument();
  });

  it("propose la déconnexion plutôt que la connexion sur l'accueil", async () => {
    await logInAsAlice();

    await renderApp("/");

    const header = screen.getByRole("banner");
    expect(await within(header).findByRole("button", { name: "Se déconnecter" })).toBeInTheDocument();
    expect(within(header).queryByRole("link", { name: "Se connecter" })).not.toBeInTheDocument();
    expect(within(header).queryByRole("link", { name: "S'inscrire" })).not.toBeInTheDocument();
  });
});

describe("Déconnexion", () => {
  it("ferme la session, ramène à l'accueil et ne la retrouve pas au rechargement", async () => {
    const { requests } = await logInAsAlice();
    const user = await renderApp("/chat");

    await user.click(
      await within(screen.getByRole("complementary")).findByRole("button", {
        name: "Se déconnecter",
      }),
    );

    expect(await screen.findByRole("link", { name: "Se connecter" })).toBeInTheDocument();
    expect(requests.some((r) => r.path === "/auth/v1/logout")).toBe(true);

    await renderApp("/login");
    expect(await screen.findByRole("heading", { name: "Connexion" })).toBeInTheDocument();
  });
});

describe("Visiteur", () => {
  it("trouve un lien de connexion dans la barre latérale du chat", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    await user.click(
      within(screen.getByRole("complementary")).getByRole("link", { name: "Se connecter" }),
    );

    expect(await screen.findByRole("heading", { name: "Connexion" })).toBeInTheDocument();
  });
});
