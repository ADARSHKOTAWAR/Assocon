# ASSOCON Onboarding - Technical Blueprint

This document contains the implementation design, schemas, API contracts, route maps, and development tasks for the ASSOCON Onboarding Module.

---

## 1. MongoDB Collections Specification

These schemas define the database objects in JSON schema format for initialization in MongoDB.

### 1. `users`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "firstName": { "type": "String", "required": true, "trim": true },
  "lastName": { "type": "String", "required": true, "trim": true },
  "email": { "type": "String", "required": true, "unique": true, "lowercase": true },
  "passwordHash": { "type": "String", "required": true },
  "phoneNumber": { "type": "String", "required": true },
  "countryCode": { "type": "String", "required": true },
  "preferredLanguage": { "type": "String", "default": "English" },
  "platformRole": { "type": "String", "enum": ["PlatformAdmin", "User"], "default": "User" },
  "status": { "type": "String", "enum": ["active", "suspended"], "default": "active" },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ email: 1 }` (Unique)

### 2. `associations`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "name": { "type": "String", "required": true, "trim": true },
  "slug": { "type": "String", "required": true, "unique": true, "lowercase": true },
  "logo": { "type": "String", "default": null },
  "legalStructure": { "type": "String", "required": true },
  "establishmentYear": { "type": "String", "required": true },
  "territoryScope": { "type": "String", "required": true },
  "category": { "type": "String", "required": true },
  "officialEmail": { "type": "String", "required": true, "lowercase": true },
  "officialMobile": { "type": "String", "required": true },
  "address": {
    "line1": { "type": "String", "required": true },
    "line2": { "type": "String", "default": "" },
    "city": { "type": "String", "required": true },
    "state": { "type": "String", "required": true },
    "pincode": { "type": "String", "required": true },
    "country": { "type": "String", "required": true }
  },
  "parentFederationId": { "type": "ObjectId", "default": null },
  "status": { "type": "String", "enum": ["pending", "active", "suspended"], "default": "pending" },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ slug: 1 }` (Unique)
  * `{ parentFederationId: 1 }` (Sparse index)

### 3. `onboarding_applications`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "associationId": { "type": "ObjectId", "required": true },
  "creatorId": { "type": "ObjectId", "required": true },
  "applicationId": { "type": "String", "required": true, "unique": true },
  "status": { 
    "type": "String", 
    "enum": ["Draft", "Submitted", "Under Review", "Verification Pending", "Approved", "Rejected", "Suspended", "Expired"], 
    "default": "Draft" 
  },
  "verificationTimeline": [
    {
      "stage": { "type": "String", "required": true },
      "status": { "type": "String", "required": true },
      "updatedBy": { "type": "ObjectId", "required": true },
      "notes": { "type": "String", "default": "" },
      "updatedAt": { "type": "Date", "default": "Date.now" }
    }
  ],
  "governanceScore": { "type": "Number", "default": 0 },
  "signatory": {
    "name": { "type": "String", "required": true },
    "designation": { "type": "String", "required": true },
    "email": { "type": "String", "required": true },
    "mobile": { "type": "String", "required": true },
    "consentCapturedAt": { "type": "Date", "default": "Date.now" }
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ applicationId: 1 }` (Unique)
  * `{ associationId: 1 }`
  * `{ status: 1 }`

### 4. `document_registry`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "applicationId": { "type": "ObjectId", "required": true },
  "documentType": { "type": "String", "required": true },
  "fileUrl": { "type": "String", "required": true },
  "fileName": { "type": "String", "required": true },
  "fileSize": { "type": "Number", "required": true },
  "status": { 
    "type": "String", 
    "enum": ["Uploaded", "Pending Review", "Approved", "Rejected", "Re-upload Required"], 
    "default": "Uploaded" 
  },
  "expiryDate": { "type": "Date", "default": null },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ applicationId: 1 }`
  * `{ applicationId: 1, documentType: 1 }` (Ensures single document slot mapping)

