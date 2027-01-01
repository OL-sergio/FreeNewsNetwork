# AI LLM Skill: Free News Network

## Overview
This skill defines requirements and implementation guidelines for the Free News Network full-stack web application. The product is an editorial news hub that presents current, popular, most-viewed, and category-based stories through an Express.js backend and a responsive Bootstrap frontend.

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
- API Documentation using OpenAPI/Swagger format
- Error handling middleware for both API and database errors
- Request validation and sanitization using express-validator
- JWT authentication with HTTPS enforcement

### Frontend
- EJS templates for server-side rendering
- HTML/CSS/JavaScript for dynamic UI components
- Axios integration for API calls with proper error handling
- Responsive design using Bootstrap 5 and the project stylesheet in `frontend/public/css/main.css`
- Preserve a clear editorial hierarchy: featured story first, supporting stories in cards, and category navigation that remains easy to scan
- Choose one frontend architecture before implementation: server-rendered EJS views with public JavaScript, or a separate frontend SPA
- Do not maintain parallel implementations of the same view and API integration unless the project explicitly requires both
- Keep frontend components, styles, services, utilities, and tests within a single architectural pattern

### Free News Network Visual Theme
- Use a modern editorial/newsroom aesthetic rather than a generic dashboard or book-library aesthetic
- Use a light canvas (`#f8f9fa` or the existing project equivalent), dark readable body text, white content surfaces, and a restrained red accent for breaking-news or active states
- Use deep navy or charcoal for the masthead and navigation, with strong contrast for links, controls, and headlines
- Use bold, compact headline typography and comfortable body typography; establish a consistent scale for display headlines, section headings, labels, and metadata
- Use generous whitespace, subtle borders, restrained shadows, and consistent card radii; avoid excessive gradients, neon colors, and decorative effects that compete with headlines
- Keep the masthead, search control, category navigation, story cards, badges, loading states, and empty states visually consistent
- Use the existing translucent/blur treatment only as a supporting surface effect; provide an opaque fallback for browsers that do not support `backdrop-filter`
- Make the theme responsive from mobile through desktop, preserve visible keyboard focus, maintain WCAG AA contrast, provide meaningful image alt text, and respect reduced-motion preferences
- Centralize reusable colors, spacing, typography, and radii as CSS custom properties when adding or revising styles

### Data Model
- Define PostgreSQL table names, primary keys, foreign keys, unique constraints, indexes, timestamps, and ownership fields
- Use migrations for every schema change and provide forward and rollback procedures
- Define `articles`, `sources`, `categories`, and optional `users` relationships explicitly
- Store canonical article URLs, source attribution, publication timestamps, images, summaries, and category information
- Prevent duplicate stories by enforcing a suitable canonical URL or source/external-ID constraint
- Document caching, refresh, and soft-deletion behavior, if used, and ensure stale or deleted records are excluded consistently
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
│   │   │   ├── article.model.js   # Article data access and queries
│   │   │   ├── category.model.js  # Category data access and queries
│   │   │   └── user.model.js      # User data access and queries
│   │   ├── routes/
│   │   │   ├── auth.routes.js     # Authentication endpoints
│   │   │   ├── news.routes.js     # News and category endpoints
│   │   │   ├── health.routes.js   # Health and readiness endpoints
│   │   │   └── index.js           # Route registration
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── news.controller.js
│   │   │   └── health.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js       # JWT authentication
│   │   │   ├── error.middleware.js      # Centralized API errors
│   │   │   ├── not-found.middleware.js  # 404 responses
│   │   │   └── validate.middleware.js   # Request validation results
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   └── news-api.service.js      # External news API integration
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   └── news.validator.js
│   │   └── utils/
│   │       ├── api-error.js
│   │       ├── async-handler.js
│   │       ├── logger.js
│   │       └── pagination.js
│   ├── tests/
│   │   ├── integration/
│   │   │   ├── auth.routes.test.js
│   │   │   ├── news.routes.test.js
│   │   │   └── health.routes.test.js
│   │   └── unit/
│   │       ├── auth.service.test.js
│   │       └── news.service.test.js
│   ├── .env.example             # Required environment variable names
│   ├── package.json
│   ├── package-lock.json
│   └── server.js                # Express application entry point
├── frontend/
│   ├── views/
│   │   ├── index.ejs             # Main application page
│   │   ├── news.ejs              # News list and search view
│   │   ├── story-details.ejs     # Selected story view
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
│   │   │   ├── news.js            # News search and list interactions
│   │   │   └── auth.js           # Login and registration interactions
│   │   └── css/
│   │       ├── reset.css
│   │       └── app.css
│   ├── src/
│   │   ├── components/
│   │   │   ├── story-card.js     # Reusable news story card
│   │   │   ├── story-list.js     # Story collection rendering
│   │   │   ├── featured-story.js # Lead story presentation
│   │   │   └── loading-state.js  # Loading and empty-state UI
│   │   ├── services/
│   │   │   ├── api-client.js     # Shared Axios configuration
│   │   │   ├── auth.service.js   # Authentication API calls
│   │   │   └── news.service.js   # News API calls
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
│   │   │   └── story-card.test.js
│   │   └── services/
│   │       └── news.service.test.js
│   ├── .env.example              # Frontend API configuration
│   ├── package.json
│   ├── package-lock.json
│   └── app.js                    # Frontend application bootstrap
└── README.md
```

## News API Documentation Requirements
- OpenAPI 3.0 specification file (`openapi.yaml`)
- Complete endpoint documentation with request/response schemas
- Error response formats with proper HTTP status codes
- Authentication requirements
- Example requests and responses
- Document pagination, sorting, and filtering for collection endpoints
- Define a stable JSON error shape with `status`, `code`, `message`, and optional field details
- Document authorization rules for every protected endpoint
- Document top headlines, popular stories, most-viewed stories, top story, category filtering, pagination, source attribution, and cache freshness
- Document CORS origins, rate limits, request-size limits, and timeout behavior
- Keep OpenAPI and implementation synchronized

## Draw.io Architecture Diagram
Create a draw.io diagram showing:
- Database layer (PostgreSQL) with entity relationships
- Backend API layer (Express.js routes/controllers)
- Frontend layer (EJS views + interactive news components)
- External news provider integration and cache boundary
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
- Use standardized post-quantum cryptography for new public-key operations: prefer NIST-standardized ML-KEM for key encapsulation and ML-DSA for digital signatures, using vetted implementations rather than implementing cryptography manually
- Use hybrid classical/post-quantum key exchange and signatures during migration where protocol and library support is available
- Configure TLS with a supported hybrid post-quantum key exchange when the deployment platform and clients support it; never silently downgrade authentication or transport security
- Do not use post-quantum public-key algorithms for password hashing
- Hash passwords with bcrypt or an equivalent well-maintained password-hashing algorithm
- Require a password minimum of 12 characters unless a documented and reviewed policy says otherwise
- Keep JWT signing and post-quantum private keys in backend-only secret management; never send private keys to the browser
- Use a strong JWT signing algorithm with an explicit allowlist and backend-only, environment-managed signing keys
- Keep browser access tokens in memory where practical; store refresh tokens only in `HttpOnly`, `Secure`, `SameSite=Strict` or `Lax` cookies
- Never place signing keys or long-lived bearer tokens in `localStorage`, `sessionStorage`, HTML, EJS output, or JavaScript bundles
- Document selected algorithms, key identifiers, key rotation, compatibility requirements, and a cryptographic-agility plan
- Document access-token and refresh-token lifetimes
- Rotate refresh tokens and revoke tokens after logout or password changes
- Prevent account enumeration in registration, login, and password-reset responses
- Apply authorization checks at the service and route layers

### API Abuse Protection
- Add rate limiting to login, registration, password-reset, and external API routes
- Limit request body and upload sizes
- Add CSRF protection when authentication relies on browser cookies
- Implement brute-force protection and token replay protection
- Return generic authentication failures without revealing whether an account exists
- Add security headers: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Strict-Transport-Security` in production

