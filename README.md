# Fynco — Project Management Tool

> A full-stack project management web app inspired by Jira, built to demonstrate real-world Next.js architecture, Appwrite backend integration, and modern React patterns.

🔗 **[Live Demo → fynco-two.vercel.app](https://fynco-two.vercel.app/)**

---

## 🚀 Try It Instantly — No Sign-Up Needed

Use the test account below to explore the full app right away:

| Field | Value |
|---|---|
| **Email** | `fyncotest@gmail.com` |
| **Password** | `fynco2026@` |

> **Note:** This is a shared demo account. Please don't change the password or delete existing workspaces/projects so others can explore too. Feel free to create new tasks, projects, or workspaces — go wild!

---

## What is Fynco?

Fynco is a collaborative project management platform where teams can organize work across **Workspaces**, **Projects**, and **Tasks** — with multiple task views, member roles, analytics, and real-time invite flows.

It's built as a portfolio project to showcase:
- Full-stack Next.js 15 with the App Router
- Appwrite as a Backend-as-a-Service (auth, database, storage)
- Feature-sliced architecture at scale
- Clean API design using Hono on the edge

---

## Features

- **Authentication** — Email/password sign-up & login, plus OAuth via Google and GitHub
- **Workspaces** — Create, manage, and switch between isolated workspaces; invite members via shareable invite links
- **Projects** — Create multiple projects within a workspace, each with a custom avatar/image
- **Tasks** — Full task lifecycle with title, description, status, due dates, and assignees
- **Multiple Task Views** — Switch between Table, Kanban board, and Calendar views
- **Analytics Dashboard** — Workspace and project-level analytics with summary cards
- **Member Management** — Role-based access (Admin / Member) with ability to update or remove members
- **Responsive UI** — Works across desktop and mobile

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 15](https://nextjs.org/) (App Router, Server Components) |
| Language | TypeScript |
| Backend / BaaS | [Appwrite](https://appwrite.io/) (Auth, Database, Storage) |
| API Layer | [Hono](https://hono.dev/) (edge-compatible RPC routing) |
| Styling | Tailwind CSS v4 |
| UI Components | shadcn/ui + Radix UI primitives |
| Forms | React Hook Form + Zod validation |
| Data Fetching | TanStack React Query |
| Drag & Drop | @hello-pangea/dnd |
| Calendar View | react-big-calendar |
| Charts | Recharts |
| Deployment | Vercel |

---

## Project Architecture

The codebase is organized using a **feature-sliced** structure, keeping all logic for a domain (API hooks, components, server routes, types, schemas) co-located:

```
src/
├── app/                        # Next.js App Router
│   ├── (auth)/                 # Auth pages (sign-in, sign-up)
│   ├── (dashboard)/            # Main app shell with sidebar
│   │   └── workspaces/[id]/    # Workspace, project, task pages
│   ├── (standalone)/           # Fullscreen pages (create workspace, join, settings)
│   └── api/[[...route]]/       # Hono catch-all API handler
│
├── features/                   # Feature modules
│   ├── auth/                   # Login, register, OAuth, session
│   ├── workspaces/             # Workspace CRUD, invite system, analytics
│   ├── projects/               # Project CRUD, avatar upload, analytics
│   ├── tasks/                  # Task CRUD, filters, views (table/kanban/calendar)
│   └── members/                # Member roles and management
│
├── components/                 # Shared UI components
└── lib/                        # Appwrite client, OAuth helpers, session middleware
```

---

## Running Locally

### Prerequisites

- Node.js 18+
- An [Appwrite](https://appwrite.io/) account (Cloud or self-hosted)

### 1. Clone the repository

```bash
git clone https://github.com/jai2826/fynco.git
cd fynco
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up Appwrite

1. Create a project in the [Appwrite Console](https://cloud.appwrite.io/)
2. Enable **Email/Password**, **Google**, and **GitHub** auth providers under Auth → Settings
3. Create a **Database** and note the Database ID
4. Create the following collections (with appropriate attributes and permissions):
   - `workspaces` — name, userId, imageUrl, inviteCode
   - `members` — workspaceId, userId, role
   - `projects` — workspaceId, name, imageUrl
   - `tasks` — workspaceId, projectId, assigneeId, name, status, dueDate, position, description
5. Create a **Storage bucket** for workspace and project image uploads
6. Generate an **API Key** with full access (for server-side admin operations)

### 4. Configure environment variables

Create a `.env.local` file in the root:

```env
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
NEXT_PUBLIC_APPWRITE_PROJECT=your_project_id
NEXT_PUBLIC_APPWRITE_DATABASE_ID=your_database_id
NEXT_PUBLIC_APPWRITE_WORKSPACES_ID=your_workspaces_collection_id
NEXT_PUBLIC_APPWRITE_MEMBERS_ID=your_members_collection_id
NEXT_PUBLIC_APPWRITE_PROJECTS_ID=your_projects_collection_id
NEXT_PUBLIC_APPWRITE_TASKS_ID=your_tasks_collection_id
NEXT_PUBLIC_APPWRITE_IMAGES_BUCKET_ID=your_bucket_id
NEXT_APPWRITE_KEY=your_api_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Key Implementation Highlights

**Hono API on the Edge** — All API routes flow through a single Next.js catch-all (`/api/[[...route]]`) handled by Hono, enabling typed RPC-style calls from the client using `hono/client`.

**Session Middleware** — A custom Appwrite session middleware validates the auth cookie on every protected server route, avoiding repeated boilerplate.

**Optimistic UI with React Query** — Task status updates (e.g. dragging a Kanban card) are reflected instantly via optimistic mutations, with automatic rollback on error.

**Invite System** — Workspaces generate a unique invite code. Sharing the link takes a new member through a join flow, after which they're added with the `MEMBER` role.

---

## Screenshots

> 📸 Visit the [live demo](https://fynco-two.vercel.app/) to see the full app in action.

---

## Author

Built by **Jai Lakhmani** · [LinkedIn](https://www.linkedin.com/in/jai-lakhmani/) · [GitHub](https://github.com/jai2826)