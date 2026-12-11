# Development Progress

| Phase | Status | Verification |
|---|---|---|
| 1. Project initialization and database connection | In progress | Workspace and dependencies being initialized |
| 2. Authentication and initial administrators | Pending | Not started |
| 3. Registration, users, departments and hierarchy | Pending | Not started |
| 4. Categories, templates and assignments | Pending | Not started |
| 5. Excel storage, preview, review and versions | Pending | Not started |
| 6. Dashboards and analytics | Pending | Not started |
| 7. Notifications, audit, settings and holidays | Pending | Not started |
| 8. UI/accessibility | Pending | Not started |
| 9. Security tests and documentation | Pending | Not started |

## Current assumptions
- MongoDB Atlas is the production database and MongoDB local is the development fallback.
- Cookies are used for refresh sessions; access tokens are returned to the frontend in memory only.
- School timezone defaults to `Asia/Kolkata`.
