# Database Design

## Database Engine
- **MySQL** 8.x via `mysql2/promise` package
- Connection pool configured in `backend/src/config/db.ts`
- Connection limits: 10 concurrent, queue limit 0 (unlimited wait)

## Tables

### 1. `order_sessions`
Session metadata table.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | UUID (CHAR(36)) | PRIMARY KEY | Unique session identifier |
| `code` | VARCHAR(6) | UNIQUE | Short alphanumeric code for URL (e.g., "VCB") |
| `title` | VARCHAR(150) | NOT NULL | Session title/description |
| `shop_name` | VARCHAR(150) | NOT NULL | Vendor/shop name |
| `host_name` | VARCHAR(100) | NOT NULL | Name of the session creator (host) |
| `host_token` | VARCHAR(32) | NOT NULL, UNIQUE | Token for host authentication |
| `bank_bin` | VARCHAR(20) | NULLABLE | Bank identifier code (VietQR) |
| `bank_account` | VARCHAR(50) | NULLABLE | Bank account number for VietQR |
| `status` | ENUM('OPEN','LOCKED','COMPLETED') | DEFAULT 'OPEN' | Session lifecycle state |
| `shipping_fee` | VARCHAR(255) | NOT NULL | Shipping fee amount as string |
| `discount_amount` | VARCHAR(255) | NOT NULL | Discount/voucher amount as string |
| `split_method` | ENUM('EQUAL','PROPORTIONAL') | DEFAULT 'EQUAL' | Bill splitting method |
| `created_at` | DATETIME | NOT NULL | Creation timestamp |
| `updated_at` | DATETIME | NOT NULL | Last update timestamp |

**Indexes**: PRIMARY KEY on `id`, UNIQUE on `code`

---

### 2. `order_items`
Individual items added by participants to a session.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | INT | AUTO_INCREMENT, PRIMARY KEY | Unique item identifier |
| `session_id` | CHAR(36) | FOREIGN KEY → order_sessions(id) | Referencing session |
| `participant_name` | VARCHAR(100) | NOT NULL | Name of the person who added the item |
| `item_name` | VARCHAR(200) | NOT NULL | Name of the item/dish |
| `note` | VARCHAR(255) | NULLABLE | Optional note/preference |
| `unit_price` | VARCHAR(255) | NOT NULL | Price per unit as string |
| `quantity` | INT | NOT NULL, DEFAULT 1 | Number of units |
| `created_at` | DATETIME | NOT NULL | Creation timestamp |

**Indexes**: INDEX on `session_id` for session-based queries

---

### 3. `session_payments`
Payment records tracking per-participant payments per session.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | INT | AUTO_INCREMENT, PRIMARY KEY | Unique payment record identifier |
| `session_id` | CHAR(36) | FOREIGN KEY → order_sessions(id) | Referencing session |
| `participant_name` | VARCHAR(100) | NOT NULL | Participant associated with payment |
| `subtotal` | VARCHAR(255) | NOT NULL | Item subtotal for participant |
| `share_fee` | VARCHAR(255) | NOT NULL | Share of shipping fee |
| `share_discount` | VARCHAR(255) | NOT NULL | Share of discount |
| `final_amount` | VARCHAR(255) | NOT NULL | Final amount to pay |
| `is_paid` | TINYINT(1) | DEFAULT 0 | Whether payment is marked as paid |
| `paid_at` | DATETIME | NULLABLE | Timestamp when payment was marked |

**Indexes**: INDEX on `session_id` for session-based queries

## Primary Keys & Foreign Keys

### order_sessions
- **PK**: `id`
- **UK**: `code` (unique constraint for session lookup)
- No foreign keys (root table)

### order_items
- **PK**: `id`
- **FK**: `session_id` → `order_sessions.id`
  - `ON DELETE CASCADE`: When session is deleted, items are deleted
  - Referential integrity enforced by MySQL foreign key

### session_payments
- **PK**: `id`
- **FK**: `session_id` → `order_sessions.id`
  - `ON DELETE CASCADE`: When session is deleted, payments are deleted

