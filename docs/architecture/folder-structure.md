# Folder Structure

## Project Root: d:\gomdon-chiabill

```
d:\gomdon-chiabill\
  ├── backend/              # Node.js/Express backend
  │   ├── package.json
  │   ├── tsconfig.json
  │   ├── vitest.config.ts
  │   ├── src/
  │   │   ├── app.ts
  │   │   ├── server.ts
  │   │   ├── config/
  │   │   │   ├── db.ts
  │   │   │   └── env.ts
  │   │   ├── middlewares/
  │   │   │   └── error.middleware.ts
  │   │   └── modules/
  │   │       └── sessions/
  │   │           ├── session.controller.ts
  │   │           ├── session.controller.ts
  │   │           ├── session.router.ts
  │   │           ├── session.schema.ts
  │   │           ├── session.service.ts
  │   │           └── session.repository.ts
  │   └── tests/
  │       ├── unit/
  │       │   └── billCalculator.test.ts
  │       └── integration/
  │           └── sessions.api.test.ts
  │
  └── frontend/             # React frontend
      ├── package.json
      ├── tsconfig.json
      ├── vite.config.ts
      ├── src/
      │   ├── App.tsx
      │   ├── main.tsx
      │   ├── pages/
      │   │   ├── HomePage.tsx
      │   │   └── SessionPage.tsx
      │   ├── components/
      │   │   └── BillSummary.tsx
      │   ├── api/
      │   │   └── sessions.ts
      │   ├── types/
      │   │   └── session.ts
      │   └── utils/
      │       └── format.ts
      └── tests/
          └── setup.ts
```

## Backend Directory Details

### `backend/src/config/`
- **db.ts**: MySQL connection pool configuration using `mysql2/promise`
- **env.ts**: Environment variables with defaults (port, db config, cors origin)

### `backend/src/middlewares/`
- **error.middleware.ts**: Global error handler that catches AppError and other errors, sends appropriate JSON response with status code

### `backend/src/modules/sessions/`
- **session.repository.ts**: MySQL queries for sessions, items, payments
- **session.service.ts**: Business logic: createSession, listRecentSessions, getSessionDetails, addItem, deleteItem, lockSession, unlockSession, updatePaymentStatus
- **session.controller.ts**: Express request handlers with Zod validation
- **session.schema.ts**: Zod validation schemas (createSession, addItem, lockSession, updatePayment)
- **session.routes.ts**: Router setup with all session-related endpoints

## Frontend Directory Details

### `frontend/src/pages/`
- **HomePage.tsx**: Create new session form, list recent sessions, VIETQR_BANKS constant
- **SessionPage.tsx**: Session detail view, item management, bill summary, payment tracking, host controls

### `frontend/src/components/`
- **BillSummary.tsx**: Bill breakdown table with VietQR code generation

### `frontend/src/api/`
- **sessions.ts**: API client with request function and methods: listRecent, create, getByCode, addItem, deleteItem, lock, unlock, updatePayment

### `frontend/src/types/`
- **session.ts**: Type definitions for OrderSession, OrderItem, ParticipantBill, BillSummaryData, SessionDetailsResponse, SplitMethod, SessionStatus

### `frontend/src/utils/`
- **format.ts**: formatVnd (VND currency formatting), buildVietQrUrl (VietQR code URL generation)

## Directories Not to Modify Directly
- `backend/src/config/db.ts`: Database pool - modify connection settings only through env.ts
- `backend/src/middlewares/error.middleware.ts`: Error handling logic - modify only if changing error response format
- `frontend/src/api/sessions.ts`: API client - modify only to add new endpoints or change request format