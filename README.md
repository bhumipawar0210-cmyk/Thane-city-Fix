# ThaneFix

ThaneFix lets people report and track civic issues in Thane. The frontend is React/Vite; the API is Express. Local data and uploaded images are stored outside source files.

## Run locally

In two terminals from the repository root:

```powershell
npm --prefix server install
npm --prefix client install
npm start
```

```powershell
npm --prefix client run dev
```

Open `http://localhost:5173`. To load sample issues and create a one-time admin account:

```powershell
npm --prefix server run seed
```

The seed command prints the generated admin password once. Local records are stored in `server/data/`; uploads are in `server/uploads/`.

## Deploy as one Render web service

1. Push this repository to GitHub and create a Render **Web Service** from it.
2. Set the build command to `npm ci --prefix client && npm ci --prefix server && npm run build --prefix client`.
3. Set the start command to `npm start`.
4. For persistent user data and uploads, attach a persistent disk mounted at `/var/data`, then set:
   - `THANEFIX_DATA_DIR=/var/data/thanefix`
   - `UPLOADS_DIR=/var/data/uploads`

The server serves the built frontend and API from the same URL. Without a persistent disk, data on most hosting instances can be lost when the service restarts or redeploys. The JSON store is intended for a single-instance demo, not production-scale traffic.