### 5. `association_memberships`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "userId": { "type": "ObjectId", "required": true },
  "associationId": { "type": "ObjectId", "required": true },
  "memberIdNumber": { "type": "String", "required": true },
  "role": { "type": "String", "enum": ["Admin", "Member"], "default": "Member" },
  "designation": { "type": "String", "default": "" },
  "chapterNodeId": { "type": "String", "default": null },
  "status": { "type": "String", "enum": ["pending", "active", "suspended"], "default": "pending" },
  "digitalCard": {
    "cardUrl": { "type": "String", "default": null },
    "qrCodeUrl": { "type": "String", "default": null },
    "issuedAt": { "type": "Date", "default": null }
  },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ associationId: 1, userId: 1 }` (Unique compound index)
  * `{ associationId: 1, memberIdNumber: 1 }` (Unique membership number within association)

### 6. `verification_sessions`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "applicationId": { "type": "ObjectId", "required": true },
  "type": { "type": "String", "enum": ["Virtual", "Physical"], "required": true },
  "scheduledAt": { "type": "Date", "required": true },
  "verifierId": { "type": "ObjectId", "required": true },
  "status": { 
    "type": "String", 
    "enum": ["Waiting Room", "In Progress", "Completed", "Rescheduled", "No Show", "Failed"], 
    "default": "Waiting Room" 
  },
  "recordingUrl": { "type": "String", "default": null },
  "geofenceCheckIn": {
    "lat": { "type": "Number" },
    "lng": { "type": "Number" },
    "timestamp": { "type": "Date" }
  },
  "evidenceUrls": [{ "type": "String" }],
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ applicationId: 1 }`
  * `{ verifierId: 1, scheduledAt: 1 }`

### 7. `invitation_tokens`
* **Schema**:
```json
{
  "_id": "ObjectId",
  "associationId": { "type": "ObjectId", "required": true },
  "membershipId": { "type": "ObjectId", "required": true },
  "token": { "type": "String", "required": true, "unique": true },
  "emailBind": { "type": "String", "required": true },
  "mobileBind": { "type": "String", "required": true },
  "expiryAt": { "type": "Date", "required": true },
  "createdAt": "Date",
  "updatedAt": "Date"
}
```
* **Indexes**:
  * `{ token: 1 }` (Unique)
  * `{ expiryAt: 1 }` (TTL index for auto-deletion of expired tokens)

---

## 2. Entity Relationships Diagram

This diagram displays collection references, join keys, and mapping rules:

```mermaid
erDiagram
    users ||--o{ onboarding_applications : "submits"
    users ||--o{ association_memberships : "has"
    users ||--o{ verification_sessions : "conducts"
    
    associations ||--o{ onboarding_applications : "has"
    associations ||--o{ association_memberships : "contains"
    associations ||--o{ invitation_tokens : "dispatches"
    
    onboarding_applications ||--o{ document_registry : "contains"
    onboarding_applications ||--o{ verification_sessions : "schedules"
    
    association_memberships ||--|| invitation_tokens : "references"
```

---

## 3. REST API Contracts

### 1. Authentication & Signup
* `POST /api/v1/auth/send-otp`
  * **Headers**: `Content-Type: application/json`
  * **Payload**:
    ```json
    {
      "fullName": "Rahul Sharma",
      "mobileNumber": "9876543210",
      "countryCode": "+91",
      "email": "rahul@gmail.com",
      "password": "SecurePassword123!"
    }
    ```
  * **Response (200 OK)**:
    ```json
    {
      "status": "success",
      "sessionId": "session_9832",
      "message": "OTP verification code sent"
    }
    ```

* `POST /api/v1/auth/verify-otp`
  * **Headers**: `Content-Type: application/json`
  * **Payload**:
    ```json
    {
      "mobileNumber": "9876543210",
      "countryCode": "+91",
      "otp": "241876",
      "sessionId": "session_9832"
    }
    ```
  * **Response (200 OK)**:
    ```json
    {
      "status": "success",
      "token": "eyJhbGciOi...",
      "user": {
        "id": "60c72b2f9b1d8b2bad683e2f",
        "email": "rahul@gmail.com",
        "fullName": "Rahul Sharma"
      }
    }
    ```

