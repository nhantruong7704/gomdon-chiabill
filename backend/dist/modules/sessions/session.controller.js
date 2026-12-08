import { addItemSchema, createSessionSchema, lockSessionSchema, updatePaymentSchema, } from './session.schema.js';
import { createSessionService } from './session.service.js';
export function createSessionController(sessionService = createSessionService()) {
    return {
        async create(req, res, next) {
            try {
                const input = createSessionSchema.parse(req.body);
                const result = await sessionService.createSession(input);
                res.status(201).json(result);
            }
            catch (err) {
                next(err);
            }
        },
        async list(_req, res, next) {
            try {
                const sessions = await sessionService.listRecentSessions();
                res.json({ sessions });
            }
            catch (err) {
                next(err);
            }
        },
        async getByCode(req, res, next) {
            try {
                const data = await sessionService.getSessionDetails(String(req.params.code));
                res.json(data);
            }
            catch (err) {
                next(err);
            }
        },
        async addItem(req, res, next) {
            try {
                const input = addItemSchema.parse(req.body);
                const result = await sessionService.addItem(String(req.params.code), input);
                res.status(201).json(result);
            }
            catch (err) {
                next(err);
            }
        },
        async deleteItem(req, res, next) {
            try {
                const itemId = Number(req.params.itemId);
                await sessionService.deleteItem(String(req.params.code), itemId);
                res.status(204).send();
            }
            catch (err) {
                next(err);
            }
        },
        async lock(req, res, next) {
            try {
                const input = lockSessionSchema.parse(req.body);
                const hostToken = req.header('x-host-token');
                const data = await sessionService.lockSession(String(req.params.code), hostToken, input);
                res.json(data);
            }
            catch (err) {
                next(err);
            }
        },
        async unlock(req, res, next) {
            try {
                const hostToken = req.header('x-host-token');
                const data = await sessionService.unlockSession(String(req.params.code), hostToken);
                res.json(data);
            }
            catch (err) {
                next(err);
            }
        },
        async updatePayment(req, res, next) {
            try {
                const input = updatePaymentSchema.parse(req.body);
                const hostToken = req.header('x-host-token');
                const paymentId = Number(req.params.paymentId);
                const data = await sessionService.updatePaymentStatus(String(req.params.code), paymentId, hostToken, input.isPaid);
                res.json(data);
            }
            catch (err) {
                next(err);
            }
        },
    };
}
