# Setup Guide

## Environment Requirements

### Prerequisites
- Node.js (v20 or recommended latest)
- MySQL 8.x or compatible database
- Git (optional, for version control)

### Operating System
- Windows 10/11 (tested)
- macOS
- Linux

## Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd dgomdon-chiabill
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 4. Configure Environment Variables

#### Backend (`backend/.env`)
Create `.env` file in backend root:
```
PORT=4000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=rootpassword
DB_NAME=gomdon_chiabill
CORS_ORIGIN=http://localhost:5173
```

#### Frontend (`frontend/.env`)
Create `.env` file in frontend root (usually not needed as Vite uses process.env directly):
```
# Vite exposes env vars prefixed with VITE_
```

### 5. Database Setup
1. Create MySQL database:
```sql
CREATE DATABASE gomdon_chiabill;
```

2. Ensure the `order_sessions`, `order_items`, and `session_payments` tables exist. 
   - If using the application flow, tables will be created implicitly through the application code.
   - Alternatively, run the SQL from `docs/architecture/database-design.md` to create tables manually.

### 6. Verify Database Connection
```bash
cd backend
npm run test  # This will check DB connection on startup
```

## Running the Project

### Development Mode

#### Start Backend Server
```bash
cd backend
npm run dev
# or: npm run start
```
- Server runs on `http://localhost:4000`
- Health check: `GET http://localhost:4000/api/health` → `{"status":"ok"}`
- API base: `http://localhost:4000/api/sessions`

#### Start Frontend Development Server
```bash
cd frontend
npm run dev
```
- Vite dev server runs on `http://localhost:5173` (default)
- Open browser to `http://localhost:5173`

### Available Scripts

#### Backend (`backend/package.json`)
| Script | Description |
|--------|-------------|
| `dev` | Run with tsx watch: `tsx watch src/server.ts` |
| `build` | Compile TypeScript: `tsc` |
| `start` | Run compiled: `node dist/server.js` |
| `test` | Run tests: `vitest run` |
| `test:watch` | Run tests in watch mode: `vitest` |

#### Frontend (`frontend/package.json`)
| Script | Description |
|--------|-------------|
| `dev` | Start Vite dev server: `vite` |
| `build` | Build for production: `tsc -b && vite build` |
| `preview` | Preview production build: `vite preview` |
| `test` | Run tests: `vitest run` |
| `test:watch` | Run tests in watch mode: `vitest` |

## Database Configuration

### Environment Variables (`backend/src/config/env.ts`)
```typescript
export const env = {
  port: Number(process.env.PORT || 4000),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'rootpassword',
    database: process.env.DB_NAME || 'gomdon_chiabill',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
```

### Connection Pool (`backend/src/config/db.ts`)
- `mysql2/promise` pool with 10 connection limit
- `allowPublicKeyRetrieval: true` for SSL connections
- Keep-alive enabled for connection persistence
- Query timeout: wait for connections, no queue limit

### Running Migrations (if needed)
No migration files exist in the project. Schema is created through application code.
If you need to create tables manually, use the SQL from `docs/architecture/database-design.md`.

## Testing

### Backend Tests
```bash
cd backend
npm test  # runs vitest
```

### Frontend Tests
```bash
cd frontend
npm test  # runs vitest
```

### Test Files
- **Backend**: `backend/tests/unit/billCalculator.test.ts`, `backend/tests/integration/sessions.api.test.ts`
- **Frontend**: `frontend/tests/setup.ts` (setup file, check for test files)

### Running Specific Tests
```bash
# Backend: bill calculator only
cd backend
npx vitest run tests/unit/billCalculator.test.ts

# Backend: sessions API only
cd backend
npx vitest run tests/integration/sessions.api.test.ts
```

## Troubleshooting

### Common Issues

1. **MySQL Connection Failed**
   - Check `.env` file has correct DB credentials
   - Ensure MySQL server is running
   - Verify database `gomdon_chiabill` exists

2. **CORS Error**
   - Check `CORS_ORIGIN` in `.env` matches frontend URL
   - Default is `http://localhost:5173`

3. **Port Already in Use**
   - Change `PORT` in `.env` if 4000 is occupied
   - Change Vite port with `vite --port 5174`

4. **TypeScript Errors**
   - Run `npm run build` to check for compile errors
   - Ensure `tsconfig.json` is correct for each project

5. **Vite Error: Cannot find module**
   - Run `npm install` in frontend directory
   - Ensure all dependencies are installed

6. **Database Connection Times Out**
   - Check MySQL is accessible at configured host/port
   - Verify firewall allows MySQL connection (3306 by default)