import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { installFakeSupabase } from "../test/fakeSupabase";

const ALICE = { email: "alice@exemple.bj", password: "motdepasse-alice" };

// Module rechargé à chaque test : le client Supabase est un singleton qui garde
// la session en mémoire d'un test à l'autre.
const renderApp = async (path = "/login") => {
  vi.resetModules();
  const { default: App } = await import("../App.jsx");
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return user;
};

const logIn = async (user, { email, password }) => {
  await user.type(screen.getByLabelText("Adresse Email"), email);
  await user.type(screen.getByLabelText("Mot de passe"), password);
  await user.click(screen.getByRole("button", { name: /se connecter/i }));
};

describe("Connexion", () => {
  it("mène au chat avec des identifiants valides", async () => {
    const { requests } = installFakeSupabase({ accounts: { [ALICE.email]: ALICE } });
    const user = await renderApp();

    await logIn(user, { email: "  Alice@Exemple.bj ", password: ALICE.password });

    expect(await screen.findByPlaceholderText(/urban regulations/i)).toBeInTheDocument();
    expect(requests.find((r) => r.path === "/auth/v1/token").body.email).toBe(ALICE.email);
  });
});

describe("Erreurs de connexion", () => {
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
