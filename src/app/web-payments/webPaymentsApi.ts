import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type { IWebPayment, PaymentWebKind } from '@/common/types';

import type { PaginatedResponse } from '../paginated-response.type';

export type WebPaymentsListParams = {
  userId?: string;
  kind?: PaymentWebKind;
  isReversed?: boolean;
  /** Id of the charge or of the subscription in the payment system. */
  externalId?: string;
  order?: string;
  skip?: number;
  take?: number;
};

export type WebPaymentsResponse = PaginatedResponse<IWebPayment> & {
  /** USD, without the reversed charges. */
  extra: { totalAmount: number };
};

const fallbackError = 'Unable to load web payments.';
const refundFallbackError = 'Unable to refund the payment.';

export async function getWebPayments(params: WebPaymentsListParams) {
  const query = new URLSearchParams();
  if (params.userId) query.set('userId', params.userId);
  if (params.kind) query.set('kind', params.kind);
  if (typeof params.isReversed === 'boolean') {
    query.set('isReversed', String(params.isReversed));
  }
  if (params.externalId) query.set('externalId', params.externalId);
  if (params.order) query.set('order', params.order);
  if (typeof params.skip === 'number') query.set('skip', String(params.skip));
  if (typeof params.take === 'number') query.set('take', String(params.take));

  const suffix = query.toString();
  const res = await apiFetch(`/admin/web-payments${suffix ? `?${suffix}` : ''}`);
  if (!res.ok) {
    throw await buildApiError(res, fallbackError);
  }
  return (await res.json()) as WebPaymentsResponse;
}

/**
 * Asks the payment system for a full refund. The payment is marked as
 * refunded a few seconds later, when the payment system reports it.
 */
export async function refundWebPayment(id: string) {
  const res = await apiFetch(`/admin/web-payments/${id}/refund`, {
    method: 'POST',
  });
  if (!res.ok) {
    throw await buildApiError(res, refundFallbackError);
  }
  return (await res.json()) as { success: boolean };
}
