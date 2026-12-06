# Country Catalog

Country Manager Extra credit

## Run locally

Create an empty PostgreSQL database named `country`. Copy `.env.example` to
`.env`, update the connection URL, and choose a catalog username and password.
Generate a session secret with `openssl rand -hex 32`. The password must be at
least 12 characters and at most 72 UTF-8 bytes.

```sh
npm ci
node --env-file=.env index.js
```

Open http://localhost:3000. Startup creates the schema and adds the configured
account if that username is missing. Sign-in expects a bcrypt password hash.
Changing the bootstrap password does not overwrite an existing account.
Startup also upgrades the original classroom country table while preserving
its rows. Back up an existing database before connecting it. To use a database
with a legacy plaintext account, bootstrap a new username for sign-in.

## Deploy

Push the project to a Git repository connected to Render and create a Blueprint
from that repository. The [Blueprint](https://render.com/docs/blueprint-spec)
connects the Express service to a private PostgreSQL instance and generates a
session secret. Supply the catalog username and password when prompted.
The configured [free PostgreSQL plan](https://render.com/docs/free#free-postgres)
expires after 30 days. Select a paid database plan if the catalog must outlast
that window.

Open the public URL after the service becomes healthy. Sign in and add a country,
edit it, open its map, and confirm deletion. Then sign out and verify that opening
`/countries` returns to the landing page.
