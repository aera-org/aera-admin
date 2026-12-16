import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type {
  BroadcastCountResponse,
  EmailBroadcastDto,
  EmailBroadcastFilters,
  EmailBroadcastResponse,
  EmailBroadcastTestDto,
  EmailBroadcastTestResponse,
} from '@/common/types';

const BASE = '/admin/email-broadcast';

async function post<T>(path: string, payload: unknown, fallback: string) {
  const res = await apiFetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await buildApiError(res, fallback);
  }
  return (await res.json()) as T;
}

export function createEmailBroadcast(payload: EmailBroadcastDto) {
  return post<EmailBroadcastResponse>(
    '',
    payload,
    'Unable to send email broadcast.',
  );
}

export function countEmailBroadcastUsers(filters: EmailBroadcastFilters) {
  return post<BroadcastCountResponse>(
    '/count',
    { filters },
    'Unable to count email recipients.',
  );
}

export function sendEmailBroadcastTest(payload: EmailBroadcastTestDto) {
  return post<EmailBroadcastTestResponse>(
    '/test',
    payload,
    'Unable to send test email.',
  );
}
