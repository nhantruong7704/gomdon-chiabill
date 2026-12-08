import type {
  OrderSession,
  SessionDetailsResponse,
  SplitMethod,
} from "../types/session";
const rawApiUrl = (
  import.meta as unknown as { env?: Record<string, string | undefined> }
).env?.VITE_API_URL;
const API_ORIGIN = (rawApiUrl ?? "").trim().replace(/\/+$/, "");
const BASE_URL = `${API_ORIGIN}/api/sessions`;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Có lỗi xảy ra");
  }
  return data as T;
}

export const sessionsApi = {
  listRecent: () => request<{ sessions: OrderSession[] }>(BASE_URL),

  create: (payload: {
    title: string;
    shopName: string;
    hostName: string;
    bankBin?: string;
    bankAccount?: string;
  }) =>
    request<{ session: OrderSession; hostToken: string }>(BASE_URL, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getByCode: (code: string) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}`),

  addItem: (
    code: string,
    payload: {
      participantName: string;
      itemName: string;
      note?: string;
      unitPrice: number;
      quantity: number;
    },
  ) =>
    request<{ id: number }>(`${BASE_URL}/${code}/items`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteItem: (code: string, itemId: number) =>
    request<void>(`${BASE_URL}/${code}/items/${itemId}`, {
      method: "DELETE",
    }),

  lock: (
    code: string,
    hostToken: string,
    payload: {
      shippingFee: number;
      discountAmount: number;
      splitMethod: SplitMethod;
    },
  ) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}/lock`, {
      method: "POST",
      headers: { "x-host-token": hostToken },
      body: JSON.stringify(payload),
    }),

  unlock: (code: string, hostToken: string) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}/unlock`, {
      method: "POST",
      headers: { "x-host-token": hostToken },
    }),

  updatePayment: (
    code: string,
    paymentId: number,
    hostToken: string,
    isPaid: boolean,
  ) =>
    request<SessionDetailsResponse>(
      `${BASE_URL}/${code}/payments/${paymentId}`,
      {
        method: "PATCH",
        headers: { "x-host-token": hostToken },
        body: JSON.stringify({ isPaid }),
      },
    ),
};