### Database Session Management
- Use server-side session storage (e.g. PostgreSQL `refresh_sessions`) rather than client-side-only tokens
- Persist only cryptographic hashes of session tokens; never store raw tokens in the database
- Issue long-lived HttpOnly cookies with `SameSite=Lax` (or `Strict`) and `Secure` flag in production
- Rotate session tokens on every privilege level change (login, logout, password reset) and invalidate all prior tokens under that family
- Automatically clean up expired and revoked sessions via a scheduled task or periodic purge job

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
# Install a vetted ML-KEM/ML-DSA package only when the selected protocol requires
# post-quantum public-key operations; pin and verify native/package integrity.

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
- Verify post-quantum key generation, storage, versioning, rotation, and removal paths
- Audit hybrid TLS and cryptographic compatibility settings for silent downgrade or weak fallback behavior
- Check third-party integrations for SSRF, insecure redirects, certificate validation, and unsafe retries
- Do not disable TLS certificate validation or accept untrusted certificates without verification
- If HTTPS inspection software intercepts external connections, verify the issuer and configure only the trusted security root explicitly
- Re-run security inspection after dependency upgrades or authentication changes

## Security Testing
- Test authentication and authorization for protected routes, including access-control failures
- Test ML-KEM key encapsulation/decapsulation, ML-DSA signing/verification, malformed inputs, key identifiers, and algorithm allowlists when these operations are implemented
- Test supported and unsupported hybrid TLS clients and confirm unsupported algorithms do not silently reduce authentication or transport security
- Test that post-quantum private keys, JWT signing keys, refresh tokens, cookies, and credentials are never exposed to browser code or logs
- Test input validation and sanitization for SQL injection, XSS, command injection, and malformed payloads
- Test password handling and JWT expiration, invalid tokens, missing tokens, and incorrect credentials
- Test cookie-backed sessions for `HttpOnly`, `SameSite`, production `Secure`, server-side revocation on logout, token rotation, and expired-session cleanup
- Test CSRF protection on cookie-authenticated state-changing routes (`POST`, `PUT`, `PATCH`, `DELETE`)
- Test auth rate limiting with repeated login, registration, and password-reset attempts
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
- Store post-quantum private keys only in backend/deployment secret management
- Document post-quantum algorithm names, key IDs, private-key references, and public-key paths in backend configuration using placeholders only
- Expose only public configuration and API endpoints to browser code; never expose backend cryptographic secrets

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
