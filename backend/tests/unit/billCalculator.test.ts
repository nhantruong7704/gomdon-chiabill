import { describe, expect, it } from 'vitest';
import { calculateBill } from '../../src/utils/billCalculator.js';

describe('calculateBill', () => {
  it('groups items by participant and splits shipping & discount equally', () => {
    const summary = calculateBill(
      [
        { participantName: 'An', unitPrice: 35000, quantity: 1 },
        { participantName: 'An', unitPrice: 15000, quantity: 1 },
        { participantName: 'Bình', unitPrice: 40000, quantity: 1 },
        { participantName: 'Chi', unitPrice: 60000, quantity: 1 },
      ],
      30000,
      15000,
      'EQUAL'
    );

    expect(summary.totalSubtotal).toBe(150000);
    expect(summary.grandTotal).toBe(165000);
    expect(summary.participants).toHaveLength(3);

    const an = summary.participants.find((p) => p.participantName === 'An');
    expect(an).toEqual({
      participantName: 'An',
      subtotal: 50000,
      shareFee: 10000,
      shareDiscount: 5000,
      finalAmount: 55000,
    });
  });

  it('distributes odd remainders so sum of finalAmount equals grandTotal', () => {
    const summary = calculateBill(
      [
        { participantName: 'An', unitPrice: 30000, quantity: 1 },
        { participantName: 'Bình', unitPrice: 30000, quantity: 1 },
        { participantName: 'Chi', unitPrice: 30000, quantity: 1 },
      ],
      10000,
      0,
      'EQUAL'
    );

    expect(summary.grandTotal).toBe(100000);
    const totalFromParticipants = summary.participants.reduce(
      (sum, p) => sum + p.finalAmount,
      0
    );
    expect(totalFromParticipants).toBe(100000);
  });

  it('splits shipping and discount proportionally to item subtotal', () => {
    const summary = calculateBill(
      [
        { participantName: 'An', unitPrice: 25000, quantity: 1 },
        { participantName: 'Bình', unitPrice: 75000, quantity: 1 },
      ],
      20000,
      40000,
      'PROPORTIONAL'
    );

    const an = summary.participants.find((p) => p.participantName === 'An');
    const binh = summary.participants.find((p) => p.participantName === 'Bình');

    expect(an?.shareFee).toBe(5000);
    expect(an?.shareDiscount).toBe(10000);
    expect(an?.finalAmount).toBe(20000);

    expect(binh?.shareFee).toBe(15000);
    expect(binh?.shareDiscount).toBe(30000);
    expect(binh?.finalAmount).toBe(60000);
    expect(summary.grandTotal).toBe(80000);
  });

  it('never produces negative finalAmount when discount exceeds subtotal + shipping', () => {
    const summary = calculateBill(
      [{ participantName: 'An', unitPrice: 20000, quantity: 1 }],
      5000,
      50000,
      'EQUAL'
    );

    expect(summary.participants[0].finalAmount).toBe(0);
    expect(summary.grandTotal).toBe(0);
  });
});
