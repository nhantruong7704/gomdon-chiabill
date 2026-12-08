export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
}

export function buildVietQrUrl(
  bankBin: string,
  bankAccount: string,
  amount: number,
  description: string
): string {
  const cleanBank = bankBin.trim().replace(/\s+/g, '');
  const cleanAccount = bankAccount.trim().replace(/\s+/g, '');
  const safeAmount = Math.max(0, Math.round(amount));
  const params = new URLSearchParams({
    amount: String(safeAmount),
    addInfo: description.trim(),
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(cleanBank)}-${encodeURIComponent(cleanAccount)}-compact2.png?${params.toString()}`;
}
