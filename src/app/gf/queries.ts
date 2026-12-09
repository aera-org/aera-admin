import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';
import type { IGfCharacter, IGfSeed } from '@/common/types';

import {
  generateGfSeed,
  getGfCharacter,
  saveGfSeed,
  setGfTester,
  updateGfCharacter,
} from './gfApi';

const gfKeys = {
  character: (id: string) => ['gf', 'character', id] as const,
};

export function useGfCharacter(characterId: string | null) {
  return useQuery({
    queryKey: gfKeys.character(characterId ?? ''),
    queryFn: () => getGfCharacter(characterId as string),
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
      queryClient.setQueryData(gfKeys.character(row.characterId), row);
      notifySuccess(done, done);
    },
    onError: (error) => notifyError(error, failed),
  });
}

export function useUpdateGfCharacter(characterId: string | null) {
  return useGfCharacterMutation(
    characterId,
    (id, data: { card?: string; isEnabled?: boolean }) =>
      updateGfCharacter(id, data),
    'Saved.',
    'Unable to save.',
  );
}

export function useGenerateGfSeed(characterId: string | null) {
  return useGfCharacterMutation(
    characterId,
    (id, _input: void) => generateGfSeed(id),
    'Seed generated.',
    'Unable to generate the seed.',
  );
}

export function useSaveGfSeed(characterId: string | null) {
  return useGfCharacterMutation(
    characterId,
    (id, seed: IGfSeed) => saveGfSeed(id, seed),
    'Seed saved.',
    'Unable to save the seed.',
  );
}

export function useSetGfTester() {
  return useMutation({
    mutationFn: (input: { userId: string; isTester: boolean }) =>
      setGfTester(input.userId, input.isTester),
    onSuccess: (result) => {
      const text = result.isTester ? 'Tester added.' : 'Tester removed.';

      notifySuccess(text, text);
    },
    onError: (error) => notifyError(error, 'Unable to change the tester.'),
  });
}
