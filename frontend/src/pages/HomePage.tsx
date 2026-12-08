import { useMutation, useQuery } from "@tanstack/react-query";
import { PlusCircle, Receipt, Users } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sessionsApi } from "../api/sessions";

const VIETQR_BANKS = [
  { code: "VCB", name: "Vietcombank (VCB)" },
  { code: "MB", name: "MB Bank (MB)" },
  { code: "TCB", name: "Techcombank (TCB)" },
  { code: "ICB", name: "VietinBank (ICB)" },
  { code: "BIDV", name: "BIDV" },
  { code: "ACB", name: "ACB" },
  { code: "VBA", name: "Agribank (VBA)" },
  { code: "TPB", name: "TPBank (TPB)" },
  { code: "VPB", name: "VPBank (VPB)" },
  { code: "STB", name: "Sacombank (STB)" },
  { code: "VIB", name: "VIB" },
  { code: "MSB", name: "MSB" },
  { code: "HDB", name: "HDBank (HDB)" },
  { code: "OCB", name: "OCB" },
  { code: "SHBVN", name: "Shinhan Bank (SHBVN)" },
  { code: "CAKE", name: "Cake by VPBank (CAKE)" },
  { code: "TIMO", name: "Timo (TIMO)" },
];

export function HomePage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [shopName, setShopName] = useState("");
  const [hostName, setHostName] = useState(
    () => localStorage.getItem("gomdon_participant_name") || "",
  );
  const [bankBin, setBankBin] = useState("");
  const [customBankBin, setCustomBankBin] = useState("");
  const [bankAccount, setBankAccount] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: sessionsApi.listRecent,
  });

  const createMutation = useMutation({
    mutationFn: sessionsApi.create,
    onSuccess: ({ session, hostToken }) => {
      localStorage.setItem("gomdon_participant_name", hostName.trim());
      localStorage.setItem(`gomdon_host_token_${session.code}`, hostToken);
      navigate(`/s/${session.code}`);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !shopName.trim() || !hostName.trim()) return;
    const resolvedBankBin =
      bankBin === "OTHER"
        ? customBankBin.trim().replace(/\s+/g, "")
        : bankBin.trim();
    const cleanAccount = bankAccount.trim().replace(/\s+/g, "");
    createMutation.mutate({
      title: title.trim(),
      shopName: shopName.trim(),
      hostName: hostName.trim(),
      bankBin: resolvedBankBin || undefined,
      bankAccount: cleanAccount || undefined,
    });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Receipt className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">An Gi Day</h1>
          <p className="text-sm text-slate-600">
            Tạo link gom đơn nhanh, chia ship & giảm giá tự động
          </p>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <PlusCircle className="h-5 w-5 text-emerald-600" />
            Tạo phiên gom đơn mới
          </h2>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tiêu đề đơn *
              </label>
              <input
                type="text"
                required
                placeholder="VD: Trà sữa chiều thứ 6"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tên quán *
              </label>
              <input
                type="text"
                required
                placeholder="VD: Phúc Long / Cơm tấm"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tên của bạn (Host) *
              </label>
              <input
                type="text"
                required
                placeholder="VD: Minh (Team Dev)"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Ngân hàng (VietQR)
                </label>
                <select
                  value={bankBin}
                  onChange={(e) => setBankBin(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">-- Chọn ngân hàng --</option>
                  {VIETQR_BANKS.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                  <option value="OTHER">Ngân hàng khác (nhập mã BIN)</option>
                </select>
                {bankBin === "OTHER" && (
                  <input
                    type="text"
                    placeholder="VD: 970436 hoặc LPB"
                    value={customBankBin}
                    onChange={(e) => setCustomBankBin(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  placeholder="STK nhận tiền"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {createMutation.error && (
              <p className="text-xs text-rose-600">
                {createMutation.error.message}
              </p>
            )}

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {createMutation.isPending ? "Đang tạo..." : "Tạo link gom đơn"}
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Users className="h-5 w-5 text-slate-600" />
            Các phiên gần đây
          </h2>

          {isLoading ? (
            <p className="text-sm text-slate-500">Đang tải...</p>
          ) : !data?.sessions.length ? (
            <p className="text-sm text-slate-500">Chưa có phiên gom đơn nào.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.sessions.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/s/${s.code}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:border-emerald-400 hover:bg-emerald-50/30"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{s.title}</p>
                      <p className="text-xs text-slate-500">
                        {s.shopName} • Host: {s.hostName}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        s.status === "OPEN"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {s.status === "OPEN" ? "Đang mở" : "Đã chốt"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
