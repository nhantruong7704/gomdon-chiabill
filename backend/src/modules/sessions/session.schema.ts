import { z } from 'zod';

export const createSessionSchema = z.object({
  title: z.string().trim().min(1, 'Tiêu đề không được để trống').max(150),
  shopName: z.string().trim().min(1, 'Tên quán không được để trống').max(150),
  hostName: z.string().trim().min(1, 'Tên người tạo không được để trống').max(100),
  bankBin: z.string().trim().max(20).optional().nullable(),
  bankAccount: z.string().trim().max(50).optional().nullable(),
});

export const addItemSchema = z.object({
  participantName: z.string().trim().min(1, 'Tên người đặt không được để trống').max(100),
  itemName: z.string().trim().min(1, 'Tên món không được để trống').max(200),
  note: z.string().trim().max(255).optional().nullable(),
  unitPrice: z.number().int().min(0, 'Giá phải >= 0'),
  quantity: z.number().int().min(1, 'Số lượng phải >= 1').max(99),
});

export const lockSessionSchema = z.object({
  shippingFee: z.number().int().min(0).default(0),
  discountAmount: z.number().int().min(0).default(0),
  splitMethod: z.enum(['EQUAL', 'PROPORTIONAL']).default('EQUAL'),
});

export const updatePaymentSchema = z.object({
  isPaid: z.boolean(),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type AddItemInput = z.infer<typeof addItemSchema>;
export type LockSessionInput = z.infer<typeof lockSessionSchema>;
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;
