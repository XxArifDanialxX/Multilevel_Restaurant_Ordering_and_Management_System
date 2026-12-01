# Dayana Tomyam & Western

Restaurant ordering and management system built with Next.js 16, React 19, TypeScript, Tailwind CSS v4, PostgreSQL 17, and Drizzle ORM. Customers order from a QR menu, a cashier confirms payment, and the kitchen completes the order. The owner manages sales and restaurant operations under `/admin`.

![Dayana Tomyam & Western Application Workflow](./image/Dayana-workflow.jpg)

## Start the app in Windows + WSL

The application runs through Docker Compose. You need Docker Desktop with the **WSL 2 backend** and WSL integration enabled for the Debian distribution containing this project. Docker's [WSL setup guide](https://docs.docker.com/desktop/features/wsl/) shows the Windows settings.

1. Start Docker Desktop on Windows. In **Settings → Resources → WSL Integration**, enable **Debian**, then select **Apply & Restart**. If Debian is not listed, check `wsl -l -v` in Windows PowerShell and make sure it uses WSL version 2. Reopen the WSL terminal after changing Docker settings.
2. In the Debian WSL terminal, check Docker:

   ```bash
   docker compose version
   ```

3. Start the project:

   ```bash
   cd ~/MadCode/DayanaTomyam
   npm run dev
   ```

On first startup, the wrapper creates a private `.env.docker` with random database and session secrets. Compose starts PostgreSQL, prepares the schema, applies migrations, inserts the initial menu, and starts the app on port 3000. Docker downloads and builds images on the first run, so it can take several minutes. Later starts reuse the database volume and do not repeat the initial seed.

The Compose database starts empty apart from the seeded **56 menu items and 20 table numbers**. Your older WSL or Windows PostgreSQL database is **not connected, modified, or deleted**. The npm packages named `docker` or `compose` do not install the Docker CLI; Docker Desktop is still required.

| Screen | Address |
|---|---|
| Customer table selection | <http://localhost:3000/> |
| Customer menu | <http://localhost:3000/menu> |
| Cashier login | <http://localhost:3000/cashier/login> |
| Kitchen login | <http://localhost:3000/kitchen/login> |
| Owner login | <http://localhost:3000/admin/login> |

### Create the first owner

The new Compose database has no owner account. After `npm run dev` has started successfully, open a **second WSL terminal** in the project directory and run:

```bash
read -r -p 'Owner email: ' OWNER_EMAIL
read -r -s -p 'Owner password (at least 12 characters): ' OWNER_PASSWORD; echo
export OWNER_EMAIL OWNER_PASSWORD
docker compose --env-file .env.docker run --rm --no-deps -e OWNER_EMAIL -e OWNER_PASSWORD init node --import tsx scripts/create-owner.ts
unset OWNER_EMAIL OWNER_PASSWORD
```

Enter the values *after* each prompt; the prompt text is not where the answer goes. The password is hashed, and the command refuses to create a second owner. Sign in at `/admin/login`, then use **Pengurusan Pekerja** to grant individual Cashier and Kitchen permissions and generate each staff member's separate four-digit PIN. New staff cannot sign in until the owner grants access.

### Other startup and stop commands

| Command | Action |
|---|---|
| `npm run dev` | Start the Compose development app with live source mounts and PostgreSQL; stays attached to the terminal |
| `npm run start` | Build and start the production-mode Compose app and PostgreSQL in the background |
| `docker compose --env-file .env.docker ps` | Show service status |
| `docker compose --env-file .env.docker logs --tail=100 init db web` | Show recent startup and application logs |
| `docker compose --env-file .env.docker down` | Stop and remove containers while retaining data volumes |

Press **Ctrl+C** to stop an attached `npm run dev` session. Do **not** use `docker compose down -v` unless you deliberately want to delete the Compose database and uploaded menu images. Keep `.env.docker` private, and do not change its `POSTGRES_PASSWORD` after the database volume has been created.

## Connect DBeaver

The Compose PostgreSQL service is exposed only on your computer at **localhost:15432**. In DBeaver on Windows, select PostgreSQL and enter:

| Setting | Value |
|---|---|
| Host | `localhost` |
| Port | `15432` |
| Database | `dayana` |
| Username | `dayana` |
| Password | The `POSTGRES_PASSWORD` value in the private `.env.docker` file |

The older WSL PostgreSQL service, if installed, uses a different port and database instance. Connecting to `localhost:5432` will not show orders placed in the Compose app.

## Application workflow

```text
Customer order → pending_payment → Cashier confirms cash or QR payment
→ paid → Kitchen completes the first item → kitchen_processing
→ Kitchen completes the order → completed
```

