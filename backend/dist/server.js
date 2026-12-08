import { createApp } from './app.js';
import { checkDbConnection } from './config/db.js';
import { env } from './config/env.js';
async function bootstrap() {
    try {
        await checkDbConnection();
        console.log('MySQL connection pool ready.');
    }
    catch (err) {
        console.warn('Warning: Could not connect to MySQL on startup:', err);
    }
    const app = createApp();
    app.listen(env.port, () => {
        console.log(`Backend listening on http://localhost:${env.port}`);
    });
}
bootstrap();
