# chef-lan-admin

Admin web app for Bon Bocon (chef Lan's cooking courses): manage courses, lessons and lesson videos.

```bash
pnpm install
cp .env.example .env.local   # optional
pnpm dev                     # http://localhost:5173
```

The app talks only to the admin BFF. In `../chef-lan`, run both before `pnpm dev`:

```bash
docker compose up -d
Smtp__Host= make run                        # courses API on :5059
dotnet run --project src/ChefLan.Admin.Bff  # BFF on :5060
```

Design, decisions and the implementation plans: [`docs/spec.md`](docs/spec.md).
