export type SplitMethod = 'EQUAL' | 'PROPORTIONAL';
export type SessionStatus = 'OPEN' | 'LOCKED' | 'COMPLETED';

export interface OrderSession {
  id: string;
  code: string;
  title: string;
  shopName: string;
  hostName: string;
  bankBin: string | null;
  bankAccount: string | null;
  status: SessionStatus;
  shippingFee: number;
  discountAmount: number;
  splitMethod: SplitMethod;
  createdAt: string;
}

export interface OrderItem {
  id: number;
  participantName: string;
  itemName: string;
  note: string | null;
  unitPrice: number;
  quantity: number;
  createdAt: string;
}

export interface ParticipantBill {
  participantName: string;
  subtotal: number;
  shareFee: number;
  shareDiscount: number;
  finalAmount: number;
}

export interface BillSummaryData {
  totalSubtotal: number;
  shippingFee: number;
  discountAmount: number;
  grandTotal: number;
  participants: ParticipantBill[];
}

export interface SessionPayment extends ParticipantBill {
  id: number;
  isPaid: boolean;
  paidAt: string | null;
}

export interface SessionDetailsResponse {
  session: OrderSession;
  items: OrderItem[];
  billSummary: BillSummaryData;
  payments: SessionPayment[];
}
