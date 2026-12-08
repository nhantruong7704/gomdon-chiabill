import dotenv from 'dotenv';
dotenv.config();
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
