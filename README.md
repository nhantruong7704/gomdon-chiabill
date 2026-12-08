# Gom Đơn & Chia Bill Phòng Ban

Hệ thống quản lý gom đơn ăn/uống nội bộ phòng ban: tạo link gom đơn nhanh, nhập tên trực tiếp không cần đăng nhập phức tạp, chốt đơn, chia phí ship/giảm giá tự động và theo dõi thanh toán qua VietQR.

## Công nghệ sử dụng

- **Backend**: Node.js, Express, TypeScript, Zod, `mysql2/promise` (Connection Pool & Transaction)
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router
- **Database**: MySQL 8.0 (tương thích MySQL Workbench)
- **Testing**: Vitest, Supertest, React Testing Library
- **Deploy**: Docker & Docker Compose (Nginx reverse proxy cho `/api`)

## Chạy ở môi trường Local

### 1. Khởi tạo Database (MySQL Workbench hoặc CLI)
Chạy file [`database/schema.sql`](database/schema.sql) trên MySQL Server của bạn.

### 2. Chạy Backend
```bash
cd backend
cp .env.example .env   # Cập nhật DB_HOST, DB_USER, DB_PASSWORD nếu cần
npm install
npm run dev
```

### 3. Chạy Frontend
```bash
cd frontend
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.

## Chạy kiểm thử (Vitest)

```bash
# Backend (Unit test + Integration test)
cd backend
npm test

# Frontend (Component test)
cd frontend
npm test
```

## Triển khai với Docker Compose

```bash
docker compose up -d --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000`
- MySQL: `localhost:3306`
