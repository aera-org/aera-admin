import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';
import type { IOfChatsQuery, IOfPerson, IOfSeed } from '@/common/types';

import {
  createOfPerson,
  generateOfSeed,
  getOfCalls,
  getOfChat,
  getOfChatPhotos,
  getOfChatPurchases,
  getOfChats,
  getOfMemory,
  getOfMessages,
  getOfPerson,
  getOfPersons,
  getOfScenes,
  getOfStarter,
  getOfTotals,
  makeOfStarter,
  remakeOfStarter,
  removeOfStarter,
  runOfObserver,
  saveOfSeed,
  shiftOfTime,
  updateOfPerson,
} from './ofApi';

const ofKeys = {
  persons: ['of', 'persons'] as const,
  totals: (personId?: string) => ['of', 'totals', personId ?? 'all'] as const,
  person: (id: string) => ['of', 'person', id] as const,
  chats: (params: IOfChatsQuery) => ['of', 'chats', params] as const,
  chat: (id: string) => ['of', 'chat', id] as const,
  messages: (id: string) => ['of', 'chat', id, 'messages'] as const,
  calls: (id: string) => ['of', 'chat', id, 'calls'] as const,
  memory: (id: string) => ['of', 'chat', id, 'memory'] as const,
  scenes: (id: string) => ['of', 'chat', id, 'scenes'] as const,
  photos: (id: string) => ['of', 'chat', id, 'photos'] as const,
  starter: (id: string) => ['of', 'person', id, 'starter'] as const,
};

export function useOfPerson(personId: string | null) {
  return useQuery({
    queryKey: ofKeys.person(personId ?? ''),
    queryFn: () => getOfPerson(personId as string),
    enabled: Boolean(personId),
    // not every role may see it
    retry: false,
    refetchOnWindowFocus: false,
  });
}

// every mutation answers with the whole row: put it into the cache as is
function useOfPersonMutation<T>(
  personId: string | null,
  mutationFn: (id: string, input: T) => Promise<IOfPerson>,
  done: string,
  failed: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: T) => mutationFn(personId as string, input),
    onSuccess: (row) => {
      queryClient.setQueryData(ofKeys.person(row.id), row);
      queryClient.invalidateQueries({ queryKey: ofKeys.persons });
      notifySuccess(done, done);
    },
    onError: (error) => notifyError(error, failed),
  });
}

export function useUpdateOfPerson(personId: string | null) {
  return useOfPersonMutation(
    personId,
    (
      id,
      data: { card?: string; isEnabled?: boolean; subscriptionCents?: number },
    ) => updateOfPerson(id, data),
    'Saved.',
    'Unable to save.',
  );
}

export function useGenerateOfSeed(personId: string | null) {
  return useOfPersonMutation(
    personId,
    (id, _input: void) => generateOfSeed(id),
    'Seed generated.',
    'Unable to generate the seed.',
  );
}

export function useSaveOfSeed(personId: string | null) {
  return useOfPersonMutation(
    personId,
    (id, seed: IOfSeed) => saveOfSeed(id, seed),
    'Seed saved.',
    'Unable to save the seed.',
  );
}

export function useOfPersons() {
  return useQuery({
    queryKey: ofKeys.persons,
    queryFn: getOfPersons,
    // not every role may see it
    retry: false,
  });
}

export function useCreateOfPerson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { characterId: string; card?: string }) =>
      createOfPerson(input),
    onSuccess: (row) => {
      queryClient.invalidateQueries({ queryKey: ofKeys.persons });
      notifySuccess(`${row.name} is created.`, `${row.name} is created.`);
    },
    onError: (error) => notifyError(error, 'Unable to create the person.'),
  });
}

export function useOfTotals(personId?: string) {
  return useQuery({
    queryKey: ofKeys.totals(personId),
    queryFn: () => getOfTotals(personId),
    retry: false,
  });
}

export function useOfChats(params: IOfChatsQuery) {
  return useQuery({
    queryKey: ofKeys.chats(params),
    queryFn: () => getOfChats(params),
    placeholderData: (previous) => previous,
  });
}

