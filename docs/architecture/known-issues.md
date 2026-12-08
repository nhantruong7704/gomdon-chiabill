# Known Issues

## 6.1. Existing Architecture Issues

### Circular Dependency Risk
- `session.service.ts` imports and uses `formatSessionSummary` from `session.schema.ts`
- `session.repository.ts` imports types from `session.schema.ts`
- While not a true circular dependency at runtime, the tight coupling between schema, repository, and service layers could make future refactoring more complex
- **Severity**: Low
- **Status**: Confirmed
- **Evidence**: `backend/src/modules/sessions/session.schema.ts:1-8`, `backend/src/modules/sessions/session.repository.ts:1-3`, `backend/src/modules/sessions/session.service.ts:1-3`

### Host Token Stored in LocalStorage (Frontend Security)
- Host token stored in `localStorage` without encryption or HttpOnly cookie
- Vulnerable to XSS attacks that could steal the token
- **Severity**: Medium
- **Status**: Confirmed
- **Evidence**: `frontend/src/pages/HomePage.tsx:47`, `frontend/src/pages/SessionPage.tsx:21`
- **Suggestion**: Consider using HttpOnly cookie or more secure storage mechanism

### Bank Account Number Stored Unencrypted
- Bank account numbers stored in both frontend state and backend database without encryption
- **Severity**: Low (sensitive but not high-risk like passwords)
- **Status**: Confirmed
- **Evidence**: `backend/src/modules/sessions/session.repository.ts:13`, `frontend/src/pages/HomePage.tsx:36`
- **Suggestion**: Consider encrypting sensitive financial data at rest

## 6.2. Incomplete APIs

### Missing API: Session Deletion
- No endpoint to delete/terminate a session
- No "delete session" functionality in router or controller
- **Severity**: Medium
- **Status**: Not Found
- **Evidence**: `backend/src/modules/sessions/session.routes.ts` - no DELETE route for sessions
- **Suggestion**: Add `DELETE /api/sessions/:code` endpoint

### Missing API: Update Session
- No endpoint to update session properties (title, bank info, shipping/discount) after creation
- **Severity**: Low
- **Status**: Not Found
- **Evidence**: `backend/src/modules/sessions/session.controller.ts` - no update handler
- **Suggestion**: Add PATCH endpoint for session updates

### Missing API: List Items with Pagination
- `listItems` returns all items without pagination support
- For sessions with many items, could be performance issue
- **Severity**: Low
- **Status**: Partially Verified
- **Evidence**: `backend/src/modules/sessions/session.repository.ts:119-125`
- **Suggestion**: Add limit/offset parameters

## 6.3. Module Dependencies

### Tight Coupling: Service ↔ Repository
- `createSessionService()` in `session.service.ts` defaults to `mysqlSessionRepository`
- Repository implementation is hardcoded, making unit testing requires mock repository
- **Severity**: Medium
- **Status**: Confirmed
- **Evidence**: `backend/src/modules/sessions/session.service.ts:36`, `session.repository.ts:80-216`
- **Suggestion**: Use dependency injection or interface for repository

### Session Service Imports Schema Types
- `session.service.ts` imports `CreateSessionInput`, `AddItemInput`, `LockSessionInput` from `session.schema.ts`
- Changes to schema require service updates
- **Severity**: Low
- **Status**: Confirmed
- **Evidence**: `backend/src/modules/sessions/session.service.ts:1-3`, `session.schema.ts:29-32`

## 6.4. Unclear Requirements

### Bank Bin "OTHER" Handling Ambiguity
- Frontend has special case for `bankBin === "OTHER"` where custom BIN is entered
- Behavior when custom BIN is empty or invalid not clearly documented
- **Severity**: Low
- **Status**: Suspected
- **Evidence**: `frontend/src/pages/HomePage.tsx:55-58`, `154-162`
- **Question**: What validation exists for custom BIN format? What happens if empty?

### VietQR URL Generation Edge Cases
- `buildVietQrUrl` in `format.ts` assumes bankBin and bankAccount are valid
- No validation of bank code format or account number format before URL generation
- **Severity**: Low
- **Status**: Suspected
- **Evidence**: `frontend/src/utils/format.ts:8-22`
- **Question**: What happens if bankBin is not in the known VietQR bank codes list?

### Split Method "PROPORTIONAL" Edge Cases
- When all items have same price, proportional split should equal equal split
- Remainder distribution logic in `distributeInteger` needs verification for edge cases
- **Severity**: Low
- **Status**: Partially Verified
- **Evidence**: `backend/src/utils/billCalculator.ts:29-55`, `tests/unit/billCalculator.test.ts:52-74`
- **Question**: Tested with specific values, but edge case of single participant not covered

### No Session Expiration/TTL
- Sessions persist indefinitely in database
- No automatic cleanup of old completed sessions
- **Severity**: Medium
- **Status**: Not Found
- **Evidence**: No TTL or cleanup mechanism in repository or routes
- **Question**: Should sessions be auto-archived after certain period?

## 6.5. Issue Format

| ID | Title | Category | Severity | Status | Description |
|----|-------|----------|----------|--------|-------------|
| AI-01 | Circular Dependency Risk | Architecture | Low | Confirmed | Tight coupling between schema, repository, and service layers |
| AI-02 | Host Token in LocalStorage | Security | Medium | Confirmed | Token stored in browser localStorage without encryption |
| AI-03 | Missing Session Deletion API | API | Medium | Not Found | No endpoint to delete/terminate sessions |
| AI-04 | Bank Account Unencrypted | Data Privacy | Low | Confirmed | Bank account numbers stored without encryption |
| AI-05 | Missing Update Session API | API | Low | Not Found | No PATCH endpoint to update session properties |
| AI-06 | Bank Bin "OTHER" Handling | Usability | Low | Suspected | Empty/invalid custom BIN behavior unclear |
| AI-07 | VietQR URL Edge Cases | Reliability | Low | Suspected | No validation before URL generation |
| AI-08 | No Session Expiration | Maintenance | Medium | Not Found | Sessions persist indefinitely, no auto-cleanup |
| AI-09 | Proportional Split Edge Cases | Correctness | Low | Partially Verified | Edge cases for single participant or equal pricing |
| AI-10 | No Item Pagination | Performance | Low | Partially Verified | listItems returns all items without pagination |

### Questions for Developer

1. **AI-01**: Should we decouple the service layer from direct repository imports? Would an interface/abstract class help?
2. **AI-02**: Is localStorage storage for host token acceptable for this learning project, or should we implement more secure storage?
3. **AI-03**: Should a session deletion endpoint be added? What should happen to associated items and payments?
4. **AI-04**: Should bank account data be encrypted at rest, or is this acceptable for a learning project?
5. **AI-06**: What validation should exist for custom bank BIN codes entered via "OTHER" option?
6. **AI-07**: Should we add a whitelist/blacklist check for VietQR bank codes before generating the URL?
7. **AI-08**: Should sessions be auto-archived after a certain period of inactivity?
8. **AI-09**: Should the proportional split distribution be tested with more edge cases (single participant, very large/small totals)?
9. **AI-10**: Is pagination needed for item lists, or is the current expected usage pattern sufficient?