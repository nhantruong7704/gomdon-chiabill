# Authentication & Authorization

## Authentication Mechanism

### Host Token System
- **Token type**: Random 16-byte hex string generated during session creation
- **Storage**: 
  - Backend: Stored in `host_token` column of `order_sessions` table
  - Frontend: Stored in `localStorage` under key `gomdon_host_token_{sessionCode}`
- **Purpose**: Authenticates host-only actions (lock, unlock, update payment)

### Login/Registration Flow
- No separate login/register system
- Host authentication is session-based only
- Anyone can create a session (becomes host automatically)
- Host token must be presented for host-protected operations

## Login Flow (Session Creation)
1. User navigates to HomePage
2. Fills form with title, shopName, hostName, bank info
3. Submits → `createMutation.mutate()` calls `sessionsApi.create`
4. Backend `createSessionService` generates `hostToken` via `crypto.randomBytes(16).toString('hex')`
5. Token stored in DB and returned to frontend
6. Frontend stores token: `localStorage.setItem(\`gomdon_host_token_${session.code}\`, hostToken)`
7. User navigates to session page `/s/${session.code}`

## Token Validation

### Backend Validation (`session.service.ts:45-49`)
```typescript
function requireHost(session: SessionRow, hostToken?: string) {
  if (!hostToken || hostToken !== session.host_token) {
    throw new AppError('Chỉ người tạo đơn (Host) mới có quyền thực hiện thao tác này', 403);
  }
}
```

### Validation Steps
1. Check `hostToken` exists (not undefined/null)
2. Compare `hostToken` with `session.host_token` from database
3. If mismatch → 403 Forbidden error

### Frontend Validation
- Token retrieved from localStorage before each host action
- Passed as `x-host-token` header in API requests
- SessionPage stores: `const hostToken = localStorage.getItem(`gomdon_host_token_${code}`) || ''`

## Authorization

### Role-Based Access Control

| Action | Required Role | Header/Check |
|--------|--------------|--------------|
| Create session | Any (becomes host) | None |
| List recent sessions | Any | None |
| Get session details | Any | None (session must exist) |
| Add item | Participant | None (anyone can add before lock) |
| Delete item | Any (before lock) | None |
| Lock session | Host only | `x-host-token` header match |
| Unlock session | Host only | `x-host-token` header match |
| Update payment status | Host only | `x-host-token` header match |
| View bill/QRCB | Any | None |

### Host-Only Operations
Three operations require host token validation:
1. **Lock session** (`POST /api/sessions/:code/lock`)
   - Header: `x-host-token`
   - Backend checks `hostToken !== session.host_token`

2. **Unlock session** (`POST /api/sessions/:code/unlock`)
   - Header: `x-host-token`
   - Backend checks `hostToken !== session.host_token`

3. **Update payment status** (`PATCH /api/sessions/:code/payments/:paymentId`)
   - Header: `x-host-token`
   - Backend checks `hostToken !== session.host_token`

### Non-Host Restrictions
- Adding items to LOCKED session → 400 error
- Non-host trying to lock/unlock/update payment → 403 Forbidden
- Participants can view bill but cannot modify host-controlled settings

## Token Management

### Storage Duration
- Token persists in localStorage until cleared
- Automatically stored when session is created
- Can be removed by clearing localStorage or navigating away

### Token Regeneration
- Token is generated once per session at creation
- Not regenerated on session unlock/relock
- If token is lost, host must recreate session

### Security Considerations
- Token is random hex string (128 bits entropy)
- Stored in browser localStorage (not HttpOnly cookie)
- XSS could potentially steal token
- Token bound to specific session code
- No refresh mechanism - token valid for session lifetime

## Logout & Token Expiration

### Logout
- No explicit logout endpoint
- Clearing localStorage removes tokens:
  ```javascript
  localStorage.removeItem('gomdon_participant_name');
  localStorage.removeItem(`gomdon_host_token_${sessionCode}`);
  ```

### Token Expiration
- No automatic expiration
- Token valid for session lifetime (until session is deleted or completed)
- Session status transitions: OPEN → LOCKED → COMPLETED
- Token remains valid through transitions unless manually cleared

### Session Completion
When session status becomes COMPLETED:
- Host can still unlock to reopen
- Token remains in localStorage
- Participants can still view payment history