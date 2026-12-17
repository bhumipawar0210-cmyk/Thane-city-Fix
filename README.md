# ThaneFix

ThaneFix lets people report and track civic issues in Thane. The frontend is React/Vite; the API is Express. Local development uses persistent JSON storage. When `MONGO_URI` is set, the API uses MongoDB instead.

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

## Deploy the frontend to Vercel and the API to Render

### MongoDB Atlas

Create a MongoDB Atlas cluster and database user. Add the Render service's outbound IPs to the Atlas network access list (or use `0.0.0.0/0` only if you accept that broader access). Keep the connection string private.

### API on Render

Create a **Web Service** from this repository:

- Root directory: `server`
- Build command: `npm ci`
- Start command: `npm start`
- Environment variables:
  - `MONGO_URI`: the Atlas connection string
  - `JWT_SECRET`: a long random secret

Run `npm run seed` in the Render Shell if you want sample issues and an admin login. Uploaded images use the service filesystem; configure a persistent disk with `UPLOADS_DIR=/var/data/uploads` if image files must survive redeployments.

### Frontend on Vercel

Import the same GitHub repository as a Vercel project:

- Root directory: `client`
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable:
  - `VITE_API_URL`: the Render API origin, for example `https://your-api.onrender.com` (no trailing `/api`)

Vercel redeploys the frontend when the GitHub branch updates. The API remains hosted on Render.

# Project Name 🚀

A brief, punchy one-line description of what your project does and why it matters.

**[🌐 Live Demo](https://your-live-link.vercel.app)** • **[Report a Bug](https://github.com/your-username/your-repo/issues)**

![Project Preview](./screenshot.png)
*(Tip: Take a screenshot of your homepage, save it as `screenshot.png` in your repo, and it will display right here!)*

## ✨ Features
- Responsive design across desktop and mobile
- Smooth animations and modern UI
- Interactive components (list 2–3 key highlights)

## 🛠️ Tech Stack
- **Frontend:** React, Vite, Framer Motion, Lucide React
- **Styling:** CSS / Tailwind CSS
- **Deployment:** Vercel / GitHub Pages

## 🚀 Run Locally

Clone the project:
```bash
git clone [https://github.com/your-username/your-repo.git](https://github.com/your-username/your-repo.git)
