import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installFakeServer } from "./test/fakeServer";
import { renderApp } from "./test/renderApp";

describe("Mention légale", () => {
  it.each(["/", "/signup"])("%s précise que RegChat n'a pas valeur d'avis juridique", async (path) => {
    installFakeServer();
    await renderApp(path);

    expect(await screen.findByText(/sans valeur d'avis juridique/)).toBeInTheDocument();
  });
});