export function useOfChat(chatId: string | null) {
  return useQuery({
    queryKey: ofKeys.chat(chatId ?? ''),
    queryFn: () => getOfChat(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useOfMessages(chatId: string | null) {
  return useQuery({
    queryKey: ofKeys.messages(chatId ?? ''),
    queryFn: () => getOfMessages(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useOfCalls(chatId: string | null) {
  return useQuery({
    queryKey: ofKeys.calls(chatId ?? ''),
    queryFn: () => getOfCalls(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useOfMemory(chatId: string | null) {
  return useQuery({
    queryKey: ofKeys.memory(chatId ?? ''),
    queryFn: () => getOfMemory(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useRunOfObserver(chatId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => runOfObserver(chatId as string),
    onSuccess: (batches) => {
      // the memory, the state and the calls of the chat changed
      queryClient.invalidateQueries({ queryKey: ofKeys.chat(chatId ?? '') });

      const read = batches.length
        ? `Read #${batches[0].fromSeq}–#${batches[batches.length - 1].toSeq}: ` +
          `${sum(batches, 'added')} added, ${sum(batches, 'updated')} updated, ` +
          `${sum(batches, 'retired')} retired, ${sum(batches, 'closed')} closed, ` +
          `${batches.reduce((n, b) => n + b.dropped.length, 0)} dropped.`
        : 'Nothing new to read.';

      notifySuccess(read, read);
    },
    onError: (error) => notifyError(error, 'Unable to run the observer.'),
  });
}

function sum(
  batches: { added: number; updated: number; retired: number; closed: number }[],
  key: 'added' | 'updated' | 'retired' | 'closed',
) {
  return batches.reduce((n, b) => n + b[key], 0);
}

export function useOfScenes(chatId: string | null) {
  return useQuery({
    queryKey: ofKeys.scenes(chatId ?? ''),
    queryFn: () => getOfScenes(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useShiftOfTime(chatId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (hours: number) => shiftOfTime(chatId as string, hours),
    onSuccess: (_result, hours) => {
      queryClient.invalidateQueries({ queryKey: ofKeys.chat(chatId ?? '') });

      const text = `Clock moved ${hours} h forward: his next message comes after this pause.`;

      notifySuccess(text, text);
    },
    onError: (error) => notifyError(error, 'Unable to shift the time.'),
  });
}

export function useOfStarter(personId: string | null) {
  return useQuery({
    queryKey: ofKeys.starter(personId ?? ''),
    queryFn: () => getOfStarter(personId as string),
    enabled: Boolean(personId),
    retry: false,
    // the photos are made in the background: look again while some are
    refetchInterval: (query) =>
      query.state.data?.some((p) => p.status === 'generating') ? 10_000 : false,
  });
}

export function useMakeOfStarter(personId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (count: number) => makeOfStarter(personId as string, count),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: ofKeys.starter(personId ?? ''),
      });

      const text = `${result.asked} photos are being made.`;

      notifySuccess(text, text);
    },
    onError: (error) => notifyError(error, 'Unable to make the photos.'),
  });
}

/** Deletes a photo of the starter set, or makes it again. */
export function useOfStarterPhoto(personId: string | null) {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: ofKeys.starter(personId ?? ''),
    });

  const remove = useMutation({
    mutationFn: (imageId: string) =>
      removeOfStarter(personId as string, imageId),
    onSuccess: refresh,
    onError: (error) => notifyError(error, 'Unable to delete the photo.'),
  });
  const remake = useMutation({
    mutationFn: (imageId: string) =>
      remakeOfStarter(personId as string, imageId),
    onSuccess: refresh,
    onError: (error) => notifyError(error, 'Unable to remake the photo.'),
  });

  return { remove, remake };
}

export function useOfChatPurchases(chatId: string | null) {
  return useQuery({
    queryKey: ['of', 'chat', chatId ?? '', 'purchases'] as const,
    queryFn: () => getOfChatPurchases(chatId as string),
    enabled: Boolean(chatId),
    retry: false,
  });
}

export function useOfChatPhotos(chatId: string | null) {
  return useQuery({
    queryKey: ofKeys.photos(chatId ?? ''),
    queryFn: () => getOfChatPhotos(chatId as string),
    enabled: Boolean(chatId),
  });
}
