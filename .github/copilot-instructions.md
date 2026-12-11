# EDRS Permanent Engineering Rules

- Keep backend and frontend modules separated.
- Enforce all authorization in the API; frontend route protection is UX only.
- Never store access or refresh tokens in localStorage.
- Hash refresh tokens and passwords.
- Preserve report versions and audit records.
- Validate uploaded XLSX files by signature and workbook structure.
- Do not expose MongoDB credentials or JWT secrets.
- Use transactions for approval and hierarchy operations.
- Apply Asia/Kolkata for school reporting periods and UTC for storage.
