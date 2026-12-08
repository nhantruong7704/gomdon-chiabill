# API Integration

## Base URL
All API endpoints are prefixed with `/api/sessions`.

Base URL: `http://localhost:4000/api/sessions` (or configured via `env.corsOrigin`)

## HTTP Client
Frontend uses custom `request` function (`frontend/src/api/sessions.ts:9-27`) built on Fetch API.

```typescript
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Có lỗi xảy ra');
  }
  return data as T;
}
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/sessions` | List recent sessions |
| `POST` | `/api/sessions` | Create new session |
| `GET` | `/api/sessions/:code` | Get session details by code |
| `POST` | `/api/sessions/:code/items` | Add item to session |
| `DELETE` | `/api/sessions/:code/items/:itemId` | Delete item from session |
| `POST` | `/api/sessions/:code/lock` | Lock session and calculate bill |
| `POST` | `/api/sessions/:code/unlock` | Unlock session |
| `PATCH` | `/api/sessions/:code/payments/:paymentId` | Update payment status |

## Request Methods

### GET List Recent
- No parameters
- Returns: `{ sessions: OrderSession[] }`

### POST Create
- Request body: `{title, shopName, hostName, bankBin?, bankAccount?}`
- Returns: `{ session: OrderSession, hostToken: string }`

### GET By Code
- URL param: `code` (session code)
- Returns: `SessionDetailsResponse`

### POST Add Item
- URL param: `code` (session code)
- Request body: `{participantName, itemName, note?, unitPrice, quantity}`
- Returns: `{ id: number }`

### DELETE Delete Item
- URL params: `code`, `itemId`
- Returns: 204 No Content

### POST Lock
- URL param: `code` (session code)
- Headers: `x-host-token` (required for host auth)
- Request body: `{shippingFee, discountAmount, splitMethod}`
- Returns: `SessionDetailsResponse`

### POST Unlock
- URL param: `code` (session code)
- Headers: `x-host-token` (required for host auth)
- Returns: `SessionDetailsResponse`

### PATCH Update Payment
- URL params: `code`, `paymentId`
- Headers: `x-host-token` (required for host auth)
- Request body: `{isPaid: boolean}`
- Returns: `SessionDetailsResponse`

## Request/Response Examples

### Create Session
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

Response (201):
```json
{
  "session": {
    "id": "1",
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
    "createdAt": "2026-12-07T..."
  },
  "hostToken": "a1b2c3d4e5f6..."
}
```

### Get Session Details
```
GET /api/sessions/VCB
```

Response (200):
```json
{
  "session": {
    "id": "1",
    "code": "VCB",
    "title": "Trà sữa chiều thứ 6",
    "shopName": "Phúc Long",
    "hostName": "Minh",
    "bankBin": "VCB",
    "bankAccount": "970436",
    "status": "OPEN",
    "shippingFee": 20000,
    "discountAmount": 10000,
    "splitMethod": "EQUAL",
    "createdAt": "2026-12-07T..."
  },
  "items": [
    {
      "id": 1,
      "participantName": "An",
      "itemName": "Trà sữa ô long",
      "note": null,
      "unitPrice": 50000,
      "quantity": 1,
      "createdAt": "2026-12-07T..."
    }
  ],
  "billSummary": {
    "totalSubtotal": 50000,
    "shippingFee": 20000,
    "discountAmount": 10000,
    "grandTotal": 60000,
    "participants": [
      { "participantName": "An", "subtotal": 50000, "shareFee": 20000, "shareDiscount": 10000, "finalAmount": 60000 }
    ]
  },
  "payments": [
    {
      "id": 1,
      "participantName": "An",
      "subtotal": 50000,
      "shareFee": 20000,
      "shareDiscount": 10000,
      "finalAmount": 60000,
      "isPaid": false,
      "paidAt": null
    }
  ]
}
```

### Lock Session
```
POST /api/sessions/VCB/lock
x-host-token: a1b2c3d4e5f6...
Content-Type: application/json

{
  "shippingFee": 20000,
  "discountAmount": 10000,
  "splitMethod": "EQUAL"
}
```

Response (200):
```json
{
  "session": { ... locked session ... },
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

### Update Payment Status
```
PATCH /api/sessions/VCB/payments/1
x-host-token: a1b2c3d4e5f6...
Content-Type: application/json

{
  "isPaid": true
}
```

Response (200):
```json
{
  "session": { ... },
  "items": [ ... ],
  "billSummary": { ... },
  "payments": [
    { "id": 1, "participantName": "An", "subtotal": 50000, "shareFee": 10000, "shareDiscount": 5000, "finalAmount": 55000, "isPaid": true, "paidAt": "2026-12-07T..." },
    ...
  ]
}
```

## Authentication Headers

### Host Token
- Passed via `x-host-token` header
- Generated by backend during session creation
- Stored in frontend localStorage: `localStorage.setItem(\`gomdon_host_token_${session.code}\`, hostToken)`
- Required for: lock, unlock, updatePayment operations
- Validated in service: `requireHost(session, hostToken)` checks `hostToken !== session.host_token`

### Public Endpoints (no auth required)
- `GET /api/sessions` - list recent
- `GET /api/sessions/:code` - get by code (no auth check, but session must exist)

## Error Handling

### HTTP Status Codes
- **200**: Success (get, lock, unlock, updatePayment)
- **201**: Created (create session, add item)
- **204**: No Content (delete item)
- **400**: Bad request (validation failed, session locked, cannot add items after lock)
- **403**: Forbidden (non-host trying to perform host-only action)
- **404**: Not found (session not found, payment not found)
- **500**: Internal server error

### Error Response Format
```json
{
  "error": "Human-readable error message"
}
```

### Common Error Scenarios
1. **Validation error** (400): Zod schema validation fails on request body
2. **Non-host access** (403): Missing or invalid `x-host-token` header, or token doesn't match session's host_token
3. **Session not found** (404): Session code doesn't exist in database
4. **Cannot add items** (400): Trying to add items to a LOCKED session
5. **Cannot lock empty session** (400): Trying to lock session with no items
6. **Session already locked** (400): Trying to lock an already LOCKED session
7. **Cannot unlock** (403): Non-host trying to unlock

## API Integration Dependencies

### Frontend Dependencies
- `@tanstack/react-query` - data fetching, caching, mutations
- `lucide-react` - icons for UI
- `react-router-dom` - navigation between pages
- `axios` - not used; custom fetch-based client

### Backend Dependencies
- `express` - HTTP framework
- `mysql2` - database driver
- `zod` - input validation
- `cors` - CORS middleware
- `helmet` - security headers
- `morgan` - HTTP request logging

### External Services
- **VietQR API**: `https://img.vietqr.io/image/{bankBin}-{account}-compact2.png?{params}`
  - Used to generate QR code images for payment collection
  - No authentication required
  - Returns PNG image
  - Bank codes: VCB, MB, TCB, ICB, BIDV, ACB, VBA, TPB, VPB, STB, VIB, MSB, HDB, OCB, SHBVN, CAKE, TIMO