# ModuCraft 3D Studio + Estimate

Modular furniture 3D room configurator and live commercial estimator built with React, Three.js, Tailwind CSS, jsPDF, and Firebase Firestore.

## Deploy to Vercel via GitHub

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: ModuCraft 3D Studio + Estimate"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

2. **Import into Vercel**
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
   - Framework Preset: **Vite** (detected automatically via `vercel.json`).
   - Build Command: `npm run build`
   - Output Directory: `dist`

3. **Set Environment Variables in Vercel** (Project Settings -> Environment Variables)
   Copy the keys from `.env.example`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

4. **Configure Firebase Console (`modu3d-studioestimate`)**
   - In **Authentication -> Sign-in method**, enable **Google**.
   - In **Authentication -> Settings -> Authorized domains**, add your Vercel domain (`your-app.vercel.app`).
   - In **Firestore Database -> Rules**, paste the rules from `firestore.rules` and publish.

## Install as a Desktop App (Offline PWA)

Once deployed on Vercel (HTTPS):
- Open the site in **Google Chrome**, **Microsoft Edge**, or **macOS Safari**.
- Click the **Install Desktop App** button inside **All Customers** or **Customer Setup**, or use the browser address bar install icon (or **File -> Add to Dock** in Safari).
- Launches in its own standalone desktop window with offline 3D studio, rate card, and local estimate storage.

