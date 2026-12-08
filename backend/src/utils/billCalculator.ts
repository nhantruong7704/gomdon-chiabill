export type SplitMethod = 'EQUAL' | 'PROPORTIONAL';

export interface BillItemInput {
  participantName: string;
  unitPrice: number;
  quantity: number;
}

export interface ParticipantBill {
  participantName: string;
  subtotal: number;
  shareFee: number;
  shareDiscount: number;
  finalAmount: number;
}

export interface BillSummary {
  totalSubtotal: number;
  shippingFee: number;
  discountAmount: number;
  grandTotal: number;
  participants: ParticipantBill[];
}

/**
 * Distributes an integer total across weights using the largest-remainder method
 * so the sum of distributed integer shares equals the exact total.
 */
function distributeInteger(total: number, weights: number[]): number[] {
  const count = weights.length;
  if (count === 0 || total === 0) {
    return new Array(count).fill(0);
  }

  const weightSum = weights.reduce((acc, w) => acc + w, 0);
  if (weightSum <= 0) {
    const base = Math.floor(total / count);
    const remainder = total - base * count;
    return weights.map((_, idx) => base + (idx < remainder ? 1 : 0));
  }

  const exactShares = weights.map((w) => (total * w) / weightSum);
  const floors = exactShares.map((val) => Math.floor(val));
  let remainder = total - floors.reduce((acc, val) => acc + val, 0);

  const remainders = exactShares
    .map((val, idx) => ({ idx, frac: val - floors[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    floors[remainders[i].idx] += 1;
  }

  return floors;
}

/**
 * Computes each participant's bill breakdown and the session grand total.
 */
export function calculateBill(
  items: BillItemInput[],
  shippingFee: number,
  discountAmount: number,
  splitMethod: SplitMethod
): BillSummary {
  const grouped = new Map<string, number>();

  for (const item of items) {
    const name = item.participantName.trim();
    if (!name) continue;
    const lineTotal = Math.round(item.unitPrice) * item.quantity;
    grouped.set(name, (grouped.get(name) ?? 0) + lineTotal);
  }

  const entries = Array.from(grouped.entries());
  const totalSubtotal = entries.reduce((sum, [, sub]) => sum + sub, 0);
  const safeShipping = Math.max(0, Math.round(shippingFee));
  const safeDiscount = Math.max(0, Math.round(discountAmount));

  if (entries.length === 0) {
    return {
      totalSubtotal: 0,
      shippingFee: safeShipping,
      discountAmount: safeDiscount,
      grandTotal: Math.max(0, safeShipping - safeDiscount),
      participants: [],
    };
  }

  const weights =
    splitMethod === 'PROPORTIONAL'
      ? entries.map(([, sub]) => sub)
      : entries.map(() => 1);

  const feeShares = distributeInteger(safeShipping, weights);
  const discountShares = distributeInteger(safeDiscount, weights);

  const participants: ParticipantBill[] = entries.map(([name, subtotal], idx) => {
    const shareFee = feeShares[idx];
    const shareDiscount = discountShares[idx];
    const finalAmount = Math.max(0, subtotal + shareFee - shareDiscount);
    return {
      participantName: name,
      subtotal,
      shareFee,
      shareDiscount,
      finalAmount,
    };
  });

  const grandTotal = participants.reduce((sum, p) => sum + p.finalAmount, 0);

  return {
    totalSubtotal,
    shippingFee: safeShipping,
    discountAmount: safeDiscount,
    grandTotal,
    participants,
  };
}
