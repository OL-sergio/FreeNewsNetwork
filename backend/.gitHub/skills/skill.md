# AI LLM Skill: PostgreSQL CRUD API Project

## Overview
This skill defines requirements and implementation guidelines for an AI LLM to develop a full-stack web application with PostgreSQL database integration, Express.js backend, and modern frontend components.

## Technical Requirements

### Database Layer
- **PostgreSQL** database setup and configuration
- **CRUD operations** for all main entities (Create, Read, Update, Delete)
- Database connection handling with proper error management
- Transaction support for data integrity
- Connection pooling for performance

### Backend (Express.js/Node.js)
- Express.js server setup with RESTful API architecture
- npm dependencies: `pg` for PostgreSQL, `axios` for HTTP requests
- Use a maintained JWT library on the backend (for example, `jsonwebtoken`) for access-token signing and verification; never implement JWT cryptography manually
- API Documentation using OpenAPI/Swagger format
- Error handling middleware for both API and database errors
- Request validation and sanitization using express-validator
- JWT authentication with HTTPS enforcement

### Frontend
- EJS templates for server-side rendering
- HTML/CSS/JavaScript for dynamic UI components
- Axios integration for API calls with proper error handling
- Responsive design with modern CSS frameworks (Bootstrap/Tailwind recommended)
- Choose one frontend architecture before implementation: server-rendered EJS views with public JavaScript, or a separate frontend SPA
- Do not maintain parallel implementations of the same view and API integration unless the project explicitly requires both
- Keep frontend components, styles, services, utilities, and tests within a single architectural pattern

### Data Model
- Define PostgreSQL table names, primary keys, foreign keys, unique constraints, indexes, timestamps, and ownership fields
- Use migrations for every schema change and provide forward and rollback procedures
- Define `users`, `books`, and `notes` relationships explicitly
- Prevent users from reading or modifying another user's books or notes
- Document soft-deletion behavior, if used, and ensure deleted records are excluded consistently
- Use test seed data only in development and test environments

### Project Structure
```
project-root/
├── .github/
│   └── modernize/
│       └── skills/
│           └── this-skill.md
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js       # PostgreSQL pool and connection settings
│   │   │   └── env.js            # Environment variable loading and validation
│   │   ├── db/
│   │   │   ├── migrations/       # Schema migration files
│   │   │   └── seed.js            # Development and test seed data
│   │   ├── models/
│   │   │   ├── book.model.js      # Book data access and queries
│   │   │   ├── note.model.js      # Note data access and queries
│   │   │   └── user.model.js      # User data access and queries
│   │   ├── routes/
│   │   │   ├── auth.routes.js     # Authentication endpoints
│   │   │   ├── books.routes.js    # Book CRUD endpoints
│   │   │   ├── notes.routes.js    # Note CRUD endpoints
│   │   │   └── index.js           # Route registration
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── books.controller.js
│   │   │   └── notes.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js       # JWT authentication
│   │   │   ├── error.middleware.js      # Centralized API errors
│   │   │   ├── not-found.middleware.js  # 404 responses
│   │   │   └── validate.middleware.js   # Request validation results
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   └── books-api.service.js     # External book API integration
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   ├── book.validator.js
│   │   │   └── note.validator.js
│   │   └── utils/
│   │       ├── api-error.js
│   │       ├── async-handler.js
│   │       ├── logger.js
│   │       └── pagination.js
│   ├── tests/
│   │   ├── integration/
│   │   │   ├── auth.routes.test.js
│   │   │   ├── books.routes.test.js
│   │   │   └── notes.routes.test.js
│   │   └── unit/
│   │       ├── auth.service.test.js
│   │       └── books.service.test.js
│   ├── .env.example             # Required environment variable names
│   ├── package.json
│   ├── package-lock.json
│   └── server.js                # Express application entry point
├── frontend/
│   ├── views/
│   │   ├── index.ejs             # Main application page
│   │   ├── books.ejs             # Book list and search view
│   │   ├── book-details.ejs      # Selected book and notes view
│   │   ├── login.ejs             # Login form
│   │   ├── register.ejs          # Registration form
│   │   └── partials/
│   │       ├── header.ejs        # Shared document head and navigation
│   │       ├── navigation.ejs    # Shared navigation menu
│   │       ├── flash-message.ejs # Success and error messages
│   │       └── footer.ejs        # Shared scripts and document footer
│   ├── public/
│   │   ├── images/
│   │   │   └── logo.svg
│   │   ├── js/
│   │   │   ├── app.js            # Frontend entry point
│   │   │   ├── books.js          # Book search and list interactions
│   │   │   ├── notes.js          # Note CRUD interactions
│   │   │   └── auth.js           # Login and registration interactions
│   │   └── css/
│   │       ├── reset.css
│   │       └── app.css
│   ├── src/
│   │   ├── components/
│   │   │   ├── book-card.js      # Reusable book card
│   │   │   ├── book-list.js      # Book collection rendering
│   │   │   ├── note-editor.js    # Create and edit note form
│   │   │   └── loading-state.js  # Loading and empty-state UI
│   │   ├── services/
│   │   │   ├── api-client.js     # Shared Axios configuration
│   │   │   ├── auth.service.js   # Authentication API calls
│   │   │   ├── books.service.js  # Book API calls
│   │   │   └── notes.service.js  # Note API calls
│   │   ├── styles/
│   │   │   ├── variables.css     # Design tokens
│   │   │   ├── layout.css        # Page and responsive layout
│   │   │   ├── components.css    # Component styles
│   │   │   └── css.css           # Main stylesheet entry point
│   │   └── utils/
│   │       ├── dom.js            # DOM and rendering helpers
│   │       └── notifications.js  # User-facing notifications
│   ├── tests/
│   │   ├── components/
│   │   │   └── book-card.test.js
│   │   └── services/
│   │       └── books.service.test.js
│   ├── .env.example              # Frontend API configuration
│   ├── package.json
│   ├── package-lock.json
│   └── app.js                    # Frontend application bootstrap
└── README.md
```

