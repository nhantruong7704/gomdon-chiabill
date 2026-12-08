import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../../config/db.js';
import type { ParticipantBill, SplitMethod } from '../../utils/billCalculator.js';

export interface SessionRow extends RowDataPacket {
  id: string;
  code: string;
  title: string;
  shop_name: string;
  host_name: string;
  host_token: string;
  bank_bin: string | null;
  bank_account: string | null;
  status: 'OPEN' | 'LOCKED' | 'COMPLETED';
  shipping_fee: string;
  discount_amount: string;
  split_method: SplitMethod;
  created_at: Date;
  updated_at: Date;
}

export interface OrderItemRow extends RowDataPacket {
  id: number;
  session_id: string;
  participant_name: string;
  item_name: string;
  note: string | null;
  unit_price: string;
  quantity: number;
  created_at: Date;
}

export interface SessionPaymentRow extends RowDataPacket {
  id: number;
  session_id: string;
  participant_name: string;
  subtotal: string;
  share_fee: string;
  share_discount: string;
  final_amount: string;
  is_paid: number;
  paid_at: Date | null;
}

export interface SessionRepository {
  createSession(data: {
    id: string;
    code: string;
    title: string;
    shopName: string;
    hostName: string;
    hostToken: string;
    bankBin?: string | null;
    bankAccount?: string | null;
  }): Promise<void>;
  listRecentSessions(limit?: number): Promise<SessionRow[]>;
  findByCode(code: string): Promise<SessionRow | null>;
  listItems(sessionId: string): Promise<OrderItemRow[]>;
  addItem(data: {
    sessionId: string;
    participantName: string;
    itemName: string;
    note?: string | null;
    unitPrice: number;
    quantity: number;
  }): Promise<number>;
  deleteItem(sessionId: string, itemId: number): Promise<boolean>;
  listPayments(sessionId: string): Promise<SessionPaymentRow[]>;
  lockAndSavePayments(data: {
    sessionId: string;
    shippingFee: number;
    discountAmount: number;
    splitMethod: SplitMethod;
    payments: ParticipantBill[];
  }): Promise<void>;
  unlockSession(sessionId: string): Promise<void>;
  updatePaymentStatus(sessionId: string, paymentId: number, isPaid: boolean): Promise<boolean>;
}

export const mysqlSessionRepository: SessionRepository = {
  async createSession(data) {
    await pool.execute(
      `INSERT INTO order_sessions
        (id, code, title, shop_name, host_name, host_token, bank_bin, bank_account)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.code,
        data.title,
        data.shopName,
        data.hostName,
        data.hostToken,
        data.bankBin ?? null,
        data.bankAccount ?? null,
      ]
    );
  },

  async listRecentSessions(limit = 20) {
    const [rows] = await pool.query<SessionRow[]>(
      `SELECT id, code, title, shop_name, host_name, status,
              shipping_fee, discount_amount, split_method, created_at, updated_at
       FROM order_sessions
       ORDER BY created_at DESC
       LIMIT ?`,
      [limit]
    );
    return rows;
  },

  async findByCode(code) {
    const [rows] = await pool.execute<SessionRow[]>(
      `SELECT * FROM order_sessions WHERE code = ? LIMIT 1`,
      [code]
    );
    return rows[0] ?? null;
  },

  async listItems(sessionId) {
    const [rows] = await pool.execute<OrderItemRow[]>(
      `SELECT * FROM order_items WHERE session_id = ? ORDER BY created_at ASC, id ASC`,
      [sessionId]
    );
    return rows;
  },

  async addItem(data) {
    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO order_items
        (session_id, participant_name, item_name, note, unit_price, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.sessionId,
        data.participantName,
        data.itemName,
        data.note ?? null,
        data.unitPrice,
        data.quantity,
      ]
    );
    return result.insertId;
  },

  async deleteItem(sessionId, itemId) {
    const [result] = await pool.execute<ResultSetHeader>(
      `DELETE FROM order_items WHERE id = ? AND session_id = ?`,
      [itemId, sessionId]
    );
    return result.affectedRows > 0;
  },

  async listPayments(sessionId) {
    const [rows] = await pool.execute<SessionPaymentRow[]>(
      `SELECT * FROM session_payments WHERE session_id = ? ORDER BY id ASC`,
      [sessionId]
    );
    return rows;
  },

  async lockAndSavePayments({ sessionId, shippingFee, discountAmount, splitMethod, payments }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      await conn.execute(
        `UPDATE order_sessions
         SET status = 'LOCKED', shipping_fee = ?, discount_amount = ?, split_method = ?
         WHERE id = ?`,
        [shippingFee, discountAmount, splitMethod, sessionId]
      );

      await conn.execute(`DELETE FROM session_payments WHERE session_id = ?`, [sessionId]);

      for (const p of payments) {
        await conn.execute(
          `INSERT INTO session_payments
            (session_id, participant_name, subtotal, share_fee, share_discount, final_amount, is_paid)
           VALUES (?, ?, ?, ?, ?, ?, 0)`,
          [sessionId, p.participantName, p.subtotal, p.shareFee, p.shareDiscount, p.finalAmount]
        );
      }

      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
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
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  },

  async updatePaymentStatus(sessionId, paymentId, isPaid) {
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE session_payments
       SET is_paid = ?, paid_at = IF(? = 1, CURRENT_TIMESTAMP, NULL)
       WHERE id = ? AND session_id = ?`,
      [isPaid ? 1 : 0, isPaid ? 1 : 0, paymentId, sessionId]
    );
    return result.affectedRows > 0;
  },
};
