# ASSOCON Onboarding - GitHub Epics, Stories & Tasks

This document contains the Agile work breakdown structure (Epics $\rightarrow$ Stories $\rightarrow$ Tasks) for implementing the ASSOCON Onboarding Module. Tasks are categorized by their engineering domains: **[DB]** Database, **[BE]** Backend, **[FE]** Frontend, **[DevOps]** Infrastructure, and **[Test]** Quality Assurance.

---

```
Ecosystem Onboarding Map:
Epic 1: Authentication & Identity
  ├── Story 1.1: OTP Authentication
  └── Story 1.2: Session Security
Epic 2: Association Application
  ├── Story 2.1: Info Form Wizard
  └── Story 2.2: S3 Document Vault
Epic 3: Auditing & Approvals
  ├── Story 3.1: Admin Queue
  └── Story 3.2: WebRTC Video Call
Epic 4: Member Import Engine
  ├── Story 4.1: Async CSV Imports
  └── Story 4.2: Token Notification Dispatch
Epic 5: Identity & Verification
  ├── Story 5.1: Canvas Card Renderer
  └── Story 5.2: Public QR Audit
```

---

## Epic 1: Global Authentication & Identity Verification
Manage global user creation, multi-factor contact verification, and session token allocation.

### Story 1.1: Dual-OTP Mobile and Email Verification System
As a Guest, I want to verify both my mobile number and email address via OTP during registration, so that my account credentials are validated before entering the onboarding flow.

* **Tasks**:
  * [DB] Initialize `users` collection in MongoDB with a unique index on `email` and an `unverified` status.
  * [BE] Implement `POST /api/v1/auth/send-otp` creating a hashed OTP token in `invitation_tokens` and dispatching mock SMS/Email payloads.
  * [BE] Implement `POST /api/v1/auth/verify-otp` to validate OTP inputs, update user status to `active`, and enforce a rate limit of 5 failed attempts per session.
  * [FE] Build the Signup registration form with inputs for Name, Email, Mobile, Country, and Password with inline regex validation.
  * [FE] Design the 6-digit OTP verification grid component featuring a 3-minute countdown timer and a 30-second resend cooldown trigger.
  * [Test] Write unit tests asserting that submission of an expired OTP code (past 3 minutes) returns a `400 Bad Request` validation error.

### Story 1.2: Stateless Session Authorization
As a User, I want my active session to use stateless tokens, so that I can make secure authenticated requests to protected endpoints.

* **Tasks**:
  * [BE] Implement JWT creation using `HS256` containing `id`, `email`, and `platformRole` parameters.
  * [BE] Create the `authMiddleware` validation handler protecting downstream API calls.
  * [FE] Set up the React `AuthContext` provider to store and automatically inject bearer tokens into Axios headers.
  * [FE] Configure routing guards (`GuestGuard` and `AuthGuard`) inside React Router.
  * [Test] Write integration tests validating that requests lacking authorization headers return `401 Unauthorized`.

---

## Epic 2: Association Application & Private File Storage
Provide association registration forms, tax validity checks, and document vault uploads.

### Story 2.1: Association Onboarding Form Wizard
As an Association Admin, I want to fill in my organization's details, category tags, and signatory declarations, so that I can submit my onboarding application.

* **Tasks**:
  * [DB] Initialize `associations` and `onboarding_applications` collections with compound indexes.
  * [BE] Implement `POST /api/v1/associations/apply` saving data to `onboarding_applications` and returning a unique Application ID (`ASCO-2025-XXXXXX`).
  * [FE] Design the 3-step onboarding form layout (Basic details, Territory geography, and Sector category mappings).
  * [FE] Implement an Axios-driven debounced listener on the requested slug input to validate availability against the database in real-time.
  * [Test] Write validation unit tests verifying that Date of Registration cannot be set to a future date.

### Story 2.2: Pre-Signed S3 Document Upload Pipeline
As an Association Admin, I want to securely upload my legal corporate certificates directly to private storage, so that I can verify my registration credentials.