## API Documentation Requirements
- OpenAPI 3.0 specification file (`openapi.yaml`)
- Complete endpoint documentation with request/response schemas
- Error response formats with proper HTTP status codes
- Authentication requirements
- Example requests and responses
- Document pagination, sorting, and filtering for collection endpoints
- Define a stable JSON error shape with `status`, `code`, `message`, and optional field details
- Document authorization rules for every endpoint
- Document CORS origins, rate limits, request-size limits, and timeout behavior
- Keep OpenAPI and implementation synchronized

## Draw.io Architecture Diagram
Create a draw.io diagram showing:
- Database layer (PostgreSQL) with entity relationships
- Backend API layer (Express.js routes/controllers)
- Frontend layer (EJS views + interactive components)
- Data flow arrows showing request/response patterns
- Error handling flow between layers

## Implementation Guidelines

### Database Operations
- Use parameterized queries to prevent SQL injection
- Implement proper connection error handling
- Add retry logic for transient failures
- Log database errors with appropriate context

### API Integration (Axios)
- Implement proper error handling for HTTP requests
- Use try-catch blocks with async/await
- Handle network errors, timeouts, and HTTP error codes
- Implement request/response interceptors for logging
- Add bounded retries only for safe or explicitly idempotent operations
- Use exponential backoff and configurable timeout, retry count, and retry status codes
- Allowlist outbound integration domains and reject unexpected redirects
- Never log authorization headers, API keys, cookies, or sensitive response bodies

### Authentication and Authorization
- Use standardized post-quantum cryptography for new public-key operations: prefer NIST-standardized ML-KEM for key encapsulation and ML-DSA for digital signatures, using a vetted library rather than implementing cryptography manually
- Use hybrid classical/post-quantum key exchange and signatures during migration where protocol and library support is available; document the selected algorithms, compatibility requirements, and cryptographic-agility plan
- Configure TLS with a supported hybrid post-quantum key exchange when the deployment platform and clients support it; never downgrade authentication or transport security silently for unsupported clients
- Do not use post-quantum public-key algorithms as password hashing: hash passwords with bcrypt or an equivalent well-maintained password-hashing algorithm, and migrate to a post-quantum password-hashing algorithm only after selecting a reviewed, production-ready standard
- Require a password minimum of 12 characters unless a documented and reviewed policy says otherwise
- Issue short-lived access JWTs only from trusted server code; validate an explicit signing-algorithm allowlist and verify signature, issuer, audience, and expiry on every protected request
- Limit access-token claims to required values such as `sub`, `iss`, `aud`, `iat`, `exp`, and `jti`; do not include passwords, secrets, or unnecessary personal data
- Keep JWT signing keys in backend-only environment configuration; validate required keys at startup and never send them to a browser or commit them
- Document access-token and refresh-token lifetimes
- Prefer opaque, cryptographically random refresh tokens; store only a SHA-256 hash of each refresh token in PostgreSQL, together with `user_id`, `created_at`, `expires_at`, `revoked_at`, and a token-family identifier
- Rotate refresh tokens transactionally: revoke the presented token and persist its replacement atomically; detect reuse of a revoked token and revoke the affected token family
- Revoke refresh sessions on logout, password changes, account disablement, and other security-sensitive events; use short access-token lifetimes to bound access-token revocation delay
- Store browser refresh tokens in `HttpOnly`, `Secure`, `SameSite=Strict` or `Lax` cookies as appropriate; keep access tokens in memory where practical and never put long-lived bearer tokens in `localStorage`
- Apply CSRF protection to cookie-authenticated state-changing endpoints and configure cookie domain/path narrowly
- Use generic login failures and rate limits; do not reveal whether an email address is registered
- If social login is added, verify the provider identity server-side and associate accounts with the provider's stable user ID; never trust a browser-submitted profile or merge accounts based only on matching email
- Prevent account enumeration in registration, login, and password-reset responses
- Apply authorization checks at the service and route layers
- Use PostgreSQL migrations for the selected canonical `users` schema and refresh-session table; do not apply competing draft table definitions together
- Use a transaction for registration when multiple related rows must be created, and for refresh-token rotation/revocation

