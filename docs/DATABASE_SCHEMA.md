# Database Schema

Primary Mongoose collections:
- `users`, `designations`, `departments`, `registrationrequests`
- `reportcategories`, `reportassignments`, `reports`, `reportversions`, `reportreviews`, `reporttemplates`
- `notifications`, `auditlogs`, `sessions`, `holidays`, `settings`

Indexes enforce employee/email uniqueness, reporting assignment uniqueness, report version uniqueness and session expiry. Report review and version records preserve history without overwriting files.
