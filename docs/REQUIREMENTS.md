# Requirements

EDRS provides authority hierarchy, registration approval, department/user management, XLSX report submission and review, report versioning, GridFS storage, dashboards, notifications and audit trails.

Assumptions:
- Reports use the Asia/Kolkata school timezone.
- `.xlsx` is the only supported workbook format.
- Top-level `DIRECTOR` and `PRINCIPAL` designations receive full administration privileges.
- Reporting access is granted by ownership, reporting relationships or top-level privileges.
