# OM Digital Notepad

A web app for Outstation Management (OM) to create and manage digital notepads for visiting teams. Notepads are organized by fest, edition, and date.

## Features

- Supabase authentication and access controlled by a superadmin allowlist
- Create and edit notepads, organized into date folders
- Search notepads across an edition
- Trash, restore, and permanently delete notepads
- Manage fests and editions
- Manage edition-specific OC name lists
- View and manage edition team profiles, including CC details and team photos
- Upload team photos from a device using Supabase Storage

## Tech stack

- **Frontend:** React, Vite, plain CSS
- **Backend:** Node.js, Express
- **Database, authentication, and storage:** Supabase

## Project structure

```text
.
|-- backend/
|   `-- src/
|-- database/
|   `-- *.sql
|-- frontend/
|   |-- public/
|   `-- src/
|-- shared/
|-- package.json
`-- README.md
```

## Requirements

- Node.js and npm
- A Supabase project with a PostgreSQL database and Supabase Auth enabled

## Local setup

Install dependencies in both app folders:

```bash
npm --prefix frontend install
npm --prefix backend install
```

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:5000
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Create `backend/.env`:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=your-postgres-connection-string
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPER_SUPER_ADMIN_EMAILS=admin@example.com
TRASH_RETENTION_DAYS=7
```

Use the same Supabase project URL and publishable key in both environment files. Add super super admin email addresses as a comma-separated list.

Run the backend and frontend in separate terminals from the repository root:

```bash
npm run backend
```

```bash
npm run frontend
```

The frontend runs at `http://localhost:5173` and the API runs at `http://localhost:5000`.

## Database setup

Run the SQL scripts in the Supabase SQL Editor, in this order:

1. `database/schema.sql`
2. `database/add_fest_editions.sql`
3. `database/add_edition_team.sql`
4. `database/allow_partial_edition_team_cc.sql`
5. `database/add_edition_ocs.sql`
6. `database/add_team_photo_storage.sql`

Review `database/seed.sql` before running it and set the initial superadmin email to the intended account. Review `database/add_edition_ocs.sql` before publishing or running it because it contains a list of names.

## Build

Create a production frontend build:

```bash
npm run frontend:build
```

Start the backend in production:

```bash
npm run backend:start
```

## Deployment

The frontend and backend need their respective environment variables configured in the hosting provider. Set the frontend's `VITE_API_URL` to the deployed API URL, and set the backend's `FRONTEND_URL` to the deployed frontend origin.

Also configure the deployed site URL and allowed redirect URLs in Supabase Auth so sign-in and email confirmation return to the correct site.

## Security

Do not commit `.env` files, database connection strings, or private keys. Keep superadmin emails and any personal roster data out of public seed scripts unless they are intentionally public.
