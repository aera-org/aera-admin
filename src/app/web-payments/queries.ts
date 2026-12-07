import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';

import {
  getWebPayments,
  refundWebPayment,
  type WebPaymentsListParams,
} from './webPaymentsApi';

const webPaymentKeys = {
  all: ['web-payments'] as const,
  list: (params: WebPaymentsListParams) => ['web-payments', params] as const,
};

// the refund shows up in the list when the payment system reports it
const REFUND_REFETCH_DELAYS_MS = [3000, 10000];

export function useWebPayments(params: WebPaymentsListParams) {
  return useQuery({
    queryKey: webPaymentKeys.list(params),
    queryFn: () => getWebPayments(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useRefundWebPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => refundWebPayment(id),
    onSuccess: () => {
      const refresh = () => {
        queryClient.invalidateQueries({ queryKey: webPaymentKeys.all });
        queryClient.invalidateQueries({ queryKey: ['web-users'] });
      };

      refresh();
      REFUND_REFETCH_DELAYS_MS.forEach((delay) =>
        window.setTimeout(refresh, delay),
      );

      notifySuccess(
        undefined,
        'Refund requested. The payment is marked as refunded once the payment system confirms it.',
      );
    },
    onError: (error) => {
      notifyError(error, 'Unable to refund the payment.');
    },
  });
}