### API Abuse Protection
- Add rate limiting to login, registration, password-reset, and external API routes
- Limit request body and upload sizes
- Add CSRF protection when authentication relies on browser cookies
- Implement brute-force protection and token replay protection
- Return generic authentication failures without revealing whether an account exists

### Error Handling Strategy
- Centralized error handling middleware
- Custom error classes for different error types
- Graceful degradation for partial failures
- User-friendly error messages
- Logging with appropriate severity levels

### Project Setup Commands
```bash
# Backend setup
cd backend
npm init -y
npm install express pg axios dotenv cors helmet bcrypt express-validator
npm install express-rate-limit
npm install --save-dev nodemon jest supertest eslint prettier
# If a post-quantum public-key protocol is implemented, also install a vetted
# ML-KEM/ML-DSA implementation and pin/verify its package and native binary versions.

# Frontend setup
cd ../frontend
npm init -y
npm install ejs axios bootstrap
npm install --save-dev nodemon jest eslint prettier

# Environment setup
# backend/.env.example must list database credentials, JWT configuration, CORS origins,
# external API settings, and production-only secrets
# frontend/.env.example must list only public frontend configuration
```

## Quality Standards
- Code must follow ESLint/Prettier standards
- Unit tests for all CRUD operations
- Integration tests for API endpoints
- Database tests must use migrations and isolated PostgreSQL test data
- Test authentication and authorization with a permission matrix for anonymous, user, and unauthorized cross-user access
- Documentation must be kept in sync with implementation
- Follow RESTful API conventions
- Implement proper security practices including HTTPS, helmet middleware, and secure headers
- Require a minimum test coverage threshold for backend services and route handlers
- Add frontend rendering and service tests for critical user flows
- Run a startup smoke test against a clean environment

## Security Inspection
- Run static application security testing (SAST) and review SonarQube/SonarLint findings
- Scan application dependencies and lock files for known vulnerabilities
- Check for secrets, API keys, credentials, private keys, and sensitive data in source code and configuration
- Review authentication, authorization, input validation, SQL parameterization, CORS, and error handling
- Verify secure headers, HTTPS enforcement, cookie settings, JWT handling, and password hashing
- Check third-party integrations for SSRF, insecure redirects, certificate validation, and unsafe retries
- Do not disable TLS certificate validation or accept untrusted certificates without verification
- If HTTPS inspection software intercepts external connections, verify the issuer and configure only the trusted security root explicitly
- Re-run security inspection after dependency upgrades or authentication changes

## Security Testing
- Test authentication and authorization for protected routes, including access-control failures
- Test ML-KEM key encapsulation/decapsulation, ML-DSA signing/verification, key identifiers, algorithm allowlists, and malformed ciphertext/signature inputs
- Test hybrid fallback and migration behavior; confirm unsupported algorithms or mismatched key versions are rejected rather than silently downgraded
- Test that private ML-KEM/ML-DSA keys, JWT signing keys, database credentials, and refresh tokens are never logged or returned to clients
- Test input validation and sanitization for SQL injection, XSS, command injection, and malformed payloads
- Test password handling and JWT expiration, invalid tokens, missing tokens, and incorrect credentials
- Test for sensitive data exposure in API responses, logs, error messages, and browser storage
- Test CORS restrictions and security headers in production-like environments
- Test dependency behavior and vulnerable inputs with the project's unit and integration test framework
- Use non-production credentials and isolated test data for all security tests
- Add regression tests for every confirmed security defect
- Report confirmed findings with severity, affected component, reproduction steps, impact, and remediation

