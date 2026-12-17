import { vi } from "vitest";

const SUPABASE_URL = "http://supabase.test";

const toBase64Url = (value) =>
  btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

export const buildSession = (user) => {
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

const fromBase64Url = (value) =>
  JSON.parse(atob(value.replace(/-/g, "+").replace(/_/g, "/")));

const emailFromBearer = (headers) => {
  const token = new Headers(headers).get("Authorization")?.replace(/^Bearer /, "");
  try {
    return fromBase64Url(token.split(".")[1]).email;
  } catch {
    return null;
  }
};

/**
 * Fragment d'URL qu'ajoute Supabase quand on ouvre le lien de réinitialisation
 * reçu par e-mail (flux implicite) : `/nouveau-mot-de-passe` + ce fragment.
 */
export const recoveryLinkHash = (email) => {
  const session = buildSession({ id: `id-${email}`, email });
  const params = new URLSearchParams({
    access_token: session.access_token,
    expires_at: String(session.expires_at),
    expires_in: "3600",
    refresh_token: session.refresh_token,
    token_type: "bearer",
    type: "recovery",
  });
  return `#${params}`;
};

export const EXPIRED_RECOVERY_LINK_HASH =
  "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/**
 * Remplace le réseau (fetch global) par un faux serveur : Supabase Auth et l'API RegChat.
 * `accounts` : { [email]: { password, confirmed? } }. Un changement de mot de
 * passe modifie l'objet compte, pour qu'on puisse ensuite se connecter avec.
 * `logoutStatus` : code HTTP renvoyé par /logout (204 par défaut).
 * `signInFailure` : si vrai, la connexion échoue sur une erreur serveur inattendue.
 * `rateLimited` : Supabase refuse d'envoyer un nouvel e-mail de réinitialisation.
 * `minPasswordLength` : politique de mot de passe du projet, plus stricte que l'interface.
 * `latencyMs` : délai avant chaque réponse, pour observer les états d'attente.
 * `failingRequests` : requêtes (« PUT /auth/v1/user », « POST /api/v1/chat/ ») qui échouent en erreur 500.
 * `regulations` : textes renvoyés par `GET /regulations/`, au format de l'API,
 * relus à chaque appel : un test peut les modifier entre deux chargements.
 * Côté API RegChat, seuls `POST /chat/` (réponse fixe) et `GET /regulations/` répondent.
 * Les appels non prévus échouent, pour qu'un test ne parle jamais au vrai réseau.
 */
export const installFakeServer = ({
  accounts = {},
  unreachable = false,
  logoutStatus = 204,
  signInFailure = false,
  rateLimited = false,
  minPasswordLength = 6,
  failingRequests = [],
  latencyMs = 0,
  regulations = [],
} = {}) => {
  const requests = [];

  const fetchMock = vi.fn(async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    const body = init.body ? JSON.parse(init.body) : null;
    requests.push({ method: init.method ?? "GET", path: url.pathname, query: url.search, body });

    const method = init.method ?? "GET";
    const api = new URL(import.meta.env.VITE_API_BASE_URL);
    const isRegChatApi = url.origin === api.origin;
    const isChatRoute = method === "POST" && url.pathname === `${api.pathname}/chat/`;
    const isRegulationsRoute = method === "GET" && url.pathname === `${api.pathname}/regulations/`;
    // Vérifié avant `unreachable` : sinon un appel imprévu à l'API passerait
    // pour une simple panne réseau, que l'application sait afficher.
    if ((isRegChatApi && !isChatRoute && !isRegulationsRoute) || (!isRegChatApi && url.origin !== SUPABASE_URL)) {
      throw new Error(`Appel réseau inattendu : ${method} ${url.href}`);
    }
    if (latencyMs) {
      await new Promise((resolve) => setTimeout(resolve, latencyMs));
    }
    if (unreachable) {
      throw new TypeError("Failed to fetch");
    }
    if (failingRequests.includes(`${method} ${url.pathname}`)) {
      return json(500, { code: 500, error_code: "unexpected_failure", msg: "Internal error" });
    }

    if (isChatRoute) {
      return json(200, {
        answer: "Réponse de test.",
        conversation_id: "conversation-test",
        confidence: 0.9,
        sources: [],
        model_used: "test",
        isMarkdown: true,
      });
    }

    if (isRegulationsRoute) {
      return json(200, regulations);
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
      return json(200, buildSession({ id: `id-${body.email}`, email: body.email }));
    }

    if (url.pathname === "/auth/v1/recover") {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) {
        return json(400, {
          code: 400,
          error_code: "validation_failed",
          msg: "Unable to validate email address: invalid format",
        });
      }
      if (rateLimited) {
        return json(429, {
          code: 429,
          error_code: "over_email_send_rate_limit",
          msg: "email rate limit exceeded",
        });
      }
      return json(200, {});
    }

    if (url.pathname === "/auth/v1/user") {
      const email = emailFromBearer(init.headers);
      const account = accounts[email];
      if (!account) {
        return json(401, { code: 401, error_code: "bad_jwt", msg: "invalid JWT" });
      }
      if (init.method === "PUT") {
        if (body.password === account.password) {
          return json(422, {
            code: 422,
            error_code: "same_password",
            msg: "New password should be different from the old password.",
          });
        }
        if (body.password.length < minPasswordLength) {
          return json(422, {
            code: 422,
            error_code: "weak_password",
            msg: `Password should be at least ${minPasswordLength} characters.`,
            weak_password: { reasons: ["length"] },
          });
        }
        account.password = body.password;
      }
      return json(200, buildSession({ id: `id-${email}`, email }).user);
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