* **Tasks**:
  * [DB] Initialize the `document_registry` collection with a unique compound index on `{ applicationId: 1, documentType: 1 }`.
  * [DevOps] Provision a private S3 bucket on AWS and configure IAM policy rules restricting public access.
  * [BE] Implement `POST /api/v1/documents/presign` to generate secure pre-signed S3 upload URLs constrained to specific mime-types (PDF, JPG, PNG).
  * [BE] Implement `POST /api/v1/documents/confirm` to record successful file keys to the `document_registry` collection.
  * [FE] Build the document upload grid UI showing file loaders, error states for files over 10MB, and upload confirmations.
  * [Test] Write security tests verifying that direct public HTTP GET requests to files stored in the private S3 bucket return `403 Forbidden`.

---

## Epic 3: Verification Audits & Approvals
Audit applications, schedule WebRTC video verification sessions, and verify compliance.

### Story 3.1: Verification Officers Queue Dashboard
As a Platform Admin, I want to view a list of pending applications, so that I can audit documents and coordinate verification approvals.

* **Tasks**:
  * [DB] Create a compound query index `{ status: 1, createdAt: -1 }` on `onboarding_applications`.
  * [BE] Implement `GET /api/v1/platform/applications` returning a paginated list of pending applications.
  * [BE] Create a secure document download endpoint generating temporary S3 pre-signed download URLs for verification officers.
  * [FE] Build the Platform Admin portal displaying the list of applications, document previews, and compliance review selectors.
  * [Test] Write unit tests asserting that requests to platform endpoints by users with the `User` role return `403 Forbidden`.

### Story 3.2: Live WebRTC Verification Session
As a Verification Officer, I want to conduct a secure live video call with the Association Admin, so that I can verify original legal documents.

* **Tasks**:
  * [DB] Initialize the `verification_sessions` collection.
  * [BE] Implement WebRTC authentication token generators and session status transitions.
  * [FE] Build the Virtual Verification page showing wait-times and camera/mic diagnostics tools.
  * [FE] Integrate the live WebRTC video viewport component with consent check overlays.
  * [Test] Run network tests validating media traffic failover to TURN/STUN servers behind restricted firewalls.

---

## Epic 4: Bulk Member Import & Notification Dispatch
Enable admins to import member rosters, track invitation statuses, and notify invitees.

### Story 4.1: Asynchronous Member CSV Import Job
As an Association Admin, I want to upload a CSV member list, so that I can onboard my roster in the background without timeout failures.

* **Tasks**:
  * [DB] Initialize the `import_jobs` collection.
  * [BE] Build an asynchronous CSV parsing engine handling up to 10,000 rows.
  * [BE] Implement `POST /api/v1/members/bulk-invite` saving the job details and returning `202 Accepted` immediately.
  * [FE] Design the bulk import console with a file drag-and-drop zone and import job progress loaders.
  * [Test] Write load tests tracking memory usage during the parsing of 10,000 member rows.

### Story 4.2: Secure Token-Bound Member Invitations
As an Invited Member, I want to receive an invitation link on my email or mobile, so that I can securely activate my membership.

* **Tasks**:
  * [DB] Create the `invitation_tokens` collection with a TTL index on `expiryAt` for auto-deletion.
  * [BE] Implement token generation logic binding generated keys to the user's specific email and mobile.
  * [BE] Integrate SMS, Email, and WhatsApp notification dispatch services.
  * [FE] Build the Member onboarding registration and mobile/email validation landing page.
  * [Test] Verify that attempting to register an invitation link with a mobile number other than the one bound to the token returns `400 Bad Request`.

---

## Epic 5: Member Digital Identity & Verification
Renders digital business cards and handles public QR scans.

### Story 5.1: HTML5 Canvas Digital Card Generator
As a Member, I want my dashboard to display a double-sided Digital Membership Card, so that I can download and share my verified credentials.

* **Tasks**:
  * [BE] Implement `GET /api/v1/associations/:id/members/:userId/card` generating a cryptographically signed QR verification URL.
  * [FE] Build the React canvas rendering script styling card credentials (Name, Logo, QR Code, verified badges) dynamically.
  * [FE] Design the interactive flip card component with 3D rotate animations.
  * [Test] Validate scan accuracy of the generated canvas QR code targets on mobile screens.

### Story 5.2: Public QR Verification Link
As a Visitor, I want to scan a member's QR card, so that I can check their active verification status on a public landing page.

* **Tasks**:
  * [BE] Implement `GET /api/v1/verify/:memberId` verifying the URL signature hash parameter.
  * [FE] Build the mobile-first public verification profile screen.
  * [Test] Write unit tests asserting that tampered signature parameters in QR links return an "Invalid Verification" warning.
