import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';
import type { IGfCharacter, IGfChatsQuery, IGfSeed } from '@/common/types';

import {
  generateGfSeed,
  getGfAnalytics,
  getGfCalls,
  getGfCharacter,
  getGfChat,
  getGfChatPhotos,
  getGfChatPurchases,
  getGfChats,
  getGfMemory,
  getGfMessages,
  getGfScenes,
  getGfStarter,
  getGfVariants,
  makeGfStarter,
  remakeGfStarter,
  removeGfStarter,
  runGfObserver,
  saveGfSeed,
  seedMissingGf,
  setGfTester,
  shiftGfTime,
  updateGfCharacter,
} from './gfApi';

const gfKeys = {
  // one of her seeds: of a scenario, or the ordinary one
  character: (id: string, scenarioId?: string | null) =>
    ['gf', 'character', id, 'seed', scenarioId ?? 'ordinary'] as const,
  variants: (id: string) => ['gf', 'character', id, 'variants'] as const,
  chats: (params: IGfChatsQuery) => ['gf', 'chats', params] as const,
  chat: (id: string) => ['gf', 'chat', id] as const,
  messages: (id: string) => ['gf', 'chat', id, 'messages'] as const,
  calls: (id: string) => ['gf', 'chat', id, 'calls'] as const,
  memory: (id: string) => ['gf', 'chat', id, 'memory'] as const,
  scenes: (id: string) => ['gf', 'chat', id, 'scenes'] as const,
  photos: (id: string) => ['gf', 'chat', id, 'photos'] as const,
  starter: (id: string, scenarioId?: string | null) =>
    ['gf', 'character', id, 'starter', scenarioId ?? 'ordinary'] as const,
};

/** Her scenarios and the ordinary one, each with what the mode has for it. */
export function useGfVariants(characterId: string | null) {
  return useQuery({
    queryKey: gfKeys.variants(characterId ?? ''),
    queryFn: () => getGfVariants(characterId as string),
    enabled: Boolean(characterId),
    // not every role may see it
    retry: false,
    refetchOnWindowFocus: false,
  });
}

/**
 * Asks for the seed of every scenario that has none, of all characters, and
 * for her lingerie in the seeds written before that field.
 */
export function useSeedMissingGf(characterId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => seedMissingGf(),
    onSuccess: ({ started, lingerie = 0 }) => {
      const parts = [
        started
          ? `Writing ${started} seeds in the background. They appear here as they are done, turned off.`
          : '',
        lingerie
          ? `Adding her lingerie to ${lingerie} seeds written earlier: one line of the look, the rest is not touched.`
          : '',
      ].filter(Boolean);
      const text = parts.length
        ? parts.join(' ')
        : 'Nothing to write, or a run is already going.';

      notifySuccess(text, text);
      queryClient.invalidateQueries({
        queryKey: gfKeys.variants(characterId ?? ''),
      });
    },
    onError: (error) => notifyError(error, 'Unable to start.'),
  });
}

export function useGfCharacter(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  return useQuery({
    queryKey: gfKeys.character(characterId ?? '', scenarioId),
    queryFn: () => getGfCharacter(characterId as string, scenarioId),
    enabled: Boolean(characterId),
    // not every role may see it
    retry: false,
    refetchOnWindowFocus: false,
  });
}

// every mutation answers with the whole row: put it into the cache as is
function useGfCharacterMutation<T>(
  characterId: string | null,
  mutationFn: (id: string, input: T) => Promise<IGfCharacter>,
  done: string,
  failed: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: T) => mutationFn(characterId as string, input),
    onSuccess: (row) => {
      queryClient.setQueryData(
        gfKeys.character(row.characterId, row.scenarioId),
        row,
      );
      // the tabs show whether a seed is written and turned on
      queryClient.invalidateQueries({
        queryKey: gfKeys.variants(row.characterId),
      });
      notifySuccess(done, done);
    },
    onError: (error) => notifyError(error, failed),
  });
}

export function useUpdateGfCharacter(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  return useGfCharacterMutation(
    characterId,
    (id, data: { card?: string; isEnabled?: boolean }) =>
      updateGfCharacter(id, data, scenarioId),
    'Saved.',
    'Unable to save.',
  );
}

export function useGenerateGfSeed(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  return useGfCharacterMutation(
    characterId,
    (id, _input: void) => generateGfSeed(id, scenarioId),
    'Seed generated.',
    'Unable to generate the seed.',
  );
}

export function useSaveGfSeed(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  return useGfCharacterMutation(
    characterId,
    (id, seed: IGfSeed) => saveGfSeed(id, seed, scenarioId),
    'Seed saved.',
    'Unable to save the seed.',
  );
}

