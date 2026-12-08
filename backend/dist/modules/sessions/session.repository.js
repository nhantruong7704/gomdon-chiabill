import { pool } from '../../config/db.js';
export const mysqlSessionRepository = {
    async createSession(data) {
        await pool.execute(`INSERT INTO order_sessions
        (id, code, title, shop_name, host_name, host_token, bank_bin, bank_account)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
            data.id,
            data.code,
            data.title,
            data.shopName,
            data.hostName,
            data.hostToken,
            data.bankBin ?? null,
            data.bankAccount ?? null,
        ]);
    },
    async listRecentSessions(limit = 20) {
        const [rows] = await pool.query(`SELECT id, code, title, shop_name, host_name, status,
              shipping_fee, discount_amount, split_method, created_at, updated_at
       FROM order_sessions
       ORDER BY created_at DESC
       LIMIT ?`, [limit]);
        return rows;
    },
    async findByCode(code) {
        const [rows] = await pool.execute(`SELECT * FROM order_sessions WHERE code = ? LIMIT 1`, [code]);
        return rows[0] ?? null;
    },
    async listItems(sessionId) {
        const [rows] = await pool.execute(`SELECT * FROM order_items WHERE session_id = ? ORDER BY created_at ASC, id ASC`, [sessionId]);
        return rows;
    },
    async addItem(data) {
        const [result] = await pool.execute(`INSERT INTO order_items
        (session_id, participant_name, item_name, note, unit_price, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`, [
            data.sessionId,
            data.participantName,
            data.itemName,
            data.note ?? null,
            data.unitPrice,
            data.quantity,
        ]);
        return result.insertId;
    },
    async deleteItem(sessionId, itemId) {
        const [result] = await pool.execute(`DELETE FROM order_items WHERE id = ? AND session_id = ?`, [itemId, sessionId]);
        return result.affectedRows > 0;
    },
    async listPayments(sessionId) {
        const [rows] = await pool.execute(`SELECT * FROM session_payments WHERE session_id = ? ORDER BY id ASC`, [sessionId]);
        return rows;
    },
    async lockAndSavePayments({ sessionId, shippingFee, discountAmount, splitMethod, payments }) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();
            await conn.execute(`UPDATE order_sessions
         SET status = 'LOCKED', shipping_fee = ?, discount_amount = ?, split_method = ?
         WHERE id = ?`, [shippingFee, discountAmount, splitMethod, sessionId]);
            await conn.execute(`DELETE FROM session_payments WHERE session_id = ?`, [sessionId]);
            for (const p of payments) {
                await conn.execute(`INSERT INTO session_payments
            (session_id, participant_name, subtotal, share_fee, share_discount, final_amount, is_paid)
           VALUES (?, ?, ?, ?, ?, ?, 0)`, [sessionId, p.participantName, p.subtotal, p.shareFee, p.shareDiscount, p.finalAmount]);
            }
            await conn.commit();
        }
        catch (error) {
            await conn.rollback();
            throw error;
        }
        finally {
            conn.release();
        }
    },
    async unlockSession(sessionId) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();
            await conn.execute(`UPDATE order_sessions SET status = 'OPEN' WHERE id = ?`, [sessionId]);
            await conn.execute(`DELETE FROM session_payments WHERE session_id = ?`, [sessionId]);
            await conn.commit();
        }
        catch (error) {
            await conn.rollback();
            throw error;
        }
        finally {
            conn.release();
        }
    },
    async updatePaymentStatus(sessionId, paymentId, isPaid) {
        const [result] = await pool.execute(`UPDATE session_payments
       SET is_paid = ?, paid_at = IF(? = 1, CURRENT_TIMESTAMP, NULL)
       WHERE id = ? AND session_id = ?`, [isPaid ? 1 : 0, isPaid ? 1 : 0, paymentId, sessionId]);
        return result.affectedRows > 0;
    },
};
