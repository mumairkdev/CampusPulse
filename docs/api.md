# CampusPulse API

Use [Swagger UI](http://127.0.0.1:8000/docs) or download the [OpenAPI schema](http://127.0.0.1:8000/openapi.json). All paths below are relative to `http://127.0.0.1:8000`. Send JSON request bodies with `Content-Type: application/json`.

## Local restart

After initial setup, run `npm run dev` from the repository root. For the database configured at `127.0.0.1:55432` on this Windows machine, the command starts the existing cluster under `Backend/.local/pgdata` if needed. It reuses or starts FastAPI on port 8000 and checks [database health](http://localhost:3000/api/health) before serving the frontend. It does not create, migrate or seed a database.

If you want FastAPI to reload on Python edits, run the backend manually using the following commands from the repository root. Skip the PostgreSQL command if it is already running. Start the frontend separately with `npm run dev:web` from the repository root.

```powershell
Set-Location Backend
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D .local/pgdata -l .local/postgres.log -o "-h 127.0.0.1 -p 55432" -w start
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Stop Uvicorn with Ctrl+C in its terminal. To stop this database from `Backend`, run
`& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D .local/pgdata -m fast -w stop`.

For another computer or a restored database, follow [backend setup](../README.md#2-backend-setup-fastapi--postgresql). The project data directory, virtual environment and `.env` are local only. Alembic reads `database/schema.sql` on an empty database. On a restored database it keeps the existing six tables. It adds sessions, department locations, indexes, and support for ticket numbers longer than three digits. The baseline migration requires a backup for rollback.

## Accounts and assignment

The demo password for this installation is the value of `DEMO_PASSWORD` in `Backend/.env`. On another machine use the password supplied to `seed.py`. Each account stores its own Argon2 hash. Running the seed command again preserves configured passwords and existing account roles.

Students sign in as `student@nsu.edu.pk` or `student2@nsu.edu.pk`. Faculty sign in as `faculty@nsu.edu.pk`. These roles can create tickets and see their own reports.

Computer Science and IET route to `cs.manager@nsu.edu.pk` and `iet.manager@nsu.edu.pk` respectively. Management sessions require an active CS Management or IET Management scope. Managers see only reports assigned to them in their active departments.

Existing CS tickets without a recognized lab keep their original data. The API returns `null` for their room and the portal displays "Not specified". New tickets require a room or area in the selected department.

## Sign in and out

In Swagger UI, expand **POST /login**, select **Try it out**, supply the email and local password, and select **Execute**. Swagger uses the browser cookie for subsequent calls. Use a private browser window for a separate manager session.

```json
{
  "email": "student@nsu.edu.pk",
  "password": "<your local demo password>",
  "role": "student"
}
```

The optional `role` must match the account. Successful login and **GET /me** return the same user fields. Example IDs throughout this guide are illustrative.

```json
{"id":5,"full_name":"Student User","email":"student@nsu.edu.pk","role":"student"}
```

The HttpOnly cookie lasts eight hours. **POST /logout** takes no body, revokes the current session, clears the cookie and returns HTTP 204.

The Next.js client calls relative paths such as `/api/login` through the rewrite in `next.config.mjs`. Its shared client in `src/lib/api.js` includes the session cookie. The browser uses the frontend origin throughout. Set `FRONTEND_ORIGINS` in `Backend/.env` for origins other than localhost or 127.0.0.1 on port 3000. Set `COOKIE_SECURE=true` when serving over HTTPS.

**PATCH /me/password** takes `current_password` and `new_password` (12–512 characters) and returns HTTP 204. This replaces the current account's password and revokes its other sessions. The local seed password no longer applies to that account.

## Submit and track a complaint

**GET /health** checks the database connection and returns `{"status":"ok"}`. **GET /departments** returns locations grouped by department. **GET /rooms?department=IET** returns all seven IET locations. **GET /rooms** defaults to Computer Science and returns `["Multimedia Lab","General Lab","Cyber Lab","FYP Lab"]`. **GET /categories** returns category objects such as `{"id":1,"name":"Classroom Equipment"}`. Choose **Other** when no listed category fits. These endpoints are public.

**GET /room-categories** returns a public directory keyed by department and then by location. Each location lists its allowed categories with `id`, `name` and `example`. Creating or editing a complaint with a category outside that list returns HTTP 422.

**POST /complaints** requires the five fields below. Use `Computer Science` or `IET` for the department, select a matching location and a numeric category ID from `/room-categories`. Titles must contain 1-150 characters and descriptions at least 10 after trimming. You may include `image_data` (a PNG or JPEG data URL with a decoded size up to 3 MB). Submissions containing `priority` are rejected. New complaints have no priority until management starts review.

```json
{
  "department": "Computer Science",
  "room": "Multimedia Lab",
  "category_id": 3,
  "title": "Overflowing bin",
  "description": "The bin near the lab entrance is overflowing."
}
```

HTTP 201 returns the saved complaint with its first history entry. Use the numeric `id` in URLs and display `public_number` to the user.

```json
{
  "id": 1,
  "public_number": "CP-001",
  "category_id": 3,
  "category": "Cleaning",
  "title": "Overflowing bin",
  "description": "The bin near the lab entrance is overflowing.",
  "reporter_id": 5,
  "reporter_name": "Student User",
  "reporter_role": "student",
  "department": "Computer Science",
  "room": "Multimedia Lab",
  "priority": null,
  "image_data": null,
  "extra_images": [],
  "share_title": false,
  "support_count": 0,
  "due_date": null,
  "extension_pending": false,
  "resolution_image_data": null,
  "resolved_by_name": null,
  "faculty_name": null,
  "assigned_faculty_id": null,
  "feedback": null,
  "assigned_manager_id": 1,
  "manager_name": "CS Manager",
  "status": "New",
  "created_at": "2026-12-29T09:00:00+05:00",
  "updated_at": "2026-12-29T09:00:00+05:00",
  "history": [
    {"id":1,"faculty_name":null,"note":null,"has_photo":false,"previous_status":null,"new_status":"New","changed_by":5,"changed_at":"2026-12-29T09:00:00+05:00"}
  ]
}
```

| Request | Result |
| --- | --- |
| `GET /complaints` | Management sees pending approvals first, newest confirmation first. Other tickets are ordered by submission date, newest first. Default page size is 50. |
| `GET /complaints/activity` | Latest ten status events for visible complaints. |
| `GET /complaints?status=Under%20Review&limit=20&offset=0` | Filter by exact status. Combine with `room`, `category_id` or `q`. Limit is 1–200. |
| `GET /complaints?q=CP-001` | Search the number, title, room, department, category or reporter name without case sensitivity. |
| `GET /complaints?mine=true` | Show only tickets the signed-in user submitted. |
| `GET /complaints/stats` | Counts across all visible tickets, independent of filters and pagination. Example response is `{"total":1,"new":1,"under_review":0,"in_progress":0,"awaiting_confirmation":0,"pending_approval":0,"reopened":0,"resolved":0,"withdrawn":0,"rejected":0}`. |
| `GET /complaints/1` | The full ticket with history in the order changes were recorded. |

## Advance a ticket

Students can use **PATCH /complaints/{id}** on their own **New** complaint. Send the same five required fields as a submission. The complaint keeps its number and gets a New → New history event. The manager is notified.

On submission or edit, send the first photo as `image_data` and up to two more in `extra_images`. Each must be a PNG or JPEG data URL of up to 3 MB decoded. Omit both fields on edit to keep all photos. Send `image_data: null` without extras to remove all photos. Sending a first photo replaces the entire set.

Use `share_title` to control whether other students see the title. The API defaults to false on creation and preserves the setting if omitted on edit. The portal preselects sharing for new reports. Existing reports default to hidden titles.

**GET /lab-issues** lists other reporters’ open issues across both departments for students. Optional filters are `room`, `limit` (1–50) and `offset`. Each summary includes ID, complaint number, optional title, department, location, category, status, support count and the current student's `supported` flag. Students can send **PATCH /lab-issues/{id}/support** with `{"supported":true}` or `{"supported":false}`. Repeated requests have the same effect. Support gives no additional access to complaint details.

Send **PATCH /complaints/{id}/status** with a numeric complaint ID to change status. For both edits and status changes, the web client includes the latest history entry's ID as `expected_event_id` so that changes from a stale screen receive HTTP 409.

| Actor | Starting state | Example JSON |
| --- | --- | --- |
| Student reporter | New | `{"status":"Withdrawn"}` |
| Assigned department manager | New or Under Review | `{"status":"Rejected","note":"Duplicate of the projector issue already reported for this lab."}` |
| department manager | New | `{"status":"Under Review","priority":"High"}` |
| department manager | Under Review or Reopened | `{"status":"In Progress","assigned_faculty_id":7}` |
| department manager | In Progress | `{"status":"In Progress","assigned_faculty_id":8}` to change the assignee |
| Assigned faculty | In Progress | `{"status":"Awaiting Confirmation","note":"Replaced the HDMI cable and checked the projector.","resolution_image_data":null}` |
| Original reporter | Awaiting Confirmation | `{"status":"Pending Approval"}` to confirm the fix and notify management |
| Original reporter | Awaiting Confirmation | `{"status":"Reopened","note":"The display still flickers."}` to return it to management |
| Assigned department manager | Pending Approval | `{"status":"Resolved"}` to approve and close the complaint |

Withdrawn and Rejected are final statuses. A rejection requires a nonblank `note` of up to 1,000 characters. The reporter sees it in the rejection history entry and the notification's `rejection_reason` field.

The assigned department manager must select `Low`, `Medium`, `High` or `Urgent` when starting review. During Under Review, In Progress or Reopened, the manager can send **PATCH /complaints/{id}/priority** with `{"priority":"Urgent"}` to change priority without changing status or assignment.

Use **GET /faculty** as management to obtain actual IDs and room suggestions. Each member's `active_count` includes assigned complaints marked In Progress or Reopened across both departments. A faculty reporter cannot be assigned to their own ticket. Reassignment removes the previous assignee's access. Legacy in-progress tickets need assignment, while existing resolved tickets stay closed.

Faculty see only their own reports and their assigned tickets. Student names and reporter IDs are hidden from faculty. JPEG and PNG data URLs up to 3 MB decoded are accepted for the optional fix photo. The original photo stays intact. Reopening saves the previous repair photo with the attempt in status history. If `has_photo` is true, request **GET /complaints/{id}/history/{event_id}/photo** to retrieve it.

The assigned faculty member may include a `note` of up to 1,000 characters with or without a photo. Each comment stays on its own `Awaiting Confirmation` history entry, including after reopening or reassignment.

## Extensions and returned fixes

Management can include an optional ISO `due_date` with an In Progress assignment. Dates use the Karachi calendar. Omitting it retains any existing deadline. Send the latest history entry ID as `expected_event_id` for each action below.

| Request | Example JSON | Result |
| --- | --- | --- |
| `POST /complaints/{id}/extension` | `{"expected_event_id":10,"requested_date":"2027-01-12","reason":"Waiting for a replacement cable."}` | Assigned faculty request a future date later than any current deadline. |
| `PATCH /complaints/{id}/extension` | `{"expected_event_id":11,"approve":true}` | Management accepts the requested date. Use false to decline and keep the previous deadline. |
| `PATCH /complaints/{id}/return` | `{"expected_event_id":14,"note":"Check the replacement cable on both inputs."}` | Management sends a Pending Approval fix back to the same faculty member as In Progress. The previous repair photo stays on its original history entry. The reporter must confirm the next fix. |

Extension reasons and return comments must contain 1–1,000 characters after trimming. The reporter can see return comments. Extension reasons are hidden from the reporter. One extension request can be pending per assignment. Reassignment or submitting a fix ends the pending request. History and notifications include `event_kind` (status, requested, approved, declined or returned) and `event_date` when applicable.

## Feedback and dashboard

After management approval the reporter can send **POST /complaints/{id}/feedback** with `{"rating":5,"comment":"The screen works again."}`. Rating is an integer from 1 to 5. The comment is optional and accepts up to 1,000 characters. One rating is allowed per resolved complaint and appears in the detail response.

**GET /notifications** returns the signed-in user's unread count and up to 30 recent events, newest first. The reporter, manager and assigned faculty are notified of changes made by the other participants. Send **PATCH /notifications/read** with `{"through":42}`, using the newest displayed event ID, to mark notifications through that event as read. Pre-upgrade history is treated as read.

**GET /analytics** is for management. Counts cover tickets assigned to the manager in their active departments. The monthly series covers the current month and five preceding months in Karachi time. Location and category charts include all visible tickets. The resolution rate divides `resolved` by `eligible`, which excludes Withdrawn and Rejected tickets. Average hours run from submission to closure, including reopened work and confirmation time. Earlier resolved tickets use their original completion time. The feedback average excludes unrated complaints.

## Faculty messages

Faculty can contact either active department manager. Managers can contact faculty who messaged them, submitted a report in their area or were assigned one of their tickets. Only the participants can retrieve their conversation.

| Request | Result |
| --- | --- |
| `GET /messages/contacts` | Available contacts with their IDs and last message times. |
| `GET /messages/{peer}` | Latest 50 messages in time order. Use the contact ID for `peer`. Use `?before=123` for older messages. |
| `POST /messages/{peer}` | Send `{"body":"Can you review the projector issue?"}`. The body accepts up to 2,000 characters. Optional `image_data` uses the same format as a complaint attachment. The body can be empty with an attachment. |
| `GET /messages/{peer}/{message_id}/image` | Returns `image_data` for a message that has an attachment. |

## Errors

Read `detail` from the response. It contains a message or a list of validation errors with `loc`, `msg` and `type`.

| HTTP status | Meaning |
| --- | --- |
| 401 | Credentials do not match or the session is missing, expired or inactive. |
| 403 | The role cannot perform this operation or the browser origin is disallowed. |
| 404 | The ticket does not exist or is outside the user's access. |
| 409 | The requested change repeats, skips or reverses a status. |
| 422 | Invalid input, unknown category, unsupported department or invalid room. |
| 503 | PostgreSQL or the department manager is unavailable. |