export function useSetGfTester() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { userId: string; isTester: boolean }) =>
      setGfTester(input.userId, input.isTester),
    onSuccess: (result, input) => {
      const text = result.isTester ? 'Tester added.' : 'Tester removed.';

      // the user page shows the flag
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['user', input.userId] });
      notifySuccess(text, text);
    },
    onError: (error) => notifyError(error, 'Unable to change the tester.'),
  });
}

export function useGfChats(params: IGfChatsQuery) {
  return useQuery({
    queryKey: gfKeys.chats(params),
    queryFn: () => getGfChats(params),
    placeholderData: (previous) => previous,
  });
}

export function useGfChat(chatId: string | null) {
  return useQuery({
    queryKey: gfKeys.chat(chatId ?? ''),
    queryFn: () => getGfChat(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useGfMessages(chatId: string | null) {
  return useQuery({
    queryKey: gfKeys.messages(chatId ?? ''),
    queryFn: () => getGfMessages(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useGfCalls(chatId: string | null) {
  return useQuery({
    queryKey: gfKeys.calls(chatId ?? ''),
    queryFn: () => getGfCalls(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useGfMemory(chatId: string | null) {
  return useQuery({
    queryKey: gfKeys.memory(chatId ?? ''),
    queryFn: () => getGfMemory(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useRunGfObserver(chatId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => runGfObserver(chatId as string),
    onSuccess: (batches) => {
      // the memory, the state and the calls of the chat changed
      queryClient.invalidateQueries({ queryKey: gfKeys.chat(chatId ?? '') });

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

export function useGfScenes(chatId: string | null) {
  return useQuery({
    queryKey: gfKeys.scenes(chatId ?? ''),
    queryFn: () => getGfScenes(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useShiftGfTime(chatId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (hours: number) => shiftGfTime(chatId as string, hours),
    onSuccess: (_result, hours) => {
      queryClient.invalidateQueries({ queryKey: gfKeys.chat(chatId ?? '') });

      const text = `Clock moved ${hours} h forward: his next message comes after this pause.`;

      notifySuccess(text, text);
    },
    onError: (error) => notifyError(error, 'Unable to shift the time.'),
  });
}

export function useGfStarter(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  return useQuery({
    queryKey: gfKeys.starter(characterId ?? '', scenarioId),
    queryFn: () => getGfStarter(characterId as string, scenarioId),
    enabled: Boolean(characterId),
    retry: false,
    // the photos are made in the background: look again while some are
    refetchInterval: (query) =>
      query.state.data?.some((p) => p.status === 'generating') ? 10_000 : false,
  });
}

export function useMakeGfStarter(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (count: number) =>
      makeGfStarter(characterId as string, count, scenarioId),
    onSuccess: (result) => {
      queryClient.invalidateQueries({
        queryKey: gfKeys.starter(characterId ?? '', scenarioId),
      });

      const text = `${result.asked} photos are being made.`;

      notifySuccess(text, text);
    },
    onError: (error) => notifyError(error, 'Unable to make the photos.'),
  });
}

/** Deletes a photo of the starter set, or makes it again. */
export function useGfStarterPhoto(
  characterId: string | null,
  scenarioId: string | null = null,
) {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: gfKeys.starter(characterId ?? '', scenarioId),
    });

  const remove = useMutation({
    mutationFn: (imageId: string) =>
      removeGfStarter(characterId as string, imageId),
    onSuccess: refresh,
    onError: (error) => notifyError(error, 'Unable to delete the photo.'),
  });
  const remake = useMutation({
    mutationFn: (imageId: string) =>
      remakeGfStarter(characterId as string, imageId),
    onSuccess: refresh,
    onError: (error) => notifyError(error, 'Unable to remake the photo.'),
  });

  return { remove, remake };
}

export function useGfChatPurchases(chatId: string | null) {
  return useQuery({
    queryKey: ['gf', 'chat', chatId ?? '', 'purchases'] as const,
    queryFn: () => getGfChatPurchases(chatId as string),
    enabled: Boolean(chatId),
    retry: false,
  });
}

export function useGfChatPhotos(chatId: string | null) {
  return useQuery({
    queryKey: gfKeys.photos(chatId ?? ''),
    queryFn: () => getGfChatPhotos(chatId as string),
    enabled: Boolean(chatId),
  });
}

export function useGfAnalytics(from: string, to: string) {
  return useQuery({
    queryKey: ['gf', 'analytics', from, to] as const,
    queryFn: () => getGfAnalytics(from, to),
    placeholderData: (previous) => previous,
  });
}
