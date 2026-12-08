import { CheckCircle2, Clock, QrCode } from 'lucide-react';
import { useState } from 'react';
import type {
  BillSummaryData,
  OrderSession,
  SessionPayment,
} from '../types/session';
import { buildVietQrUrl, formatVnd } from '../utils/format';

interface BillSummaryProps {
  session: OrderSession;
  billSummary: BillSummaryData;
  payments: SessionPayment[];
  isHost: boolean;
  onTogglePaid?: (paymentId: number, isPaid: boolean) => void;
}

export function BillSummary({
  session,
  billSummary,
  payments,
  isHost,
  onTogglePaid,
}: BillSummaryProps) {
  const [qrParticipant, setQrParticipant] = useState<SessionPayment | null>(null);
  const [qrLoadError, setQrLoadError] = useState(false);
  const rows = session.status === 'OPEN' ? billSummary.participants : payments;
  const hasBankInfo = Boolean(session.bankBin?.trim() && session.bankAccount?.trim());

  function handleOpenQr(payment: SessionPayment) {
    setQrLoadError(false);
    setQrParticipant(payment);
  }

  function handleCloseQr() {
    setQrLoadError(false);
    setQrParticipant(null);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">
          {session.status === 'OPEN' ? 'Tạm tính chia bill' : 'Bảng chốt bill'}
        </h2>
        <div className="text-sm text-slate-600">
          Tổng bill:{' '}
          <span className="text-base font-bold text-emerald-600">
            {formatVnd(billSummary.grandTotal)}
          </span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Chưa có món nào được đặt.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Thành viên</th>
                <th className="py-2 px-3 text-right">Tiền món</th>
                <th className="py-2 px-3 text-right">Ship</th>
                <th className="py-2 px-3 text-right">Giảm giá</th>
                <th className="py-2 px-3 text-right">Phải trả</th>
                {session.status !== 'OPEN' && (
                  <th className="py-2 pl-3 text-right">Thanh toán</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const payment = 'id' in row ? (row as SessionPayment) : null;
                return (
                  <tr key={row.participantName}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {row.participantName}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600">
                      {formatVnd(row.subtotal)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600">
                      +{formatVnd(row.shareFee)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-600">
                      -{formatVnd(row.shareDiscount)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                      {formatVnd(row.finalAmount)}
                    </td>
                    {session.status !== 'OPEN' && payment && (
                      <td className="py-2.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {hasBankInfo && !payment.isPaid && payment.finalAmount > 0 && (
                            <button
                              type="button"
                              onClick={() => handleOpenQr(payment)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                              title="Hiện mã VietQR"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              QR
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!isHost}
                            onClick={() => onTogglePaid?.(payment.id, !payment.isPaid)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                              payment.isPaid
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            } ${isHost ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                          >
                            {payment.isPaid ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Đã trả
                              </>
                            ) : (
                              <>
                                <Clock className="h-3.5 w-3.5" />
                                Chưa trả
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {session.status !== 'OPEN' &&
        qrParticipant &&
        session.bankBin &&
        session.bankAccount && (
          <div className="mt-4 flex flex-col items-center rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-sm font-medium text-slate-800">
              VietQR cho {qrParticipant.participantName} —{' '}
              {formatVnd(qrParticipant.finalAmount)}
            </p>
            {qrLoadError ? (
              <div className="w-full max-w-sm rounded-md border border-rose-200 bg-rose-50 p-3 text-center text-xs text-rose-700">
                <p className="font-medium">
                  Không thể tải ảnh mã VietQR. Vui lòng kiểm tra lại mã ngân hàng / số tài khoản hoặc kết nối mạng.
                </p>
                <div className="mt-2 space-y-0.5 text-slate-700">
                  <p>Ngân hàng: <strong>{session.bankBin}</strong></p>
                  <p>Số tài khoản: <strong>{session.bankAccount}</strong></p>
                  <p>Số tiền: <strong>{formatVnd(qrParticipant.finalAmount)}</strong></p>
                  <p>Nội dung: <strong>{`${session.code} ${qrParticipant.participantName}`}</strong></p>
                </div>
              </div>
            ) : (
              <img
                src={buildVietQrUrl(
                  session.bankBin,
                  session.bankAccount,
                  qrParticipant.finalAmount,
                  `${session.code} ${qrParticipant.participantName}`
                )}
                alt="VietQR thanh toán"
                onError={() => setQrLoadError(true)}
                className="h-56 w-56 rounded-md border border-slate-200 bg-white object-contain"
              />
            )}
            <button
              type="button"
              onClick={handleCloseQr}
              className="mt-3 text-xs font-medium text-slate-600 underline hover:text-slate-900"
            >
              Đóng mã QR
            </button>
          </div>
        )}
    </div>
  );
}
