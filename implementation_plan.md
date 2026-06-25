# ASSOCON - Revised MVP Architecture & Technical Design

This document details the revised architecture for ASSOCON, optimized for a solo developer or small team. We prioritize speed-to-market, low operational complexity, and cost-efficiency while ensuring the codebase remains clean and extensible for future scaling.

---

## 1. MVP Component Classification Matrix

To reduce complexity, we have categorized the original architecture components into three development phases:

| Component | MVP Classification | Description & Simplification Strategy |
| :--- | :---: | :--- |
| **Multi-Tenancy** | **Must Have For MVP** | **Logical Isolation** (shared database, shared collections with `associationId` field) is retained. It is simple to build from scratch and avoids complex future database schema migrations. |
| **Path-Based Routing** | **Must Have For MVP** | Instead of dynamic wildcard subdomains or custom domains, use path-based tenant matching (e.g., `assocon.com/a/:associationSlug`). This removes wildcard DNS, SSL provisioning, and local development routing complications. |
| **In-App & Email Alerts** | **Must Have For MVP** | In-app alerts stored in a standard MongoDB collection. Email notifications integrated directly via a simple transactional email API (e.g., Resend or SendGrid). |
| **Express on PaaS** | **Must Have For MVP** | Deploy the Node/Express backend to a PaaS platform like **Render** or **Railway**. This eliminates the overhead of managing AWS ECS Fargate, ALBs, VPCs, and IAM roles. |
| **Redis** | **Should Have After** | Deferred. For session authentication, use self-contained stateless **JWTs**. In-memory rate-limiting in Express is sufficient for the MVP. |
| **BullMQ Workers** | **Should Have After** | Deferred. Background tasks (e.g., sending emails, generating card data) will run asynchronously in-process using native Node.js async operations, or offloaded to client-side browsers. |
| **Socket.IO** | **Should Have After** | Deferred. Replace WebSocket real-time connections with short-polling or basic UI refreshes upon page load/navigation. |
| **Custom Domains** | **Should Have After** | Deferred. Keep all association tenants scoped to subpaths on the main domain. |
| **FCM Push Alerts** | **Should Have After** | Deferred. Push alerts will be implemented when the native mobile applications are developed. |
| **Federation Module** | **Scale Stage** | Deferred. The platform will only support flat individual **Associations** initially. Nested federations add hierarchy logic that is not needed for the MVP launch. |

---

## 2. Revised MVP Architecture Diagram

The revised design removes Redis, BullMQ workers, and Socket.IO, resulting in a clean, stateless request-response loop:

```mermaid
graph TD
    %% Clients
    Web["React.js Web App (Vercel)"]

    %% Routing & Hosting
    PaaS["PaaS Application Server (Render / Railway)"]

    %% Storage & Mail APIs
    S3["AWS S3 (User Uploads)"]
    Email["Email API (Resend / SendGrid)"]

    %% Database
    Mongo["MongoDB Atlas (Shared Cluster)"]

    %% Communications
    Web -- HTTPS Requests --> PaaS
    PaaS -- Reads/Writes --> Mongo
    PaaS -- Uploads/Fetches --> S3
    PaaS -- Calls API --> Email
```

### Key Streamlining Decisions:
1. **Client-Side Card Rendering**: Digital Membership Cards will be rendered directly in the React frontend using HTML5 Canvas or SVG templates. The user can download the card locally. This eliminates the need for backend PDF generation libraries, Chrome Puppeteer, or worker queues.
2. **Simplified Routing**: Associations are resolved via URL slug (e.g. `/a/ieee-chicago`). The React Router extracts the slug, passes it to the backend, and the backend returns the scoped data.
3. **Stateless Node Instance**: The API is entirely stateless, allowing it to scale horizontally on Render/Railway with a single click.

---

## 3. Simplified Database Schema for MVP

We have removed Federations and stripped unnecessary fields to keep the database footprint minimal.

