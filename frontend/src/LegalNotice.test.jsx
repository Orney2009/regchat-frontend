import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { renderApp } from "./test/renderApp";

describe("Mention légale", () => {
  it.each(["/", "/signup"])("%s précise en pied de page que RegChat n'a pas valeur d'avis juridique", async (path) => {
    installFakeServer();
    await renderApp(path);

    const piedDePage = await screen.findByRole("contentinfo");
    expect(within(piedDePage).getByText(/sans valeur d'avis juridique/)).toBeInTheDocument();
  });
});
