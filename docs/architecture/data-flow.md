# Data Flow

## Frontend to Backend

### Create Session Flow
1. User fills form on HomePage and submits
2. `handleSubmit` in `HomePage.tsx:52` validates required fields
3. `createMutation.mutate()` (`HomePage.tsx:60`) calls `sessionsApi.create` (`frontend/src/api/sessions.ts:38-42`)
4. API sends POST `/api/sessions` with JSON body: `{title, shopName, hostName, bankBin, bankAccount}`
5. Backend validates with Zod schema (`session.controller.ts:16`)
6. `createSessionService` (`session.service.ts:52`) creates session in DB, generates hostToken
7. Response returns `{session, hostToken}`
8. Frontend stores hostToken in localStorage (`HomePage.tsx:47`)
9. Navigate to session page: `/s/${session.code}` (`HomePage.tsx:48`)

### List Recent Sessions Flow
1. HomePage mounts, `useQuery` fetches `["sessions"]` (`HomePage.tsx:38-41`)
2. Calls `sessionsApi.listRecent` (`frontend/src/api/sessions.ts:30`)
3. GET `/api/sessions` returns recent sessions
4. Displayed in list with status badge

### Get Session Details Flow
1. SessionPage mounts with code param
2. `useQuery` fetches `['session', code]` (`SessionPage.tsx:38-41`)
3. `enabled: Boolean(code)` - only fetches when code exists
4. Calls `sessionsApi.getByCode(code)` (`frontend/src/api/sessions.ts:44-45`)
5. GET `/api/sessions/:code` returns session details with items and bill summary
6. Data displayed: session info, items list, bill breakdown, payments

### Add Item Flow
1. SessionPage user fills item form and submits `handleAddItem` (`SessionPage.tsx:85`)
2. Validates participantName and itemName
3. `addItemMutation.mutate()` calls `sessionsApi.addItem(code, payload)` (`frontend/src/api/sessions.ts:47-60`)
4. POST `/api/sessions/:code/items` with JSON body
5. Backend validates and adds item, returns `{id}`
6. Frontend refetches session data via queryClient

### Lock Session Flow
1. Host on SessionPage adjusts shipping/discount/split method
2. Clicks "Chốt đơn & Chia bill" → `lockMutation.mutate()` (`SessionPage.tsx:304`)
3. Calls `sessionsApi.lock(code, hostToken, input)` (`frontend/src/api/sessions.ts:67-80`)
4. POST `/api/sessions/:code/lock` with headers `x-host-token` and JSON body
5. Backend validates host token, calculates bill, locks session, saves payments
6. Response returns updated session with payments and bill summary
7. Frontend refetches data

### Update Payment Flow
1. In BillSummary, user clicks "Đã trả" / "Chưa trả" on payment row
2. Calls `paymentMutation.mutate({paymentId, isPaid})` (`SessionPage.tsx:80-83`)
3. PATCH `/api/sessions/:code/payments/:paymentId` with header `x-host-token` and `{isPaid}`
4. Backend updates payment status, returns updated session
5. Frontend refetches data

## Backend to Database

### Session Creation
```sql
INSERT INTO order_sessions (id, code, title, shop_name, host_name, host_token, bank_bin, bank_account)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
```

### List Recent Sessions
```sql
SELECT id, code, title, shop_name, host_name, status,
       shipping_fee, discount_amount, split_method, created_at, updated_at
FROM order_sessions
ORDER BY created_at DESC LIMIT ?
```

### Find Session by Code
```sql
SELECT * FROM order_sessions WHERE code = ? LIMIT 1
```

### List Items for Session
```sql
SELECT * FROM order_items WHERE session_id = ? ORDER BY created_at ASC, id ASC
```

### Add Item
```sql
INSERT INTO order_items (session_id, participant_name, item_name, note, unit_price, quantity)
VALUES (?, ?, ?, ?, ?, ?)
```

### Lock Session (transaction)
1. UPDATE order_sessions SET status='LOCKED', shipping_fee=..., discount_amount=..., split_method=... WHERE id=?
2. DELETE FROM session_payments WHERE session_id=?
3. INSERT INTO session_payments (session_id, participant_name, subtotal, share_fee, share_discount, final_amount, is_paid)
   VALUES (?, ?, ?, ?, ?, ?, 0) for each participant

### Unlock Session (transaction)
1. UPDATE order_sessions SET status='OPEN' WHERE id=?
2. DELETE FROM session_payments WHERE session_id=?

