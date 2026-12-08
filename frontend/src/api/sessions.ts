import type {
  OrderSession,
  SessionDetailsResponse,
  SplitMethod,
<<<<<<< HEAD
} from "../types/session";
const rawApiUrl = (
  import.meta as unknown as { env?: Record<string, string | undefined> }
).env?.VITE_API_URL;
const API_ORIGIN = (rawApiUrl ?? "").trim().replace(/\/+$/, "");
const BASE_URL = `${API_ORIGIN}/api/sessions`;
=======
} from '../types/session';

const BASE_URL = '/api/sessions';
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
<<<<<<< HEAD
      "Content-Type": "application/json",
=======
      'Content-Type': 'application/json',
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
      ...(options?.headers ?? {}),
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json();
  if (!res.ok) {
<<<<<<< HEAD
    throw new Error(data.error || "Có lỗi xảy ra");
=======
    throw new Error(data.error || 'Có lỗi xảy ra');
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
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
<<<<<<< HEAD
      method: "POST",
=======
      method: 'POST',
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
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
<<<<<<< HEAD
    },
  ) =>
    request<{ id: number }>(`${BASE_URL}/${code}/items`, {
      method: "POST",
=======
    }
  ) =>
    request<{ id: number }>(`${BASE_URL}/${code}/items`, {
      method: 'POST',
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
      body: JSON.stringify(payload),
    }),

  deleteItem: (code: string, itemId: number) =>
    request<void>(`${BASE_URL}/${code}/items/${itemId}`, {
<<<<<<< HEAD
      method: "DELETE",
=======
      method: 'DELETE',
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
    }),

  lock: (
    code: string,
    hostToken: string,
    payload: {
      shippingFee: number;
      discountAmount: number;
      splitMethod: SplitMethod;
<<<<<<< HEAD
    },
  ) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}/lock`, {
      method: "POST",
      headers: { "x-host-token": hostToken },
=======
    }
  ) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}/lock`, {
      method: 'POST',
      headers: { 'x-host-token': hostToken },
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
      body: JSON.stringify(payload),
    }),

  unlock: (code: string, hostToken: string) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}/unlock`, {
<<<<<<< HEAD
      method: "POST",
      headers: { "x-host-token": hostToken },
=======
      method: 'POST',
      headers: { 'x-host-token': hostToken },
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
    }),

  updatePayment: (
    code: string,
    paymentId: number,
    hostToken: string,
<<<<<<< HEAD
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
=======
    isPaid: boolean
  ) =>
    request<SessionDetailsResponse>(`${BASE_URL}/${code}/payments/${paymentId}`, {
      method: 'PATCH',
      headers: { 'x-host-token': hostToken },
      body: JSON.stringify({ isPaid }),
    }),
>>>>>>> 66816887be5bbcea3f2ce826e474a6f3e7c10223
};
