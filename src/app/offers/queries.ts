import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';
import type { IFirstPurchaseOfferQuery } from '@/common/types';

import {
  broadcastFirstPurchaseOffer,
  getFirstPurchaseOfferAudience,
  getFirstPurchaseOfferStats,
  sendFirstPurchaseOffer,
} from './offersApi';

const offerKeys = {
  all: ['first-purchase-offer'] as const,
  stats: (params: IFirstPurchaseOfferQuery) =>
    ['first-purchase-offer', 'stats', params] as const,
  audience: ['first-purchase-offer', 'audience'] as const,
};

// while a broadcast is running the numbers change by themselves
const BROADCAST_POLL_MS = 5000;

export function useFirstPurchaseOfferStats(params: IFirstPurchaseOfferQuery) {
  return useQuery({
    queryKey: offerKeys.stats(params),
    queryFn: () => getFirstPurchaseOfferStats(params),
    refetchInterval: (query) =>
      query.state.data?.isBroadcasting ? BROADCAST_POLL_MS : false,
  });
}

export function useFirstPurchaseOfferAudience(enabled: boolean) {
  return useQuery({
    queryKey: offerKeys.audience,
    queryFn: getFirstPurchaseOfferAudience,
    enabled,
    // not every role may see it, and the count is a heavy query
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useBroadcastFirstPurchaseOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: broadcastFirstPurchaseOffer,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      if (result.started) {
        notifySuccess(
          `Sending the offer to ${result.audience} users.`,
          'Broadcast started.',
        );
      } else {
        notifyError(
          new Error('A broadcast is already running.'),
          'A broadcast is already running.',
        );
      }
    },
    onError: (error) => {
      notifyError(error, 'Unable to start the broadcast.');
    },
  });
}

export function useSendFirstPurchaseOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => sendFirstPurchaseOffer(userId),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      if (result.sent) {
        notifySuccess('The offer is sent and pinned.', 'Offer sent.');
      } else {
        notifyError(
          new Error(
            'Not delivered: the user has probably blocked the bot. Nothing changed for them.',
          ),
          'Not delivered.',
        );
      }
    },
    onError: (error) => {
      notifyError(error, 'Unable to send the offer.');
    },
  });
}