### 2. Association Onboarding Application
* `POST /api/v1/associations/apply`
  * **Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
  * **Payload**:
    ```json
    {
      "name": "Indian Medical Association",
      "legalStructure": "Society",
      "establishmentYear": "2020",
      "territoryScope": "National",
      "category": "Professional Association",
      "officialEmail": "info@ima-india.org",
      "officialMobile": "9876543210",
      "address": {
        "line1": "IMA House, Indraprastha Marg",
        "city": "New Delhi",
        "state": "Delhi",
        "pincode": "110002",
        "country": "India"
      },
      "signatory": {
        "name": "Dr. Ramesh Kumar",
        "designation": "President",
        "email": "president@ima-india.org",
        "mobile": "9876543210"
      }
    }
    ```
  * **Response (201 Created)**:
    ```json
    {
      "status": "success",
      "applicationId": "ASCO-2025-000124",
      "associationId": "60c72b2f9b1d8b2bad683e3a"
    }
    ```

* `POST /api/v1/documents/upload`
  * **Headers**: `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
  * **Payload**: Multipart fields containing `applicationId`, `documentType`, and the file attachment.
  * **Response (200 OK)**:
    ```json
    {
      "status": "success",
      "fileId": "60c72b2f9b1d8b2bad683e4c",
      "fileUrl": "https://assocon-docs.s3.amazonaws.com/ASCO-2025-000124/registration_certificate.pdf"
    }
    ```

### 3. Member Invitations & Onboarding
* `POST /api/v1/members/bulk-invite`
  * **Headers**: `Authorization: Bearer <token>`, `Content-Type: application/json`
  * **Payload**:
    ```json
    {
      "associationId": "60c72b2f9b1d8b2bad683e3a",
      "membersList": [
        {
          "fullName": "Amit Patel",
          "email": "amit@gmail.com",
          "mobileNumber": "9988776655",
          "role": "Member",
          "designation": "General Member"
        }
      ]
    }
    ```
  * **Response (200 OK)**:
    ```json
    {
      "status": "success",
      "imported": 1,
      "errors": 0
    }
    ```

* `POST /api/v1/members/activate`
  * **Headers**: `Content-Type: application/json`
  * **Payload**:
    ```json
    {
      "token": "AX7K29LM",
      "mobileNumber": "9988776655",
      "otp": "124563",
      "password": "NewSecurePassword123!"
    }
    ```
  * **Response (200 OK)**:
    ```json
    {
      "status": "success",
      "message": "Account activated successfully",
      "token": "eyJhbGciOi..."
    }
    ```

---

## 4. Frontend Route Map (React.js Router)

This route tree configures layouts and access guards for onboarding paths:

```
/ (Root)
│
├── Public Layout (No Auth Guard)
│   ├── /login ──────────────────► Login Page
│   ├── /register ───────────────► Registration Form
│   ├── /verify-otp ─────────────► OTP Input View
│   └── /verify/:memberId ───────► Public QR Verification landing page
│
├── Onboarding Layout (Auth Guard)
│   ├── /onboard/select-entity ──► Selection Grid (Selector)
│   ├── /onboard/apply ──────────► Association Registration wizard
│   ├── /onboard/documents ──────► Document upload grid
│   ├── /onboard/structure ──────► Chapter/Committee setup console
│   ├── /onboard/confirm ────────► Review & Submit data summary
│   ├── /onboard/success ────────► Progress timeline tracking
│   └── /onboard/virtual-verify ─► Live WebRTC video session page
│
└── Dashboard Layout (Auth Guard + Active Membership Guard)
    ├── /a/:slug/dashboard ──────► Home Overview
    ├── /a/:slug/members/invite ─► Bulk CSV uploader & status console
    └── /a/:slug/identity ───────► Digital ID Flipper Card viewer
