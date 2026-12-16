import { vi } from "vitest";

const SUPABASE_URL = "http://supabase.test";

const toBase64Url = (value) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

const buildSession = (user) => {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const accessToken = [
    toBase64Url({ alg: "HS256", typ: "JWT" }),
    toBase64Url({ sub: user.id, email: user.email, exp: expiresAt, role: "authenticated" }),
    "signature",
  ].join(".");

  return {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    refresh_token: `refresh-${user.id}`,
    user: {
      id: user.id,
      aud: "authenticated",
      role: "authenticated",
      email: user.email,
      app_metadata: {},
      user_metadata: {},
      created_at: "2026-01-01T00:00:00Z",
    },
  };
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/**
 * Remplace le réseau (fetch global) par un faux serveur Supabase Auth.
 * `accounts` : { [email]: { password, id?, confirmed? } }.
 * `logoutStatus` : code HTTP renvoyé par /logout (204 par défaut).
 * `signInFailure` : si vrai, la connexion échoue sur une erreur serveur inattendue.
 * Les appels non prévus échouent, pour qu'un test ne parle jamais au vrai réseau.
 */
export const installFakeSupabase = ({
  accounts = {},
  unreachable = false,
  logoutStatus = 204,
  signInFailure = false,
} = {}) => {
  const requests = [];

  const fetchMock = vi.fn(async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    const body = init.body ? JSON.parse(init.body) : null;
    requests.push({ method: init.method ?? "GET", path: url.pathname, query: url.search, body });

    if (url.origin !== SUPABASE_URL) {
      throw new Error(`Appel réseau inattendu : ${url.href}`);
    }
    if (unreachable) {
      throw new TypeError("Failed to fetch");
    }

    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "password") {
      if (signInFailure) {
        return json(500, { code: 500, error_code: "unexpected_failure", msg: "Unexpected failure" });
      }
      const account = accounts[body.email];
      if (!account || account.password !== body.password) {
        return json(400, {
          code: 400,
          error_code: "invalid_credentials",
          msg: "Invalid login credentials",
        });
      }
      if (account.confirmed === false) {
        return json(400, {
          code: 400,
          error_code: "email_not_confirmed",
          msg: "Email not confirmed",
        });
      }
      return json(200, buildSession({ id: account.id ?? `id-${body.email}`, email: body.email }));
    }

    if (url.pathname === "/auth/v1/logout") {
      return logoutStatus === 204
        ? new Response(null, { status: 204 })
        : json(logoutStatus, { code: logoutStatus, msg: "Internal server error" });
    }

    throw new Error(`Route Supabase non simulée : ${url.pathname}`);
  });

  vi.stubGlobal("fetch", fetchMock);
  return { requests };
};
