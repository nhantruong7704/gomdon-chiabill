import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Copy,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { sessionsApi } from '../api/sessions';
import { BillSummary } from '../components/BillSummary';
import type { SplitMethod } from '../types/session';
import { formatVnd } from '../utils/format';

export function SessionPage() {
  const { code = '' } = useParams();
  const queryClient = useQueryClient();
  const hostToken = localStorage.getItem(`gomdon_host_token_${code}`) || '';
  const isHost = Boolean(hostToken);

  const [participantName, setParticipantName] = useState(
    () => localStorage.getItem('gomdon_participant_name') || ''
  );
  const [itemName, setItemName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  const [shippingFee, setShippingFee] = useState('0');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('EQUAL');

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['session', code],
    queryFn: () => sessionsApi.getByCode(code),
    enabled: Boolean(code),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['session', code] });

  const addItemMutation = useMutation({
    mutationFn: (payload: Parameters<typeof sessionsApi.addItem>[1]) =>
      sessionsApi.addItem(code, payload),
    onSuccess: () => {
      localStorage.setItem('gomdon_participant_name', participantName.trim());
      setItemName('');
      setUnitPrice('');
      setQuantity('1');
      setNote('');
      invalidate();
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: (itemId: number) => sessionsApi.deleteItem(code, itemId),
    onSuccess: invalidate,
  });

  const lockMutation = useMutation({
    mutationFn: () =>
      sessionsApi.lock(code, hostToken, {
        shippingFee: Number(shippingFee) || 0,
        discountAmount: Number(discountAmount) || 0,
        splitMethod,
      }),
    onSuccess: invalidate,
  });

  const unlockMutation = useMutation({
    mutationFn: () => sessionsApi.unlock(code, hostToken),
    onSuccess: invalidate,
  });

  const paymentMutation = useMutation({
    mutationFn: ({ paymentId, isPaid }: { paymentId: number; isPaid: boolean }) =>
      sessionsApi.updatePayment(code, paymentId, hostToken, isPaid),
    onSuccess: invalidate,
  });

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!participantName.trim() || !itemName.trim()) return;
    addItemMutation.mutate({
      participantName: participantName.trim(),
      itemName: itemName.trim(),
      note: note.trim() || undefined,
      unitPrice: Number(unitPrice) || 0,
      quantity: Math.max(1, Number(quantity) || 1),
    });
  }

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-slate-500">Đang tải phiên...</div>;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <p className="mb-4 text-sm text-rose-600">
          {error instanceof Error ? error.message : 'Không tìm thấy phiên gom đơn'}
        </p>
        <Link to="/" className="text-sm font-medium text-emerald-600 underline">
          Quay về trang chủ
        </Link>
      </div>
    );
  }

  const { session, items, billSummary, payments } = data;
  const isOpen = session.status === 'OPEN';

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trang chủ
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{session.title}</h1>
          <p className="text-sm text-slate-600">
            Quán: <span className="font-medium">{session.shopName}</span> • Host:{' '}
            <span className="font-medium">{session.hostName}</span> • Mã:{' '}
            <span className="font-mono font-semibold">{session.code}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Đã copy link!' : 'Copy link mời'}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          {isOpen ? (
            <form
              onSubmit={handleAddItem}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="mb-3 flex items-center gap-1.5 text-base font-semibold text-slate-900">
                <Plus className="h-4 w-4 text-emerald-600" />
                Đặt món nhanh
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tên của bạn *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: An"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Tên món *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Trà sữa ô long"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Đơn giá (VNĐ) *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      placeholder="45000"
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Số lượng *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={99}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Ghi chú
                  </label>
                  <input
                    type="text"
                    placeholder="50% đường, ít đá..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addItemMutation.isPending}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {addItemMutation.isPending ? 'Đang thêm...' : 'Thêm vào đơn'}
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Đơn đã được chốt bởi Host. Không thể thêm hoặc xóa món.
            </div>
          )}

          {isHost && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">
                Bảng điều khiển Host
              </h2>
              {isOpen ? (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Phí ship / Phụ thu (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={shippingFee}
                      onChange={(e) => setShippingFee(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Giảm giá / Voucher (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Cách chia ship & giảm giá
                    </label>
                    <select
                      value={splitMethod}
                      onChange={(e) => setSplitMethod(e.target.value as SplitMethod)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="EQUAL">Chia đều theo đầu người</option>
                      <option value="PROPORTIONAL">Chia theo tỷ lệ tiền món</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={lockMutation.isPending || items.length === 0}
                    onClick={() => lockMutation.mutate()}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Lock className="h-4 w-4" />
                    Chốt đơn & Chia bill
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={unlockMutation.isPending}
                  onClick={() => unlockMutation.mutate()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Unlock className="h-4 w-4" />
                  Mở khóa lại đơn
                </button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Danh sách món ({items.length})
              </h2>
              <span className="text-sm text-slate-600">
                Tiền món: <strong>{formatVnd(billSummary.totalSubtotal)}</strong>
              </span>
            </div>

            {items.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Chưa có ai đặt món. Hãy là người đầu tiên!
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        <span className="text-emerald-700">{item.participantName}</span>
                        {' — '}
                        {item.itemName} × {item.quantity}
                      </p>
                      {item.note && (
                        <p className="text-xs text-slate-500">Ghi chú: {item.note}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-slate-800">
                        {formatVnd(item.unitPrice * item.quantity)}
                      </span>
                      {isOpen && (
                        <button
                          type="button"
                          onClick={() => deleteItemMutation.mutate(item.id)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Xóa món"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <BillSummary
            session={session}
            billSummary={billSummary}
            payments={payments}
            isHost={isHost}
            onTogglePaid={(paymentId, isPaid) =>
              paymentMutation.mutate({ paymentId, isPaid })
            }
          />
        </div>
      </div>
    </div>
  );
}
