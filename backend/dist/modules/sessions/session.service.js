import crypto from 'node:crypto';
import { AppError } from '../../utils/appError.js';
import { calculateBill } from '../../utils/billCalculator.js';
import { mysqlSessionRepository, } from './session.repository.js';
function generateShortCode() {
    return crypto.randomBytes(3).toString('hex').toUpperCase();
}
function formatSessionSummary(row) {
    return {
        id: row.id,
        code: row.code,
        title: row.title,
        shopName: row.shop_name,
        hostName: row.host_name,
        bankBin: row.bank_bin ?? null,
        bankAccount: row.bank_account ?? null,
        status: row.status,
        shippingFee: Number(row.shipping_fee),
        discountAmount: Number(row.discount_amount),
        splitMethod: row.split_method,
        createdAt: row.created_at,
    };
}
export function createSessionService(repo = mysqlSessionRepository) {
    async function requireSession(code) {
        const session = await repo.findByCode(code.toUpperCase());
        if (!session) {
            throw new AppError('Không tìm thấy phiên gom đơn', 404);
        }
        return session;
    }
    function requireHost(session, hostToken) {
        if (!hostToken || hostToken !== session.host_token) {
            throw new AppError('Chỉ người tạo đơn (Host) mới có quyền thực hiện thao tác này', 403);
        }
    }
    return {
        async createSession(input) {
            const id = crypto.randomUUID();
            const code = generateShortCode();
            const hostToken = crypto.randomBytes(16).toString('hex');
            await repo.createSession({
                id,
                code,
                title: input.title,
                shopName: input.shopName,
                hostName: input.hostName,
                hostToken,
                bankBin: input.bankBin ?? null,
                bankAccount: input.bankAccount ?? null,
            });
            const created = await requireSession(code);
            return {
                session: formatSessionSummary(created),
                hostToken,
            };
        },
        async listRecentSessions() {
            const rows = await repo.listRecentSessions(20);
            return rows.map(formatSessionSummary);
        },
        async getSessionDetails(code) {
            const session = await requireSession(code);
            const items = await repo.listItems(session.id);
            const formattedItems = items.map((item) => ({
                id: item.id,
                participantName: item.participant_name,
                itemName: item.item_name,
                note: item.note,
                unitPrice: Number(item.unit_price),
                quantity: item.quantity,
                createdAt: item.created_at,
            }));
            const liveBill = calculateBill(formattedItems, Number(session.shipping_fee), Number(session.discount_amount), session.split_method);
            const paymentRows = session.status === 'OPEN' ? [] : await repo.listPayments(session.id);
            const payments = paymentRows.map((p) => ({
                id: p.id,
                participantName: p.participant_name,
                subtotal: Number(p.subtotal),
                shareFee: Number(p.share_fee),
                shareDiscount: Number(p.share_discount),
                finalAmount: Number(p.final_amount),
                isPaid: Boolean(p.is_paid),
                paidAt: p.paid_at,
            }));
            return {
                session: formatSessionSummary(session),
                items: formattedItems,
                billSummary: liveBill,
                payments,
            };
        },
        async addItem(code, input) {
            const session = await requireSession(code);
            if (session.status !== 'OPEN') {
                throw new AppError('Phiên gom đơn đã khóa, không thể thêm món', 400);
            }
            const id = await repo.addItem({
                sessionId: session.id,
                participantName: input.participantName,
                itemName: input.itemName,
                note: input.note ?? null,
                unitPrice: input.unitPrice,
                quantity: input.quantity,
            });
            return { id };
        },
        async deleteItem(code, itemId) {
            const session = await requireSession(code);
            if (session.status !== 'OPEN') {
                throw new AppError('Phiên gom đơn đã khóa, không thể xóa món', 400);
            }
            const deleted = await repo.deleteItem(session.id, itemId);
            if (!deleted) {
                throw new AppError('Không tìm thấy món cần xóa', 404);
            }
        },
        async lockSession(code, hostToken, input) {
            const session = await requireSession(code);
            requireHost(session, hostToken);
            const items = await repo.listItems(session.id);
            if (items.length === 0) {
                throw new AppError('Chưa có món nào trong đơn để chốt', 400);
            }
            const bill = calculateBill(items.map((item) => ({
                participantName: item.participant_name,
                unitPrice: Number(item.unit_price),
                quantity: item.quantity,
            })), input.shippingFee, input.discountAmount, input.splitMethod);
            await repo.lockAndSavePayments({
                sessionId: session.id,
                shippingFee: input.shippingFee,
                discountAmount: input.discountAmount,
                splitMethod: input.splitMethod,
                payments: bill.participants,
            });
            return this.getSessionDetails(code);
        },
        async unlockSession(code, hostToken) {
            const session = await requireSession(code);
            requireHost(session, hostToken);
            await repo.unlockSession(session.id);
            return this.getSessionDetails(code);
        },
        async updatePaymentStatus(code, paymentId, hostToken, isPaid) {
            const session = await requireSession(code);
            requireHost(session, hostToken);
            if (session.status === 'OPEN') {
                throw new AppError('Phiên chưa được chốt bill', 400);
            }
            const updated = await repo.updatePaymentStatus(session.id, paymentId, isPaid);
            if (!updated) {
                throw new AppError('Không tìm thấy bản ghi thanh toán', 404);
            }
            return this.getSessionDetails(code);
        },
    };
}