### Update Payment Status
```sql
UPDATE session_payments
SET is_paid = ?, paid_at = IF(? = 1, CURRENT_TIMESTAMP, NULL)
WHERE id = ? AND session_id = ?
```

## Frontend to Backend Data Transformations

### Create Session Payload
```typescript
// Frontend sends:
{
  title: string,
  shopName: string,
  hostName: string,
  bankBin?: string,      // from select or "OTHER" + custom input
  bankAccount?: string   // account number
}

// Backend expects (after Zod parsing):
title: string,        // trimmed, min 1, max 150
shopName: string,     // trimmed, min 1, max 150
hostName: string,     // trimmed, min 1, max 100
bankBin?: string,     // trimmed, max 20, optional, can be null
bankAccount?: string  // trimmed, max 50, optional, can be null
```

### Bank Bin Handling
- If bankBin === "OTHER": use customBankBin value (trimmed, whitespace removed)
- Otherwise: use selected bank code directly
- Both can be null/undefined if not provided

### Session Details Response Transformation
Backend → Frontend via `formatSessionSummary` (`session.repository.ts:19-34`):
- Maps DB snake_case to camelCase: shop_name → shopName, host_name → hostName
- Converts string numbers to proper types: shipping_fee → Number, discount_amount → Number
- Maps status from DB to SessionStatus: 'OPEN' | 'LOCKED' | 'COMPLETED'

### Bill Calculation Flow
1. Frontend sends items to backend via `getSessionDetails` or `lockSession`
2. Backend `calculateBill` (`billCalculator.ts:60-120`) processes:
   - Group items by participant name
   - Calculate subtotal per participant
   - Distribute shipping fee and discount (equal or proportional)
   - Compute finalAmount = subtotal + shareFee - shareDiscount
   - Ensure no negative final amounts
3. Result returned to frontend as `billSummary` and `payments`

## Request/Response Examples

### Create Session Request
```
POST /api/sessions
Content-Type: application/json

{
  "title": "Trà sữa chiều thứ 6",
  "shopName": "Phúc Long",
  "hostName": "Minh",
  "bankBin": "VCB",
  "bankAccount": "970436"
}
```

### Create Session Response
```json
{
  "session": {
    "id": "uuid",
    "code": "VCB",
    "title": "Trà sữa chiều thứ 6",
    "shopName": "Phúc Long",
    "hostName": "Minh",
    "bankBin": "VCB",
    "bankAccount": "970436",
    "status": "OPEN",
    "shippingFee": 0,
    "discountAmount": 0,
    "splitMethod": "EQUAL",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "hostToken": "hex_string"
}
```

### Lock Session Request
```
POST /api/sessions/:code/lock
x-host-token: hex_string
Content-Type: application/json

{
  "shippingFee": 20000,
  "discountAmount": 10000,
  "splitMethod": "EQUAL"
}
```

### Lock Session Response
```json
{
  "session": { ... },
  "items": [ ... ],
  "billSummary": {
    "totalSubtotal": 150000,
    "shippingFee": 20000,
    "discountAmount": 10000,
    "grandTotal": 165000,
    "participants": [
      { "participantName": "An", "subtotal": 50000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 55000 },
      { "participantName": "Bình", "subtotal": 45000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 50000 },
      { "participantName": "Chi", "subtotal": 60000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 65000 }
    ]
  },
  "payments": [
    { "id": 1, "participantName": "An", "subtotal": 50000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 55000, "isPaid": false, "paidAt": null },
    { "id": 2, "participantName": "Bình", "subtotal": 45000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 50000, "isPaid": false, "paidAt": null },
    { "id": 3, "participantName": "Chi", "subtotal": 60000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 65000, "isPaid": false, "paidAt": null }
  ]
}
```

## Error Handling

### Frontend
- TanStack ReactQuery error boundaries display error messages
- `HomePage`: Shows error from `createMutation.error` (`HomePage.tsx:178-182`)
- `SessionPage`: Shows error from query or "Không tìm thấy phiên gom đơn" (`SessionPage.tsx:111`)

### Backend
- Global error middleware (`error.middleware.ts`)
- Zod validation errors thrown as AppError with statusCode
- 400: Bad request (validation failed, session locked, items already exist)
- 403: Forbidden (non-host trying to lock)
- 404: Not found (session not found, payment not found)
- 500: Internal server error

### API Error Response Format
```json
{
  "error": "Error message description"
}
```