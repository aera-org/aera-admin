import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notifyError, notifySuccess } from '@/app/toast';
import type {
  GenerationPresetCreateDto,
  GenerationPresetUpdateDto,
} from '@/common/types';

import {
  createGenerationPreset,
  deleteGenerationPreset,
  generateSceneExample,
  type GenerationPresetKind,
  type GenerationPresetsListParams,
  type GenerationPresetTypeByKind,
  getGenerationPresetDetails,
  getGenerationPresets,
  updateGenerationPreset,
} from './generationPresetsApi';

const keys = {
  all: (kind: GenerationPresetKind) => [kind] as const,
  list: (kind: GenerationPresetKind, params: GenerationPresetsListParams) =>
    [kind, params] as const,
  detail: (kind: GenerationPresetKind, id: string) =>
    [kind, 'detail', id] as const,
};

const LABELS: Record<GenerationPresetKind, string> = {
  scenes: 'Scene',
  outfits: 'Outfit',
};

export function useGenerationPresets<K extends GenerationPresetKind>(
  kind: K,
  params: GenerationPresetsListParams,
  enabled = true,
) {
  return useQuery({
    queryKey: keys.list(kind, params),
    queryFn: () => getGenerationPresets(kind, params),
    placeholderData: (previousData) => previousData,
    enabled,
  });
}

export function useGenerationPresetDetails<K extends GenerationPresetKind>(
  kind: K,
  id: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: keys.detail(kind, id ?? 'unknown'),
    queryFn: () => getGenerationPresetDetails(kind, id as string),
    enabled: Boolean(id) && enabled,
  });
}

export function useCreateGenerationPreset<K extends GenerationPresetKind>(
  kind: K,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      payload: GenerationPresetCreateDto<GenerationPresetTypeByKind[K]>,
    ) => createGenerationPreset(kind, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.all(kind) });
      notifySuccess(`${LABELS[kind]} created.`, `${LABELS[kind]} created.`);
    },
    onError: (error) => {
      notifyError(error, `Unable to create the ${LABELS[kind].toLowerCase()}.`);
    },
  });
}

export function useUpdateGenerationPreset<K extends GenerationPresetKind>(
  kind: K,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: GenerationPresetUpdateDto<GenerationPresetTypeByKind[K]>;
    }) => updateGenerationPreset(kind, id, payload),
    onSuccess: () => {
      // Root key also covers the detail query.
      queryClient.invalidateQueries({ queryKey: keys.all(kind) });
      notifySuccess(`${LABELS[kind]} updated.`, `${LABELS[kind]} updated.`);
    },
    onError: (error) => {
      notifyError(error, `Unable to update the ${LABELS[kind].toLowerCase()}.`);
    },
  });
}

export function useDeleteGenerationPreset(kind: GenerationPresetKind) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteGenerationPreset(kind, id),
    onSuccess: () => {
      // Skip detail queries: the deleted item's page is still mounted and would 404.
      queryClient.invalidateQueries({
        queryKey: keys.all(kind),
        predicate: (query) => query.queryKey[1] !== 'detail',
      });
      notifySuccess(`${LABELS[kind]} deleted.`, `${LABELS[kind]} deleted.`);
    },
    onError: (error) => {
      notifyError(error, `Unable to delete the ${LABELS[kind].toLowerCase()}.`);
    },
  });
}

export function useGenerateSceneExample() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => generateSceneExample(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.all('scenes') });
      notifySuccess('Example generated.', 'Example generated.');
    },
    onError: (error) => {
      notifyError(error, 'Unable to generate the example.');
    },
  });
}
