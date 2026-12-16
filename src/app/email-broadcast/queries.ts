import { useMutation } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';
import type {
  EmailBroadcastDto,
  EmailBroadcastFilters,
  EmailBroadcastTestDto,
} from '@/common/types';

import {
  countEmailBroadcastUsers,
  createEmailBroadcast,
  sendEmailBroadcastTest,
} from './emailBroadcastApi';

export function useEmailBroadcastCount() {
  return useMutation({
    mutationFn: (filters: EmailBroadcastFilters) =>
      countEmailBroadcastUsers(filters),
    onError: (error) => {
      notifyError(error, 'Unable to count email recipients.');
    },
  });
}

export function useCreateEmailBroadcast() {
  return useMutation({
    mutationFn: (payload: EmailBroadcastDto) => createEmailBroadcast(payload),
    onSuccess: (data) => {
      notifySuccess(
        `Email broadcast queued: ${data.count} recipients.`,
        'Email broadcast queued.',
      );
    },
    onError: (error) => {
      notifyError(error, 'Unable to send email broadcast.');
    },
  });
}

export function useSendEmailBroadcastTest() {
  return useMutation({
    mutationFn: (payload: EmailBroadcastTestDto) =>
      sendEmailBroadcastTest(payload),
    onSuccess: (data) => {
      notifySuccess(
        data.sent
          ? `Test email sent to ${data.count} address(es).`
          : 'Emails are off on the backend (EMAIL_OFF): nothing was sent.',
        'Test email sent.',
      );
    },
    onError: (error) => {
      notifyError(error, 'Unable to send test email.');
    },
  });
}
