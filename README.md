# React + Node.js Starter App

A minimal full-stack JavaScript starter template with:

- **Frontend (`client/`)**: React, Vite, and Tailwind CSS
- **Backend (`server/`)**: Node.js and Express with an in-memory REST API

## Project Structure

```text
├── client/          # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   └── vite.config.js
├── server/          # Express backend API
│   ├── .env.example
│   └── index.js
└── package.json     # Root scripts to run both together
```

## Getting Started

1. Install dependencies (if not already installed):
   ```bash
   npm run install:all
   ```

2. Run both the server and client in development mode:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000` (proxied via `/api` in Vite dev server)

## Production Build

```bash
npm run build
npm start
```

## API Endpoints

- `GET /api/health` — Server status and uptime
- `GET /api/items` — List all items
- `POST /api/items` — Create a new item (`{ title }`)
- `PATCH /api/items/:id` — Toggle/update an item (`{ title?, completed? }`)
- `DELETE /api/items/:id` — Delete an item
