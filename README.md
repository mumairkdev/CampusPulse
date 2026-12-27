[campuspulse_github_readme.md](https://github.com/user-attachments/files/36730896/campuspulse_github_readme.md)
# CampusPulse (FYP-I)

CampusPulse is a campus issue reporting and tracking system built for our FYP-I milestone (**23 December 2026 – 10 January 2027**). 

The core workflow starts with a student manually reporting a broken projector and finishes with a coordinator updating that same ticket while the student watches the progress timeline on a separate screen.

---

## 🎯 Milestones & Progress

We are targeting **18%** by 30 December 2026 and **50%** by 10 January 2027.

| Due Date | Deliverable / Check | Points |
| :--- | :--- | :---: |
| **24 Dec** | All 3 members can open the repo; browser shows live reply from FastAPI; setup documented. | 3 |
| **26 Dec** | A second laptop can recreate tables and load fictional rooms, categories, and owners. | 5 |
| **28 Dec** | Frontend loads real rooms & categories; API validates fields and rejects invalid rooms. | 4 |
| **30 Dec** | Test submission creates a ticket with an ID; ticket persists after server restart. | 6 |
| **2 Jan** | Student & manager sign in/out; students can only retrieve their own tickets. | 7 |
| **4 Jan** | Selected room determines owner; 4 location types route correctly; cross-area access blocked. | 9 |
| **6 Jan** | Manager reviews & starts work; reporter sees updates in order; invalid steps blocked. | 8 |
| **7 Jan** | Dashboards show accurate counts & filtered lists; reporting works on a 360px narrow screen. | 3 |
| **10 Jan** | Core tests repeated on a second laptop, evidence saved, and live demo rehearsed. | 5 |
| **Total** | **18 points (30 Dec) + 32 points (10 Jan)** | **50** |

> **Out of Scope for this Milestone:** QR code scanning, photo uploads, AI agents, cloud deployment, full escalation, and verified closure. *(A local TF-IDF classifier experiment is optional and carries no points.)*

---

## 👥 Team Roles

| Team Member | Role | Core Responsibility (by 10 Jan) |
| :--- | :--- | :--- |
| **Muhammad Umair** | Backend & AI | Repo setup, FastAPI backend, login/sessions, access checks, complaint submission, routing, status updates, and optional AI trial. |
| **Muhammad Rafeh Akram** | Database | PostgreSQL schema, repeatable Alembic migrations, idempotent seed scripts, room ownership rules, ticket history, and persistence proof. |
| **Syed Ahsan Raza** | Frontend | Next.js UI, reporting form, tracking timeline, manager queue, dashboards, API integration, and clear error handling. |

---

## 🛠️ Tech Stack & Prerequisites

Install the following on **Windows** (use PowerShell):
- Git
- VS Code
- Node.js (LTS)
- Python 3.12
- PostgreSQL with pgAdmin

---

## 🚀 Local Setup Guide

### 1. Clone the Repository
```powershell
git clone <REPO_URL>
cd CampusPulse
```

### 2. Backend Setup (FastAPI + PostgreSQL)
```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install "fastapi[standard]" sqlalchemy "psycopg[binary]" alembic
```

Create a local PostgreSQL database named `campuspulse` in pgAdmin, copy `.env.example` to `.env`, and set your `DATABASE_URL`. Then run migrations and seed the database:
```powershell
# Run migrations
.\.venv\Scripts\alembic.exe upgrade head

# Run the backend server
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```
- API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health` (Expected: `{"status": "ok"}`)

### 3. Frontend Setup (Next.js + Tailwind)
Open a new terminal in the repository root:
```powershell
cd frontend
npm ci
npm run dev
```
- Frontend App: `http://localhost:3000`

*(If initializing the frontend for the first time, run: `npx create-next-app@latest frontend --js --tailwind --eslint --app --use-npm --yes`)*

---

## 🗄️ Sample Data & Routing Rules

The selected **room** determines which manager receives the complaint. The **category** describes the fault.

| ID | Manual Dropdown Label | Management Account |
| :---: | :--- | :--- |
| 1 | Computer Lab 01 | CS coordinator |
| 2 | Hostel C common room | Hostel warden |
| 3 | Main canteen | Canteen administrator |
| 4 | Shared courtyard | Facilities manager |

- **Categories:** `1` = Projector, `2` = Plumbing, `3` = Cleaning
- **Test Accounts:** 2 fictional student accounts + 4 manager accounts (keep demo passwords out of Git).

---

## 🔌 API Contract Summary

Full request/response examples live in `docs/api.md`.

| Endpoint | Description |
| :--- | :--- |
| `GET /health` | Returns `{"status": "ok"}` when the API is running. |
| `GET /locations` | Returns list of room IDs and names for dropdowns. |
| `GET /categories` | Returns list of category IDs and names for dropdowns. |
| `POST /login` / `POST /logout` | Starts or ends the server-side session (HttpOnly cookie). |
| `GET /me` | Returns the currently signed-in user and role. |
| `POST /complaints` | Saves a new ticket with status `New` and returns ticket ID & public number. |
| `GET /complaints` | Returns the signed-in user's allowed ticket list. |
| `GET /complaints/{id}` | Returns one permitted ticket along with its status history timeline. |
| `PATCH /complaints/{id}/status` | Updates status (`New` → `Under Review` → `In Progress`) for the authorized manager. |

**Example `POST /complaints` Payload:**
```json
{
  "location_id": 1,
  "category_id": 1,
  "title": "No signal",
  "description": "Projector is on but the screen is blank."
}
```
> *Note: The server always determines the reporter from the session and the manager from the room record. The browser must never send them.*

---

## 🔄 Daily Workflow & Git Conventions

1. **Daily Sync:** Spend 10 minutes agreeing on the first task, work in parallel (3–4 focused hours/day), and spend the last 30 minutes combining changes and testing on one laptop.
2. **Branching:** Always create a feature branch before making changes:
   ```powershell
   git switch -c feature/your-feature-name
   git add <files>
   git commit -m "Clear description of change"
   git push -u origin HEAD
   ```
3. **Pull Requests:** Open a PR on GitHub and have one teammate review it before merging.
4. **Never commit:** `.env`, `.venv`, `node_modules`, `.next`, `__pycache__`, or real passwords/session cookies.

---

## ✅ Final Verification Checklist (10 Jan)

- [ ] Setup script runs twice with no duplicate rooms; all 4 rooms have the right owner.
- [ ] Manual lab selection works without QR codes; blank title and unknown room fail validation.
- [ ] Ticket number, reporter, and initial `New` history event survive a server restart.
- [ ] Signed-out requests are refused; Student B cannot open Student A's ticket.
- [ ] Complaints for all 4 areas route to their expected managers.
- [ ] Warden cannot read/edit lab tickets; skipping `Under Review` is blocked.
- [ ] Two valid status updates produce 3 ordered history entries; failed edits add nothing.
- [ ] Reporter timeline shows updates on refresh; dashboard totals match filtered lists.
- [ ] Reporting works at 360px wide with no horizontal scrolling; full demo works on backup laptop.
