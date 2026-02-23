# ProjectFlow 🚀

> A web-based Project Management System — Zero AI, 100% manual control.

![Version](https://img.shields.io/badge/version-1.0.0--alpha.1-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-18%2B-brightgreen)

---

## Overview

**ProjectFlow** is a classic, hands-on project management tool built for teams who prefer full control over their workflow. No AI suggestions, no auto-anything — every action is deliberate and user-driven.

### Features

- ✅ **Kanban Board** — Drag-and-drop task cards between configurable columns
- ✅ **List View** — Sortable, filterable table of all tasks
- ✅ **Project Management** — Create, edit, archive, and favorite projects
- ✅ **Task Management** — Priorities, due dates, assignees, descriptions
- ✅ **Comments** — Threaded discussions on every task
- ✅ **Notifications** — In-app bell icon with unread count
- ✅ **Activity Log** — Track who did what, when
- ✅ **Dark / Light Theme** — Toggle with one click
- ✅ **Session Auth** — Secure bcrypt-hashed passwords

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (via Vite) |
| Styling | Vanilla CSS (custom design system) |
| Backend | Node.js + Express |
| Database | MySQL / MariaDB |
| Auth | Session-based (express-session + bcryptjs) |

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [MySQL](https://dev.mysql.com/downloads/) or [MariaDB](https://mariadb.org/) (XAMPP works great for local dev)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/project-manager.git
cd project-manager
```

### 2. Install dependencies

```bash
# Server dependencies
npm install

# Client dependencies
cd client && npm install && cd ..
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```ini
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=project_manager
SESSION_SECRET=your-secret-here
PORT=3001
```

### 4. Run database migration

Make sure MySQL is running, then:

```bash
npm run migrate
```

This creates the `project_manager` database and all 12 tables.

### 5. Start the development servers

```bash
npm run dev
```

This starts both servers concurrently:
- **React** dev server → `http://localhost:5173`
- **Express** API → `http://localhost:3001`

Open **http://localhost:5173** in your browser.

---

## Project Structure

```
project-manager/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Auth & Theme providers
│   │   ├── pages/          # Page-level components
│   │   ├── styles/         # Design system CSS
│   │   └── utils/          # API wrapper, helpers
│   └── public/
├── server/                 # Express backend
│   ├── routes/             # API route handlers
│   ├── middleware/          # Auth middleware
│   ├── db.js               # MySQL connection pool
│   ├── migrate.js          # Schema migration
│   └── uploads/            # File storage
├── .env.example            # Environment template
└── package.json
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start both servers (React + Express) |
| `npm run dev:server` | Start Express API only |
| `npm run dev:client` | Start Vite dev server only |
| `npm run build` | Build React for production |
| `npm run migrate` | Run database migrations |
| `npm start` | Start production server |

---

## Production Deployment

1. Install Node.js, MariaDB, Nginx, and PM2 on your server
2. Clone the repo and install dependencies
3. Create `.env` with production credentials
4. Run `npm run migrate`
5. Build the frontend: `npm run build`
6. Configure Nginx to serve `client/dist/` and proxy `/api` → `localhost:3001`
7. Start with PM2: `pm2 start server/index.js --name project-manager`

---

## Roadmap

- [ ] Timeline / Gantt view
- [ ] Calendar view
- [ ] Dashboard charts (pie, burndown)
- [ ] File attachments
- [ ] Keyboard shortcuts
- [ ] Team member invitations
- [ ] Sub-tasks

---

## License

MIT © 2026

---

<p align="center">
  <strong>ProjectFlow</strong> — Alpha Test Build 1.0
</p>
