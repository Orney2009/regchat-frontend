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