The server calculates prices from PostgreSQL menu records in integer cents. Sold-out or archived dishes cannot be added to new orders. Customer, Cashier, and Kitchen pages remain separate; the Owner Dashboard monitors them without advancing orders through their operational steps. Cashier and Kitchen refresh by polling.

| Area | Main route | Purpose |
|---|---|---|
| Customer | `/`, `/menu` | Select table/takeaway, browse dishes, and place orders |
| Cashier | `/cashier` | Confirm payment and manage cashier shifts |
| Kitchen | `/kitchen` | Mark items done and complete orders |
| Owner overview | `/admin` | Today's sales and current operations |
| Sales | `/admin/sales` | Historical sales, comparisons, charts, and calendar |
| Expenses | `/admin/expenses` | Record and review spending separately from sales |
| Orders | `/admin/orders` | Search paid and unpaid historical orders |
| Menu performance | `/admin/menu-performance` | Paid-item rankings using menu subcategories such as Tomyam & Sup, Ayam, and Daging |
| Menu management | `/admin/menu` | Add, edit, archive, image, and Available/Sold Out controls |
| Cashier records | `/admin/cashier` | Payment history and cash reconciliation |
| Staff | `/admin/staff` | Accounts, permissions, and one-time PIN generation |
| Activity | `/admin/activity` | Recorded operational and owner actions |

Owner financial reports use confirmed payments and Malaysian business days beginning at **06:00 Asia/Kuala_Lumpur**. The current payment workflow supports cash and QR. There are no profit calculations, and the current system does not record refunds or cancellations. Historical staff attribution is shown only where it was recorded.

Customer pages use Bahasa Melayu and the light paper design. Cashier and Kitchen use a dark staff interface. Owner pages use the dark glass dashboard design.

## Data and files

The default [compose.yaml](compose.yaml) defines three services:

- `db`: PostgreSQL 17, persisted in the `postgres_data` named volume.
- `init`: checks the base tables, applies additive migrations, and seeds the menu once. It must finish successfully before the app starts.
- `web`: the Next.js application. [compose.dev.yaml](compose.dev.yaml) adds live source mounts for development.

Owner-uploaded JPG, PNG, and WebP menu images are stored in the persistent `menu_uploads` volume. The 56 seeded menu items use distinct owner-provided photos copied from `menu_images/` into `public/menu/` with `owner-` filenames. Older free-licensed photos remain in `public/menu/`; see [public/menu/CREDITS.md](public/menu/CREDITS.md). The database stores image paths, not image bytes. Back up the PostgreSQL and upload volumes together if you need to preserve orders and owner-added images.

`.env.docker` is generated automatically, contains the local PostgreSQL password and session secret, and is ignored by Git. Compose sets `DATABASE_URL` internally. `.env.local` belongs only to older host-side maintenance scripts and is not used by the Compose app. The legacy WSL PostgreSQL service is left untouched.

## Development and checks

The repository uses **npm**. The Docker image installs dependencies with `npm ci`; a host-side install is needed only to run checks or older maintenance scripts outside Docker.

```bash
npm ci
npm run lint
npm run build
node --import tsx --test tests/business-day.test.ts
```

`npm run build` is also run while building the production Docker image. The `db:push`, `db:migrate`, `db:seed`, and `owner:create` npm scripts still target `.env.local` for legacy host-side use; normal Compose startup runs its own database setup. Do not run `db:push` against an existing database with orders without reviewing its proposed changes. `npm run images:fetch` is an optional, non-destructive way to download missing free-licensed menu photos into `public/menu/`.

For architecture and project history, see [ARCHITECTURE.md](ARCHITECTURE.md), [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), and [TASKS.md](TASKS.md).

## Troubleshooting

- **`docker: command not found`**: Docker Desktop is not exposed to this WSL distribution. Start Docker Desktop, enable Debian under **Settings → Resources → WSL Integration**, apply the change, and reopen WSL. Check `docker compose version` before starting the app. See [Docker's WSL guide](https://docs.docker.com/desktop/features/wsl/).
- **Port 3000 already in use**: Stop any older Next.js process or other app using the port, then retry `npm run dev`.
- **The app does not start after the database becomes healthy**: Check `docker compose --env-file .env.docker logs --tail=100 init web`. The `web` service waits for `init` to complete successfully. Keep the database volume intact while investigating.
- **Owner login says the email does not exist**: The new Compose database starts without an owner. Run the one-time owner creation command above against the Compose `init` service; an owner in the older WSL database is a different account.
- **DBeaver shows no new orders**: Check that it uses port **15432** and the generated Compose password. Port 5432 may connect to the older WSL or Windows PostgreSQL service.
