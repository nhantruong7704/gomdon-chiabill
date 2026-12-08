# Project Overview

## Project Name
gomdon-chiabill (An Gi Day)

## Project Purpose
A group order billing system where users can create order sessions, add items, split bills among participants using equal or proportional split methods, and track payments via VietQR codes.

## Business Context
Users create "gom đơn" (group order) sessions for food or services. The host creates a session, participants add items, then the host locks the session to calculate each participant's share including shipping fees and discounts. After locking, participants can mark their payments as paid, and VietQR codes are generated for collection.

## Main Features
- Create new order sessions with title, shop name, and host information
- Add items to a session with participant name, item name, price, and quantity
- Lock session to calculate bill with shipping fee and discount
- Split bill equally or proportionally based on item subtotals
- View bill summary with participant breakdown
- Mark payments as paid
- Generate VietQR payment codes for each participant
- View recent sessions on home page
- Navigate between sessions using session code

## User Roles
- **Host**: Creates the session, adds items, locks the session, manages payments
- **Participant**: Adds items to a session, views bill, marks payments as paid

## Technology Stack
- **Frontend**: React 18, React Router DOM, TanStack React Query, Lucide React, TailwindCSS v4
- **Backend**: Node.js, Express, MySQL (mysql2), Zod for validation
- **Build**: Vite, TypeScript
- **Testing**: Vitest, supertest

## System Scope
- Session lifecycle: create → add items → lock → settle payments
- VietQR integration for payment collection
- Local storage for host token persistence
- Real-time bill calculation with remainder distribution

## Key Integration Points
- `frontend/src/api/sessions.ts` → `/api/sessions` backend endpoints
- `frontend/src/utils/format.ts` → VietQR URL generation and VND formatting
- `backend/src/utils/billCalculator.ts` → Bill calculation logic
- `backend/src/modules/sessions/` → Session service, repository, schema, routes