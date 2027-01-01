# highway-loan-system
Loan management system for Highway Speed Loan (Pvt) Ltd — admin dashboard, field officer interface and backend API.

## Local development

The admin sign-in uses a local Node.js authentication API with a SQLite user database.
The dashboard data is still demo data stored in the browser; this authentication setup
is for local development and is not production deployment configuration. Sessions are
kept in memory and end when the backend restarts.

### Configure the first admin

In PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit `backend/.env` and set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12 to 72 UTF-8 bytes),
and `SESSION_SECRET` to the random value printed by the command. Do not commit `.env`.
The first admin is created once in the SQLite database; changing these variables later
does not change the existing account.

### Start the app

Use two PowerShell terminals:

```powershell
cd backend
npm install
npm run dev
```

```powershell
cd frontend
npm install
npm run dev
```

Open the frontend URL shown by Vite and sign in using the email and password configured
in `backend/.env`. Use `Ctrl+C` in each terminal to stop its server.
