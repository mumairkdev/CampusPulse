[campuspulse_github_readme.md](https://github.com/user-attachments/files/36730896/campuspulse_github_readme.md)
# CampusPulse (FYP-I)

CampusPulse is a campus issue reporting and tracking system built for our FYP-I milestone (**23 December 2026 – 10 January 2027**). 

The core workflow starts with a student manually reporting an overflowing bin and finishes with a coordinator updating that same ticket while the student watches the progress timeline on a separate screen.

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
| **4 Jan** | All four Computer Science labs route to the CS manager. IET reports route to the IET manager. | 9 |
| **6 Jan** | Manager reviews & starts work; reporter sees updates in order; invalid steps blocked. | 8 |
| **7 Jan** | Dashboards show accurate counts & filtered lists; reporting works on a 360px narrow screen. | 3 |
| **10 Jan** | Core tests repeated on a second laptop, evidence saved, and live demo rehearsed. | 5 |
| **Total** | **18 points (30 Dec) + 32 points (10 Jan)** | **50** |

> **Out of Scope for this Milestone:** QR code scanning, AI agents, cloud deployment and full escalation.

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

Use Python 3.12 and a running PostgreSQL server. For a fresh installation, create an empty database named `campuspulse` in pgAdmin. You can also use a local database restored from either SQL file in this repository.

```powershell
Set-Location Backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `DATABASE_URL` in `Backend/.env` to the connection URL for that database. URL-encode special characters in the password. For the project database on port 55432, see [local restart instructions](docs/api.md#local-restart).

```powershell
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed.py
Set-Location ..
```

The seed command asks for a local demo password unless `DEMO_PASSWORD` is set. It only sets passwords for new demo accounts and the placeholders from the dump. See [API documentation](docs/api.md) for the accounts, session cookies, and ticket workflow.

- [Interactive API](http://127.0.0.1:8000/docs)
- [Database health](http://127.0.0.1:8000/health)

### 3. Start CampusPulse
Run these commands from the repository root. You only need `npm ci` on first setup or when dependencies change.
```powershell
npm ci
npm run dev
```
`npm run dev` starts FastAPI if needed, checks the database through `/health`, then starts Next.js. It also starts the existing [local PostgreSQL cluster](docs/api.md#local-restart) on port 55432 when configured. For other PostgreSQL installations, start your database service first.

Open [CampusPulse login](http://localhost:3000/login). Check [API and database health](http://localhost:3000/api/health) if login fails. Press Ctrl+C to stop the servers started by this command. PostgreSQL stays running.

Next.js forwards `/api/*` requests to FastAPI at `http://127.0.0.1:8000`. Set `FASTAPI_URL` in the repository root's `.env.local` to use a different, independently managed API. Use `npm run dev:web` to start only Next.js. Keep database credentials in `Backend/.env`.

### Demonstrate a complaint

1. Sign in as Student with `student@nsu.edu.pk`. Submit a report for Multimedia Lab with an optional photo.
2. In a separate browser profile, sign in as Management with `cs.manager@nsu.edu.pk`. Open the ticket, choose Low, Medium, High or Urgent, then select **Set priority and start review**. Choose a faculty member, then select **Assign and start work**.
3. Sign in as the selected Faculty member. In **All Complaints**, choose **View & resolve**. Describe the work in **Work completed**, attach a photo if available and select **Issue resolved**. Both the comment and photo are optional. The reporter and manager can review them.
4. As the reporter, choose **Review fix**. Compare the photos and select **Yes, issue is fixed** to request management approval. You can also reopen the complaint with an optional reason.
5. As the CS manager, open the notification or filter **All Complaints** by **Pending Approval**. Choose **Review & approve** and then **Approve and close**. The ticket now counts as resolved and the reporter can rate the service.
6. Use the management dashboard to see lab and category counts, six months of incoming reports, the resolution rate, average time to close and feedback scores.

Reports accept up to three JPEG or PNG photos, each up to 3 MB. A faculty fix accepts one photo per attempt. The bell polls every ten seconds. Use **Mark all as read** to clear the unread count.

### Demonstrate support, extensions and returned fixes

1. Submit a report as `student@nsu.edu.pk`. Use a title without personal information or uncheck the title sharing box. Other students can see the complaint number, lab, category, status and support count while the issue is open.
2. Sign in as `student2@nsu.edu.pk`, choose **Open issues**, then **I have this issue too**. Support can be undone. Only the original reporter can see their full student report and confirm a fix from the student portal.
3. As management, assign a faculty member with an optional deadline. As that faculty member, open the assignment and choose **Request deadline extension**. Enter a later date and a reason. Management can choose **Review extension** to approve or decline.
4. Once the reporter confirms a fix, management can choose **Return to faculty** with a comment. The same faculty member receives the work again. The earlier photo and comment stay in history. A new fix needs fresh confirmation before final approval.

### Before faculty assignment

- Students can open **My Complaints → View & edit** on their own **New** report. Choose **Edit complaint** to update details or the photo, or **Withdraw complaint → Confirm withdrawal**. Both options lock when review starts.
- Management can open **All Complaints → Review → Reject complaint** while a report is **New** or **Under Review**. Enter a reason and choose **Reject and notify reporter**. The reporter can read it in the bell notification or choose **View reason**.
- **Withdrawn** and **Rejected** reports stay in history and cannot be reopened. Both have separate dashboard counts and status filters. Neither counts toward the resolution rate.

---

## 🗄️ Sample Data & Routing Rules

Students and faculty select a department and then a room or area. Both departments share a faculty pool. Issue categories and examples depend on the location.

- **Computer Science** routes Multimedia Lab, General Lab, Cyber Lab and FYP Lab to `cs.manager@nsu.edu.pk`.
- **IET** routes Networking Lab, Class Room -1, Class Room -2, IET Hall, Nimaz Area, Boys' Washroom and Girls' Washroom to `iet.manager@nsu.edu.pk`. The manager selects faculty manually.
- Changing department on a new student report transfers it to the corresponding manager.

- Load locations, available categories and examples from `/room-categories`. The rules in `Backend/room_categories.py` apply to new reports and edits.
- The seed command creates two student accounts, four faculty accounts and both department managers. The prototype uses the shared demo password. Keep it out of Git.
- Existing installations should run `.\.venv\Scripts\alembic.exe upgrade head` followed by `.\.venv\Scripts\python.exe seed.py` from `Backend` before restarting FastAPI.

| Lab | Suggested faculty login |
| --- | --- |
| Multimedia Lab | faculty@nsu.edu.pk |
| General Lab | faculty2@nsu.edu.pk |
| Cyber Lab | faculty3@nsu.edu.pk |
| FYP Lab | faculty4@nsu.edu.pk |

Management confirms the assignment for each ticket and can change it. Faculty who report a problem must have another faculty member handle it.

---

## 🔌 API Contract Summary

See [request and response examples](docs/api.md).

| Endpoint | Description |
| :--- | :--- |
| `GET /health` | Returns `{"status": "ok"}` when the API is running. |
| `GET /departments` | Returns locations grouped by department. |
| `GET /rooms` | Defaults to Computer Science. Use `?department=IET` for IET. |
| `GET /categories` | Returns list of category IDs and names for dropdowns. |
| `POST /login` / `POST /logout` | Starts or ends the server-side session (HttpOnly cookie). |
| `GET /me` | Returns the currently signed-in user and role. |
| `POST /complaints` | Saves a new ticket with status `New` and returns ticket ID & public number. |
| `GET /complaints` | Returns the signed-in user's allowed ticket list. |
| `GET /complaints/stats` | Returns totals by status for the signed-in user. |
| `GET /complaints/{id}` | Returns one permitted ticket along with its status history timeline. |
| `PATCH /complaints/{id}` | A student can edit their own New report. |
| `PATCH /complaints/{id}/status` | Withdraw, reject with a reason, review, assign, submit a fix, confirm or reopen, and approve closure. |
| `PATCH /complaints/{id}/priority` | The assigned manager can revise priority during review, active work or after reopening. |
| `GET /lab-issues` and `PATCH /lab-issues/{id}/support` | Students can browse limited summaries and add or remove support. |
| `POST /complaints/{id}/extension` and `PATCH /complaints/{id}/extension` | Assigned faculty request more time and management decides. |
| `PATCH /complaints/{id}/return` | Management returns a confirmed fix to the assigned faculty member. |
| `GET /faculty` | Management can see available faculty and suggested labs. |
| `POST /complaints/{id}/feedback` | The reporter can rate a resolved ticket once. |
| `GET /notifications` | Personal notifications and unread count. |
| `GET /analytics` | Management dashboard metrics. |

**Example `POST /complaints` Payload:**
```json
{
  "department": "Computer Science",
  "room": "Multimedia Lab",
  "category_id": 3,
  "title": "Overflowing bin",
  "description": "The bin near the lab entrance is overflowing."
}
```
> *Note: The server always determines the reporter from the session and the manager from the CS management scope. The browser must never send them.*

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
- [ ] All four labs route to the CS manager.
- [ ] Managers outside CS cannot sign in. Skipping `Under Review` is blocked.
- [ ] Submission, review, assignment, faculty fix, reporter confirmation and management approval produce six ordered history entries. Failed edits add nothing.
- [ ] Reporter timeline shows updates on refresh; dashboard totals match filtered lists.
- [ ] Reporting works at 360px wide with no horizontal scrolling; full demo works on backup laptop.
