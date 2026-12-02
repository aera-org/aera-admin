import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type {
  IFirstPurchaseOfferQuery,
  IFirstPurchaseOfferStats,
} from '@/common/types';

const BASE = '/admin/offers/first-purchase';

export async function getFirstPurchaseOfferStats(
  params: IFirstPurchaseOfferQuery,
) {
  const query = new URLSearchParams();
  // whole UTC days
  if (params.start) query.set('after', `${params.start}T00:00:00.000Z`);
  if (params.end) query.set('before', `${params.end}T23:59:59.999Z`);

  const qs = query.toString();
  const res = await apiFetch(`${BASE}/stats${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to load the offer stats.');
  }
  return (await res.json()) as IFirstPurchaseOfferStats;
}

export async function getFirstPurchaseOfferAudience() {
  const res = await apiFetch(`${BASE}/audience`);
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to load the audience.');
  }
  return (await res.json()) as { audience: number };
}

export async function broadcastFirstPurchaseOffer() {
  const res = await apiFetch(`${BASE}/broadcast`, { method: 'POST' });
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to start the broadcast.');
  }
  return (await res.json()) as { started: boolean; audience: number };
}

/** To one user, whoever they are; starts a new discount for them. */
export async function sendFirstPurchaseOffer(userId: string) {
  const res = await apiFetch(`${BASE}/send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to send the offer.');
  }
  return (await res.json()) as { sent: boolean; discountUntil: string | null };
}
