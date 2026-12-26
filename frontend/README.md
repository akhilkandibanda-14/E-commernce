# Giftingwellness — Frontend

React 18 + Vite frontend for the Giftingwellness corporate gifting website.

---

## How to Run

1. **Install dependencies** (first time only):
   ```bash
   npm install
   ```

2. **Start the development server**:
   ```bash
   npm run dev
   ```

3. **Open in browser**:
   Store: **`http://localhost:5173/`**, admin portal: **`http://localhost:5174/`**

---

## Available Scripts

- `npm run dev`: Starts the store and admin dev servers with Hot Module Replacement (HMR).
- `npm run build`: Compiles the production bundle to the `dist/` directory.
- `npm run preview`: Locally previews the production build.

---

## Proxy to Backend
Requests to `/api/*` and `/uploads/*` are forwarded to the backend: port 5000 for the store (`vite.config.js`) and port 5001 for the admin portal (`vite.admin.config.js`).
