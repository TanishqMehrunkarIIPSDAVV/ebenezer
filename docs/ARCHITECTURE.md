# Architecture

The client uses RTK Query and Redux Toolkit. The Express API is modularized into routes, controllers, services, middleware, models and validators. MongoDB stores metadata and application sessions; GridFS stores report workbooks and templates.

State-changing cookie endpoints are protected with a CSRF cookie/header pair. Access tokens remain in Redux memory; refresh tokens are stored only as secure HTTP-only cookies and hashed server-side sessions.