```mermaid
erDiagram
    ASSOCIATION ||--o{ ASSOCIATION_MEMBERSHIP : "has members"
    USER ||--o{ ASSOCIATION_MEMBERSHIP : "belongs to"
    USER ||--o{ CONNECTION : "connects with"
    
    ASSOCIATION ||--o{ EVENT : "hosts"
    EVENT ||--o{ EVENT_REGISTRATION : "has registrations"
    USER ||--o{ EVENT_REGISTRATION : "registers"
    
    ASSOCIATION ||--o{ OPPORTUNITY : "hosts"
    USER ||--o{ OPPORTUNITY : "creates/applies"
    
    ASSOCIATION ||--o{ POST : "scopes"
    USER ||--o{ POST : "authors"
```

### Schema Definitions

#### 1. User Schema (Global Account)
```typescript
const UserSchema = new Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  profilePicture: { type: String }, // S3 URL
  headline: { type: String },
  bio: { type: String },
  skills: [{ type: String }],
  status: { type: String, enum: ['active', 'suspended'], default: 'active' }
}, { timestamps: true });
```

#### 2. Association Schema
```typescript
const AssociationSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, index: true }, // e.g. "ieee-chicago"
  logo: { type: String },
  description: { type: String },
  settings: {
    primaryColor: { type: String, default: '#0F172A' },
    accentColor: { type: String, default: '#3B82F6' }
  },
  status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' }
}, { timestamps: true });
```

#### 3. AssociationMembership Schema (Scoping User to Tenant)
```typescript
const AssociationMembershipSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  associationId: { type: Schema.Types.ObjectId, ref: 'Association', required: true, index: true },
  memberIdNumber: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['Admin', 'Member'], 
    default: 'Member' 
  },
  status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' },
  joinedAt: { type: Date, default: Date.now }
}, { timestamps: true });

AssociationMembershipSchema.index({ associationId: 1, userId: 1 }, { unique: true });
```

#### 4. Event Schema
```typescript
const EventSchema = new Schema({
  associationId: { type: Schema.Types.ObjectId, ref: 'Association', required: true, index: true },
  creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  coverImage: { type: String },
  location: { type: String, required: true }, // URL or address
  startDateTime: { type: Date, required: true },
  endDateTime: { type: Date, required: true }
}, { timestamps: true });
```

#### 5. Post Schema
```typescript
const PostSchema = new Schema({
  associationId: { type: Schema.Types.ObjectId, ref: 'Association', required: true, index: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  content: { type: String, required: true },
  mediaUrl: { type: String } // Single image upload limit for MVP
}, { timestamps: true });
```

---

## 4. Simplified RBAC (Reduced to 3 Roles for MVP)

To streamline authorization logic, the MVP will utilize three core roles:

1. **Platform Admin**: Superuser managing the global application (creates/suspends associations, reviews approvals).
2. **Association Admin**: Managed on the `AssociationMembership` level. Can edit association metadata, approve new member applications, post announcements, and create events. (Combines Governing Body and Admin into one role).
3. **Association Member**: Base role. Can connect with other members, register for events, create feed posts, and apply to opportunities.

---

## 5. Development Roadmap (6-8 Weeks)

Designed for a solo developer/small team to launch the MVP quickly:

* **Week 1: Base API Setup & Logical Scoping**
  - Initialize express app, JWT auth, and MongoDB models.
  - Implement tenant resolution middleware via `/api/v1/a/:slug` requests.
* **Week 2: Onboarding & Approvals**
  - Build association setup form and admin approval flow.
  - Build member signup and approval workflow (Admin dashboard queue).
* **Week 3: Digital Membership Card & Directory**
  - Implement frontend-only canvas rendering for Digital Cards.
  - Build basic Member Directory with name and skill search.
* **Week 4: Networking & Connections**
  - Build basic connection request system (Send, Accept, Ignore).
  - Create the posts feed (text + single S3 image upload).
* **Week 5: Events & Opportunities**
  - Implement event creation and registration list.
  - Build opportunity listing board and application links.
* **Week 6: Deployment & Launch**
  - Deploy frontend to Vercel, API backend to Render/Railway.
  - Setup transactional emails (SendGrid/Resend) for verification and invite workflows.
  - Run end-to-end user scenario testing.
