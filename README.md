# Ebenezer Digital Reporting System (EDRS)

Production-oriented MERN monorepo for Ebenezer Senior Secondary School, Dewas.

## Stack
- React 19, Vite, Tailwind CSS 4, Redux Toolkit, RTK Query
- Node.js, Express 5, MongoDB/Mongoose, GridFS
- JWT cookies, bcrypt, Zod, ExcelJS, Helmet

## Structure
- `client/`: authenticated React application
- `server/`: REST API, MongoDB models, authorization, report workflow
- `docs/`: requirements and operations documentation

## Setup
1. Install Node.js 20+.
2. Run `npm install && npm install --prefix server && npm install --prefix client`.
3. Copy `server/.env.example` to `server/.env` and provide MongoDB and JWT values.
4. Configure an Atlas or local MongoDB database.
5. Set initial administrator credentials and run `npm run seed:admins --prefix server`.
6. Run `npm run dev`.

## MongoDB Atlas
Create a dedicated database user with read/write access only to `ebenezer_reporting`, allow the application hosting network, and use a least-privilege Atlas connection string. Never commit credentials.

## Commands
- `npm run dev`: run frontend and backend concurrently
- `npm run build`: production frontend build
- `npm test`: server tests
- `npm run lint`: server and frontend lint checks
- `npm run seed:admins --prefix server`: seed designations, departments, categories and initial administrators

## Security
The API uses bcrypt, short-lived access tokens, rotating refresh sessions, secure cookies, CSRF checks, Helmet, CORS allowlisting, input validation and object-level report authorization. XLSX uploads are signature-checked, limited in size and parsed with bounded Excel preview limits. Production malware scanning and backups must be configured separately.
