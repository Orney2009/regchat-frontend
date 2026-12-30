import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { renderApp } from "./test/renderApp";

describe("Consentement à l'inscription", () => {
  it("ne fait accepter aucun document qui n'existe pas", async () => {
    installFakeServer();
    await renderApp("/signup");

    const consentement = await screen.findByRole("checkbox", {
      name: "J'accepte que mes données soient utilisées pour gérer mon compte RegChat.",
    });
    expect(consentement).not.toBeChecked();
    expect(screen.queryByText(/conditions g[ée]n[ée]rales/i)).toBeNull();
  });
});
