# Talentmanch

Android-first student and teacher learning platform built with Expo React Native, Expo Router, Express and MongoDB.

## Run the app

Install dependencies once:

```powershell
cd Frontend
npm install
cd ..\Backend
npm install
```

Configure the API in `Backend/.env` (copy `Backend/.env.example`) or use the workspace `.env`. In development, a missing or weak `JWT_SECRET` is replaced with a random secret persisted in the git-ignored `Backend/.jwt-secret` file. Production requires a unique random `JWT_SECRET` of at least 32 characters. MongoDB must be reachable from this computer. Configure the optional `SMTP_*` settings to deliver password reset emails.

Start the API:

```powershell
cd Backend
npm run dev
```

In another terminal, start Expo:

```powershell
cd Frontend
npm start
```

Press `a` to open Android Emulator. The default API URL uses Android Emulator's `10.0.2.2` bridge. For a physical Android phone, set `EXPO_PUBLIC_API_URL` in `Frontend/.env` to `http://<computer-LAN-IP>:5000/api`; both devices must share the same network.

## Included

- Student and teacher account flows with role-specific validation and dashboards.
- JWT sessions stored in Android SecureStore; bcrypt password hashing on the server.
- Student learning and teacher teaching requirements, topic lists, availability days and hourly budget/fees.
- Role-aware profile editing, PDF resume and profile-photo upload, password recovery and password changes.
- Student/teacher discovery, connection requests, request inbox, accept/decline actions and four-tab navigation.
- An unauthenticated demo entry to explore the UI without connecting MongoDB.

PDFs and profile photos are stored in MongoDB in this starter. For larger production deployments, replace those fields with private S3 objects and short-lived signed URLs. Do not commit `.env` files. Rotate any database credential that has been shared outside its secrets manager.