## Relationships

### One-to-Many: Session → Items
- One session can have multiple items
- `order_sessions.id` → `order_items.session_id`
- Deleting a session cascades to delete all its items

### One-to-Many: Session → Payments
- One session can have multiple payment records
- `order_sessions.id` → `session_payments.session_id`
- Deleting a session cascades to delete all its payment records

### Many-to-One: Item → Session
- Many items belong to one session
- Each item has exactly one `session_id`

### Many-to-One: Payment → Session
- Many payment records belong to one session
- Each payment has exactly one `session_id`

## Indexes

| Table | Index | Columns | Purpose |
|-------|-------|---------|---------|
| `order_sessions` | PRIMARY | `id` | Primary key lookup |
| `order_sessions` | UNIQUE | `code` | Fast session lookup by code (URL param) |
| `order_items` | INDEX | `session_id` | List items for a session |
| `session_payments` | INDEX | `session_id` | List payments for a session |

## Constraints

### NOT NULL Constraints
- `order_sessions`: title, shop_name, host_name, host_token, status, shipping_fee, discount_amount, created_at, updated_at
- `order_items`: session_id, participant_name, item_name, unit_price, quantity, created_at
- `session_payments`: session_id, participant_name, subtotal, share_fee, share_discount, final_amount, is_paid

### Default Values
- `order_sessions.status`: 'OPEN'
- `order_sessions.split_method`: 'EQUAL'
- `session_payments.is_paid`: 0 (false)
- `order_items.quantity`: 1

### ENUM Constraints
- `order_sessions.status`: 'OPEN' | 'LOCKED' | 'COMPLETED'
- `order_sessions.split_method`: 'EQUAL' | 'PROPORTIONAL'

## Migration & Seed Data

### Current Schema
No migration files exist. Schema is created implicitly through application code. The tables are expected to exist in the MySQL database `gomdon_chiabill`.

### Seed Data
No seed data files exist. Application creates sessions dynamically through the API.

### Table Creation (Example SQL)
```sql
CREATE TABLE order_sessions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(6) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  shop_name VARCHAR(150) NOT NULL,
  host_name VARCHAR(100) NOT NULL,
  host_token VARCHAR(32) NOT NULL UNIQUE,
  bank_bin VARCHAR(20) NULL,
  bank_account VARCHAR(50) NULL,
  status ENUM('OPEN','LOCKED','COMPLETED') NOT NULL DEFAULT 'OPEN',
  shipping_fee VARCHAR(255) NOT NULL,
  discount_amount VARCHAR(255) NOT NULL,
  split_method ENUM('EQUAL','PROPORTIONAL') NOT NULL DEFAULT 'EQUAL',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
);

CREATE TABLE order_items (
  id INT AUTO_INCREMENT NOT NULL PRIMARY KEY,
  session_id CHAR(36) NOT NULL,
  participant_name VARCHAR(100) NOT NULL,
  item_name VARCHAR(200) NOT NULL,
  note VARCHAR(255) NULL,
  unit_price VARCHAR(255) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL,
  INDEX idx_session_id (session_id),
  FOREIGN KEY (session_id) REFERENCES order_sessions(id) ON DELETE CASCADE
);

CREATE TABLE session_payments (
  id INT AUTO_INCREMENT NOT NULL PRIMARY KEY,
  session_id CHAR(36) NOT NULL,
  participant_name VARCHAR(100) NOT NULL,
  subtotal VARCHAR(255) NOT NULL,
  share_fee VARCHAR(255) NOT NULL,
  share_discount VARCHAR(255) NOT NULL,
  final_amount VARCHAR(255) NOT NULL,
  is_paid TINYINT(1) NOT NULL DEFAULT 0,
  paid_at DATETIME NULL,
  INDEX idx_session_id (session_id),
  FOREIGN KEY (session_id) REFERENCES order_sessions(id) ON DELETE CASCADE
);
```