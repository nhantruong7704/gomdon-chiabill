# System Architecture

## Architecture Style
Model-View-Controller (MVC) pattern with Express.js backend and React frontend. The backend follows a service/repository pattern with Zod validation.

## System Components

### Frontend
- **HomePage** (`frontend/src/pages/HomePage.tsx`): Landing page with form to create new sessions and list recent sessions
- **SessionPage** (`frontend/src/pages/SessionPage.tsx`): Detailed view for a specific session with item management, bill summary, and payment tracking
- **App** (`frontend/src/App.tsx`): Root component with React Query provider and routing
- **BillSummary** (`frontend/src/components/BillSummary.tsx`): Component displaying bill breakdown with VietQR codes

### Backend
- **Express App** (`backend/src/app.ts`): Main application with middleware (helmet, CORS, morgan, error handler)
- **Session Router** (`backend/src/modules/sessions/session.routes.ts`): RESTful routes for session management
- **Session Controller** (`backend/src/modules/sessions/session.controller.ts`): Request handlers with Zod schema validation
- **Session Service** (`backend/src/modules/sessions/session.service.ts`): Business logic for session lifecycle
- **Session Repository** (`backend/src/modules/sessions/session.repository.ts`): Database operations via MySQL connection pool
- **Session Schema** (`backend/src/modules/sessions/session.schema.ts`): Zod validation schemas for create, add item, lock, update payment

### Database
- MySQL with three tables:
  - `order_sessions`: Session metadata (code, host, bank info, status)
  - `order_items`: Individual items added by participants
  - `session_payments`: Payment records per participant per session

## Layer Responsibilities

### Presentation Layer (Frontend)
- UI components and page rendering
- Form handling and user interactions
- State management with React Query
- VietQR URL generation and display

### Business Logic Layer (Backend Service)
- Session creation and validation
- Bill calculation with shipping/discount distribution
- Split method logic (EQUAL/PROPORTIONAL)
- Session lifecycle management (lock/unlock)
- Payment status tracking

### Data Access Layer (Backend Repository)
- MySQL database operations
- Connection pooling and transaction management
- CRUD operations for sessions, items, payments

## Module Dependencies

```
frontend
  └─ depends on: backend API (sessionsApi)
    └─ useQuery: listRecent, getByCode
    └─ useMutation: create, addItem, lock, unlock, updatePayment

backend
  └─ depends on: mysql2 (database driver)
    └─ pool connection, query execution

backend/modules/sessions
  └─ depends on: backend/utils/billCalculator.js
    └─ calculateBill function
  └─ depends on: backend/utils/appError.js
    └─ AppError class
  └─ depends on: backend/src/config/db.js
    └─ mysql connection pool
  └─ depends on: backend/src/config/env.js
    └─ environment configuration
```

## Design Patterns
- **Repository Pattern**: Abstracts database operations behind `SessionRepository` interface
- **Service Pattern**: Business logic encapsulated in `createSessionService`
- **Zod Validation**: Schema-based input validation at controller layer
- **Middleware Pattern**: Express middleware for error handling, CORS, security headers

## Component Communication

### Frontend → Backend
- REST API calls via `fetch` with JSON body
- Headers: `Content-Type: application/json`, `x-host-token` for host authentication
- TanStack React Query for data fetching and mutations

### Backend → Database
- MySQL queries via `mysql2/promise`
- Prepared statements with parameterized queries
- Transaction support for critical operations (lockAndSavePayments)

### Backend → External Services
- VietQR API: `https://img.vietqr.io/image/{bankBin}-{account}-compact2.png?{params}`
- No other third-party services