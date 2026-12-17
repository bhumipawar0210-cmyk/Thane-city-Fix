# ThaneFix

ThaneFix is a civic issue reporting site built with React, Vite, and an Express API.

## Run locally

Start the API in one terminal:

```powershell
cd ..\server
npm install
npm start
```

Start the frontend in another terminal:

```powershell
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). The API runs on
`http://localhost:5000` by default.

The API uses a local JSON store in `server\data\` and does not require MongoDB.
Uploaded images are kept in `server\uploads\`; both folders are ignored by Git.

To load sample issues and create a one-time admin login, run `npm run seed` from
the `server` directory. The generated admin password is printed once.