```

---

## 5. Backend Module Structure (Node.js/Express)

Backend folder layout highlighting onboarding components:

```
api/
├── src/
│   ├── config/
│   │   ├── db.ts                    # Mongoose database client config
│   │   └── s3.ts                    # AWS S3 client integration config
│   │
│   ├── controllers/
│   │   ├── auth.controller.ts       # OTP dispatch, verification, registration
│   │   ├── association.controller.ts# Association registration, updates
│   │   ├── document.controller.ts   # S3 signed url generation, file updates
│   │   ├── member.controller.ts     # Bulk import, invitation dispatch, activation
│   │   └── verification.controller.ts# Schedules sessions, WebRTC join tokens
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts       # Validates JWT tokens
│   │   ├── role.middleware.ts       # Enforces RBAC permissions check
│   │   └── tenant.middleware.ts     # Identifies association slug parameter
│   │
│   ├── models/
│   │   ├── user.model.ts
│   │   ├── association.model.ts
│   │   ├── application.model.ts
│   │   ├── document.model.ts
│   │   ├── membership.model.ts
│   │   ├── verification.model.ts
│   │   └── token.model.ts
│   │
│   ├── routes/
│   │   ├── auth.routes.ts           # /api/v1/auth/*
│   │   ├── association.routes.ts    # /api/v1/associations/*
│   │   ├── member.routes.ts         # /api/v1/members/*
│   │   └── verification.routes.ts   # /api/v1/verification/*
│   │
│   ├── services/
│   │   ├── otp.service.ts           # Interacts with SMS/Email gateways
│   │   ├── s3.service.ts            # Manages uploads to S3 buckets
│   │   └── qr.service.ts            # Generates member QR identity endpoints
│   │
│   ├── app.ts                       # Express setup
│   └── server.ts                    # Service entry point
```

---

## 6. Development Task Breakdown

This list divides the onboarding implementation into 6 sequential phases for engineering execution:

### Phase 1: Authentication & Global Identity Setup
* [ ] Initialize MongoDB database schemas for `users` and `invitation_tokens`.
* [ ] Build OTP generation and dispatch service (email mock/SMS wrapper).
* [ ] Implement `POST /api/v1/auth/send-otp` and `POST /api/v1/auth/verify-otp`.
* [ ] Build JWT signing and login controllers.
* [ ] Create Frontend Login, Signup, and OTP input screens.

### Phase 2: Association Application & File Uploads
* [ ] Implement `associations`, `onboarding_applications`, and `document_registry` models.
* [ ] Build `POST /api/v1/associations/apply` handler.
* [ ] Configure AWS S3 connection and storage parameters.
* [ ] Implement `POST /api/v1/documents/upload` integration.
* [ ] Design Frontend onboarding forms (Basic info, Address, Category, and file upload widgets).

### Phase 3: Structure Configuration & Governance Attestation
* [ ] Implement governance schemas and attestation variables.
* [ ] Design Frontend hierarchy builder page (Chapters, Branch nodes, Committees).
* [ ] Build routing controllers validating signatory declarations.
* [ ] Implement Review & Confirm page displaying full application state outputs.
* [ ] Deploy `POST /api/v1/associations/apply/confirm` submission handler.

### Phase 4: Virtual Verification & Admin Workspace
* [ ] Build verification scheduler logic and DB mapping.
* [ ] Integrate WebRTC session token service.
* [ ] Design frontend Virtual Verification waiting room and video check component.
* [ ] Build Platform Admin dashboard showing pending approvals and documents preview table.
* [ ] Implement `POST /api/v1/platform/applications/:id/approve` action.

### Phase 5: Member Import & Invitation Engines
* [ ] Implement bulk CSV parser middleware on Express backend.
* [ ] Deploy `POST /api/v1/members/bulk-invite` endpoint.
* [ ] Build dynamic link generation engine sending SMS/WhatsApp payloads.
* [ ] Design frontend bulk import console (drag-and-drop CSV, validation grid).
* [ ] Implement invitation tracking dashboard for Association Admins.

### Phase 6: Member Activation & Digital Identity Card
* [ ] Implement `POST /api/v1/members/activate` endpoint validating invitation tokens.
* [ ] Build dynamic membership ID numbering generator.
* [ ] Design frontend member activation landing screens.
* [ ] Build frontend HTML5 Canvas rendering component generating double-sided Digital Cards.
* [ ] Implement public profile route `/verify/:memberId` displaying validation statuses.