## Environment and Configuration
- Use separate development, test, and production configuration
- Validate required environment variables and types during startup
- Fail startup clearly and non-destructively when required configuration is missing
- Use `NODE_ENV=production` for production settings
- Require HTTPS in production and HTTP only for explicit local development
- Do not commit `.env` files, signing keys, certificates, or private credentials
- Use secret management provided by the deployment environment
- Store post-quantum private keys only in backend/deployment secret management and keep their public components, key IDs, and algorithm names in configuration
- Document required post-quantum settings separately in `backend/.env.example` using placeholders only (for example `PQC_KEM_ALGORITHM`, `PQC_SIGNATURE_ALGORITHM`, `PQC_PRIVATE_KEY_REF`, and `PQC_KEY_ID`)
- Keep database credentials and JWT signing keys in backend-only configuration; frontend configuration must never contain either
- For this repository's frontend server, resolve the backend base URL from `BACKEND_URL` (default `http://localhost:5000`); when `RENDER=true` or `RENDER_SERVICE_ID` is present, prefer `RENDER_BACKEND_URL` and fall back to `BACKEND_URL`
- The frontend listens on `PORT` (default `3000`) and the NewsAPI integration reads `NEWS_API_KEY`; keep these distinct from backend database/JWT secrets
- If browser code needs an API base URL, serve only an intentionally public URL or proxy requests through the frontend; never expose backend secrets through HTML, EJS locals, JavaScript bundles, or API responses
- Document backend settings in `backend/.env.example` using names/placeholders only (for example `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `ACCESS_TOKEN_TTL`, and cookie/CORS settings); document frontend settings separately and never copy real secret values into examples

## Observability
- Use structured application logs
- Include request or correlation IDs in logs and API tracing
- Redact passwords, tokens, cookies, authorization headers, secrets, and personal data
- Add health and readiness endpoints
- Record database and external API latency, error counts, and request outcomes
- Log security-relevant events without exposing sensitive request or response content

## Validation Commands
```bash
# Backend
cd backend
npm run lint
npm test
npm run test:coverage
npm run migrate
npm run migrate:rollback
npm run dev
npm audit

# Frontend
cd ../frontend
npm run lint
npm test
npm run build
npm run dev

# Repository
npx @redocly/cli lint openapi.yaml
```
- Add these scripts to `package.json` rather than relying only on documentation
- Update commands for the chosen frontend framework while preserving equivalent validation

## Usage Instructions
1. Create project structure as defined above
2. Copy `.env.example` to `.env` and configure validated development settings
3. Run `npm install` in both backend and frontend directories
4. Apply database migrations and optional development seed data
5. Start the backend with `npm start` or `npm run dev`
6. Start the frontend and verify the configured API URL
7. Run lint, unit, integration, security, migration, and smoke tests
8. Review OpenAPI output against the running API
9. Complete a clean-install setup on a fresh environment before delivery
10. Access the API at `http://localhost:3000/api` only for local development
11. View API documentation at `/api-docs`

## Implementation Sequence
1. Create the project structure and environment configuration
2. Configure PostgreSQL, migrations, and test database isolation
3. Implement data models, constraints, repositories, and seed data
4. Implement centralized validation and error handling
5. Implement authentication and authorization
6. Implement CRUD routes and external API integration
7. Implement the selected frontend architecture
8. Add unit, integration, frontend, and security tests
9. Generate and validate OpenAPI documentation
10. Run security inspection, dependency audit, and startup smoke test
11. Update README and architecture documentation

## Definition of Done
- Tests, lint checks, migrations, and startup smoke tests pass
- A clean database can migrate forward and roll back successfully
- OpenAPI matches every implemented endpoint and response shape
- Authentication and authorization rules are covered by tests
- No committed secrets, private keys, certificates, or generated environment files
- No unresolved high or critical SonarQube/SonarLint or dependency findings
- README setup instructions work in a clean environment
- Security findings include severity, reproduction, impact, and remediation
- Implementation, API documentation, architecture diagram, and README remain synchronized

## Notes
- This skill is designed for AI LLMs to follow when implementing similar projects
- Include proper commit messages and branch management
- Follow GitHub best practices for pull requests
- Add comprehensive README with setup instructions
