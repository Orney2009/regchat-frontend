import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeSupabase } from "./test/fakeSupabase";
import { findHomeLoginLink, logInAsAlice, renderApp } from "./test/renderApp";

const openMenu = async (user) => {
  await user.click(await screen.findByRole("button", { name: "Ouvrir le menu" }));
  return screen.getByRole("dialog", { name: "Menu" });
};

describe("Menu de navigation mobile", () => {
  it.each(["/chat", "/regulations"])("est proposé, fermé, sur %s", async (path) => {
    installFakeSupabase();
    await renderApp(path);

    const toggle = await screen.findByRole("button", { name: "Ouvrir le menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("est la seule navigation mobile des textes règlementaires, sans icônes inopérantes", async () => {
    installFakeSupabase();
    await renderApp("/regulations");

    await screen.findByRole("button", { name: "Ouvrir le menu" });
    for (const icon of ["home", "history", "gavel", "map", "person"]) {
      expect(screen.queryByRole("button", { name: icon })).not.toBeInTheDocument();
    }
  });

  it("s'ouvre en panneau et mène à la connexion pour un invité", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    expect(screen.getByRole("button", { name: "Ouvrir le menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await user.click(within(menu).getByRole("link", { name: "Se connecter" }));
    expect(await screen.findByRole("heading", { name: "Connexion" })).toBeInTheDocument();
  });

  it("permet à l'utilisateur connecté de se déconnecter", async () => {
    const { requests } = await logInAsAlice();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    await user.click(await within(menu).findByRole("button", { name: "Se déconnecter" }));

    expect(
      await findHomeLoginLink(),
    ).toBeInTheDocument();
    expect(requests.some((r) => r.path === "/auth/v1/logout")).toBe(true);
  });

  it("ramène à l'accueil depuis le logo", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    await user.click(within(menu).getByRole("link", { name: /RegChat/ }));

    expect(
      await findHomeLoginLink(),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("mène aux textes règlementaires", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    await user.click(within(menu).getByRole("button", { name: /Textes règlementaires/ }));

    expect(
      await screen.findByRole("heading", { name: "Répertoire Réglementaire" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("se referme après « Nouvelle consultation »", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    await user.click(within(menu).getByRole("button", { name: /New Consultation/ }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ouvrir le menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("se ferme par Échap et rend le focus au bouton menu", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    await openMenu(user);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ouvrir le menu" })).toHaveFocus();
  });

  it("se ferme par son bouton de fermeture", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    await user.click(within(menu).getByRole("button", { name: "Fermer le menu" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ouvrir le menu" })).toHaveFocus();
  });

  it("garde le focus dans le panneau tant qu'il est ouvert", async () => {
    installFakeSupabase();
    const user = await renderApp("/chat");

    const menu = await openMenu(user);
    const close = within(menu).getByRole("button", { name: "Fermer le menu" });
    const login = within(menu).getByRole("link", { name: "Se connecter" });
    await waitFor(() => expect(close).toHaveFocus());

    await user.tab({ shift: true });
    expect(login).toHaveFocus();

    await user.tab();
    expect(close).toHaveFocus();
  });
});
