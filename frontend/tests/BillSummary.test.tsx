import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BillSummary } from '../src/components/BillSummary';
import type { OrderSession, SessionPayment } from '../src/types/session';
import { buildVietQrUrl } from '../src/utils/format';

const mockSession: OrderSession = {
  id: '1',
  code: 'ABC123',
  title: 'Trà sữa chiều',
  shopName: 'Phúc Long',
  hostName: 'Minh',
  bankBin: 'VCB',
  bankAccount: '123456789',
  status: 'LOCKED',
  shippingFee: 20000,
  discountAmount: 10000,
  splitMethod: 'EQUAL',
  createdAt: new Date().toISOString(),
};

const mockPayments: SessionPayment[] = [
  {
    id: 10,
    participantName: 'An',
    subtotal: 50000,
    shareFee: 10000,
    shareDiscount: 5000,
    finalAmount: 55000,
    isPaid: false,
    paidAt: null,
  },
];

describe('BillSummary', () => {
  it('renders participant breakdown and allows host to toggle payment status', () => {
    const onTogglePaid = vi.fn();

    render(
      <BillSummary
        session={mockSession}
        billSummary={{
          totalSubtotal: 50000,
          shippingFee: 20000,
          discountAmount: 10000,
          grandTotal: 55000,
          participants: mockPayments,
        }}
        payments={mockPayments}
        isHost={true}
        onTogglePaid={onTogglePaid}
      />
    );

    expect(screen.getByText('An')).toBeInTheDocument();
    const statusButton = screen.getByRole('button', { name: /Chưa trả/i });
    fireEvent.click(statusButton);

    expect(onTogglePaid).toHaveBeenCalledWith(10, true);
  });

  it('shows fallback transfer details when VietQR image fails to load and hides QR when reopened', () => {
    const { rerender } = render(
      <BillSummary
        session={mockSession}
        billSummary={{
          totalSubtotal: 50000,
          shippingFee: 20000,
          discountAmount: 10000,
          grandTotal: 55000,
          participants: mockPayments,
        }}
        payments={mockPayments}
        isHost={true}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /QR/i }));
    const qrImg = screen.getByAltText('VietQR thanh toán');
    fireEvent.error(qrImg);

    expect(
      screen.getByText(/Không thể tải ảnh mã VietQR/i)
    ).toBeInTheDocument();
    expect(screen.getByText('123456789')).toBeInTheDocument();

    rerender(
      <BillSummary
        session={{ ...mockSession, status: 'OPEN' }}
        billSummary={{
          totalSubtotal: 50000,
          shippingFee: 20000,
          discountAmount: 10000,
          grandTotal: 55000,
          participants: mockPayments,
        }}
        payments={[]}
        isHost={true}
      />
    );

    expect(screen.queryByText(/VietQR cho An/i)).not.toBeInTheDocument();
  });

  it('builds VietQR URL without whitespace in bank code or account number', () => {
    const url = buildVietQrUrl(' VCB ', ' 0123 456 789 ', 35000.4, ' ABC123 nhan ');
    expect(url).toBe(
      'https://img.vietqr.io/image/VCB-0123456789-compact2.png?amount=35000&addInfo=ABC123+nhan'
    );
  });
});
