# RegChat · Frontend

> **EN** · Web interface of RegChat, an AI assistant for building and urban-planning regulations in Bénin. Ask a question in plain language, get an answer that cites the exact legal articles.
> **FR** · Interface web de RegChat, l'assistant IA de la réglementation de la construction et de l'urbanisme au Bénin. Posez une question en langage naturel, obtenez une réponse qui cite les articles de loi exacts.

![React](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase_Auth-3ECF8E?logo=supabase&logoColor=white)

Backend (FastAPI, RAG, pgvector): [regchat-backend](https://github.com/Orney2009/regchat-backend)

## Preview / Aperçu

![Chat screen: a guest asks which documents are needed for a building permit in Cotonou, and the assistant lists the required written and graphic documents, citing articles of Beninese interministerial order 2024-0174](docs/screenshots/chat.jpg)

*Chat: a real question answered with the cited legal articles. · Chat : une vraie question, avec les articles de loi cités dans la réponse.*

| Home / Accueil | Regulations / Textes réglementaires |
| :---: | :---: |
| ![Landing page hero: headline about urban planning in Bénin simplified by AI, with sign-up and anonymous chat buttons](docs/screenshots/home.jpg) | ![Regulatory directory showing the orders tab with indexed texts such as interministerial orders on building permits](docs/screenshots/regulations.jpg) |
| *Landing page and call to action. · Page d'accueil et appel à l'action.* | *Indexed regulatory texts, orders tab. · Textes réglementaires indexés, onglet Arrêtés.* |

*Screens captured from a local instance. · Captures réalisées sur une instance locale.*

## Pages

| Route | EN | FR |
| :--- | :--- | :--- |
| `/` | Landing page: problem, benefits, how it works | Page d'accueil : problème, bénéfices, fonctionnement |
| `/chat` | Chat with the regulatory assistant, answers rendered in Markdown with sources | Chat avec l'assistant, réponses en Markdown avec sources |
| `/regulations` | Browse the indexed regulatory texts | Consultation des textes réglementaires indexés |
| `/signup` | Account creation (Supabase Auth) | Création de compte (Supabase Auth) |
| `/mot-de-passe-oublie` | Request a password reset link | Demande d'un lien de réinitialisation |
| `/nouveau-mot-de-passe` | Choose a new password from the emailed link | Choix d'un nouveau mot de passe depuis le lien reçu |

Signed-in users get their conversation history; guests can still ask questions anonymously.
Les utilisateurs connectés retrouvent leur historique ; les invités peuvent poser des questions en anonyme.

## Getting started / Démarrage

```bash
cd frontend
npm install
cp .env.example .env   # then fill in the values / puis renseigner les valeurs
npm run dev
```

| Variable | Purpose / Rôle |
| :--- | :--- |
| `VITE_API_BASE_URL` | Backend URL (default `http://localhost:8000/api/v1`) |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase public (anon) key, never the service key |
| `VITE_CHAT_COUNTRY`, `VITE_CHAT_DOMAIN` | Default country and domain (`BEN`, `urbanisme`) |
| `VITE_CHAT_THRESHOLD`, `VITE_CHAT_TOP_K` | Retrieval settings sent to the backend |

Password reset: in the Supabase dashboard (Authentication → URL Configuration), add `<site origin>/nouveau-mot-de-passe` to **Redirect URLs** for each environment.
Réinitialisation du mot de passe : dans Supabase (Authentication → URL Configuration), ajouter `<origine du site>/nouveau-mot-de-passe` aux **Redirect URLs** de chaque environnement.

## Project structure / Structure

```
frontend/src/
├── pages/        # Home, Chat, Regulations, Signup
├── components/
│   ├── layout/   # page shells, navigation bars
│   ├── sections/ # chat area, landing-page sections
│   └── ui/       # Button, Card, ChatInput, ChatMessage, ...
├── context/      # AuthContext (Supabase session)
└── config/       # environment and Supabase client
```

## Author / Auteur

**Orlando DODAHO**, civil engineer and fullstack / AI developer (Cotonou, Bénin).
Ingénieur génie civil et développeur fullstack / IA. [Profil GitHub](https://github.com/Orney2009)
