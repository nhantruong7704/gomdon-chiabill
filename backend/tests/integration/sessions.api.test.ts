import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import type {
  OrderItemRow,
  SessionPaymentRow,
  SessionRepository,
  SessionRow,
} from '../../src/modules/sessions/session.repository.js';

function createInMemoryRepo(): SessionRepository {
  const sessions: SessionRow[] = [];
  const items: OrderItemRow[] = [];
  const payments: SessionPaymentRow[] = [];
  let nextItemId = 1;
  let nextPaymentId = 1;

  return {
    async createSession(data) {
      const now = new Date();
      sessions.push({
        id: data.id,
        code: data.code,
        title: data.title,
        shop_name: data.shopName,
        host_name: data.hostName,
        host_token: data.hostToken,
        bank_bin: data.bankBin ?? null,
        bank_account: data.bankAccount ?? null,
        status: 'OPEN',
        shipping_fee: '0',
        discount_amount: '0',
        split_method: 'EQUAL',
        created_at: now,
        updated_at: now,
      } as SessionRow);
    },
    async listRecentSessions(limit = 20) {
      return sessions.slice(0, limit);
    },
    async findByCode(code) {
      return sessions.find((s) => s.code === code) ?? null;
    },
    async listItems(sessionId) {
      return items.filter((i) => i.session_id === sessionId);
    },
    async addItem(data) {
      const id = nextItemId++;
      items.push({
        id,
        session_id: data.sessionId,
        participant_name: data.participantName,
        item_name: data.itemName,
        note: data.note ?? null,
        unit_price: String(data.unitPrice),
        quantity: data.quantity,
        created_at: new Date(),
      } as OrderItemRow);
      return id;
    },
    async deleteItem(sessionId, itemId) {
      const idx = items.findIndex((i) => i.session_id === sessionId && i.id === itemId);
      if (idx === -1) return false;
      items.splice(idx, 1);
      return true;
    },
    async listPayments(sessionId) {
      return payments.filter((p) => p.session_id === sessionId);
    },
    async lockAndSavePayments({ sessionId, shippingFee, discountAmount, splitMethod, payments: rows }) {
      const session = sessions.find((s) => s.id === sessionId);
      if (!session) return;
      session.status = 'LOCKED';
      session.shipping_fee = String(shippingFee);
      session.discount_amount = String(discountAmount);
      session.split_method = splitMethod;

      for (let i = payments.length - 1; i >= 0; i--) {
        if (payments[i].session_id === sessionId) payments.splice(i, 1);
      }

      for (const p of rows) {
        payments.push({
          id: nextPaymentId++,
          session_id: sessionId,
          participant_name: p.participantName,
          subtotal: String(p.subtotal),
          share_fee: String(p.shareFee),
          share_discount: String(p.shareDiscount),
          final_amount: String(p.finalAmount),
          is_paid: 0,
          paid_at: null,
        } as SessionPaymentRow);
      }
    },
    async unlockSession(sessionId) {
      const session = sessions.find((s) => s.id === sessionId);
      if (session) session.status = 'OPEN';
      for (let i = payments.length - 1; i >= 0; i--) {
        if (payments[i].session_id === sessionId) payments.splice(i, 1);
      }
    },
    async updatePaymentStatus(sessionId, paymentId, isPaid) {
      const payment = payments.find((p) => p.session_id === sessionId && p.id === paymentId);
      if (!payment) return false;
      payment.is_paid = isPaid ? 1 : 0;
      payment.paid_at = isPaid ? new Date() : null;
      return true;
    },
  };
}

describe('Sessions API integration', () => {
  it('supports full group order lifecycle: create -> add items -> lock -> mark paid', async () => {
    const app = createApp(createInMemoryRepo());

    const createRes = await request(app).post('/api/sessions').send({
      title: 'Trà sữa chiều thứ 6',
      shopName: 'Phúc Long',
      hostName: 'Minh',
    });
    expect(createRes.status).toBe(201);
    const { session, hostToken } = createRes.body;
    expect(session.code).toBeTruthy();
    expect(hostToken).toBeTruthy();

    const item1 = await request(app).post(`/api/sessions/${session.code}/items`).send({
      participantName: 'An',
      itemName: 'Trà sữa ô long',
      unitPrice: 50000,
      quantity: 1,
    });
    expect(item1.status).toBe(201);

    const item2 = await request(app).post(`/api/sessions/${session.code}/items`).send({
      participantName: 'Bình',
      itemName: 'Hồng trà đào',
      unitPrice: 45000,
      quantity: 1,
    });
    expect(item2.status).toBe(201);

    // Non-host cannot lock
    const forbiddenLock = await request(app)
      .post(`/api/sessions/${session.code}/lock`)
      .send({ shippingFee: 20000, discountAmount: 10000, splitMethod: 'EQUAL' });
    expect(forbiddenLock.status).toBe(403);

    // Host locks session
    const lockRes = await request(app)
      .post(`/api/sessions/${session.code}/lock`)
      .set('x-host-token', hostToken)
      .send({ shippingFee: 20000, discountAmount: 10000, splitMethod: 'EQUAL' });

    expect(lockRes.status).toBe(200);
    expect(lockRes.body.session.status).toBe('LOCKED');
    expect(lockRes.body.payments).toHaveLength(2);
    expect(lockRes.body.billSummary.grandTotal).toBe(105000);

    // Adding item after lock fails
    const addAfterLock = await request(app).post(`/api/sessions/${session.code}/items`).send({
      participantName: 'Chi',
      itemName: 'Trà xanh',
      unitPrice: 40000,
      quantity: 1,
    });
    expect(addAfterLock.status).toBe(400);

    // Host marks An as paid
    const anPaymentId = lockRes.body.payments[0].id;
    const paidRes = await request(app)
      .patch(`/api/sessions/${session.code}/payments/${anPaymentId}`)
      .set('x-host-token', hostToken)
      .send({ isPaid: true });

    expect(paidRes.status).toBe(200);
    expect(paidRes.body.payments[0].isPaid).toBe(true);
  });
});
