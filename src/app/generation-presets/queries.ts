import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { notifyError, notifySuccess } from '@/app/toast';
import type {
  GenerationPresetCreateDto,
  GenerationPresetUpdateDto,
  IGenerationPreset,
} from '@/common/types';

import {
  createGenerationPreset,
  deleteGenerationPreset,
  generateOutfitExample,
  generateSceneExample,
  type GenerationPresetKind,
  type GenerationPresetsListParams,
  type GenerationPresetTypeByKind,
  getGenerationPresetDetails,
  getGenerationPresets,
  OUTFIT_EXAMPLE_POSES,
  type OutfitExamplePose,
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

export function useGenerateOutfitExample() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, pose }: { id: string; pose: OutfitExamplePose }) =>
      generateOutfitExample(id, pose),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.all('outfits') });
      notifySuccess('Example generated.', 'Example generated.');
    },
    onError: (error) => {
      notifyError(error, 'Unable to generate the example.');
    },
  });
}

const MISSING_PAGE_SIZE = 200;
const MAX_FAILURES_IN_A_ROW = 3;

export type MissingExamplesRun = {
  phase: 'searching' | 'running' | 'done' | 'stopped' | 'error';
  /** presets without an example when the run started */
  total: number;
  /** tried so far, the failed ones too */
  processed: number;
  failed: number;
  /** name of the preset in progress */
  current: string | null;
  lastError: string | null;
};

const INITIAL_RUN: MissingExamplesRun = {
  phase: 'searching',
  total: 0,
  processed: 0,
  failed: 0,
  current: null,
  lastError: null,
};

function toMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

// the list has no "without example" filter: page through it
async function findWithoutExample(
  kind: GenerationPresetKind,
  isCancelled: () => boolean,
) {
  const missing: IGenerationPreset[] = [];
  let skip = 0;

  while (!isCancelled()) {
    const page = await getGenerationPresets(kind, {
      skip,
      take: MISSING_PAGE_SIZE,
    });
    missing.push(...page.data.filter((preset) => !preset.example));
    skip += page.data.length;
    if (page.data.length === 0 || skip >= page.total) break;
  }

  return missing;
}

// an outfit has three poses: a random one, so the catalog is not all the same
function generateExample(kind: GenerationPresetKind, id: string) {
  if (kind === 'scenes') return generateSceneExample(id);

  const poses = OUTFIT_EXAMPLE_POSES;
  const pose = poses[Math.floor(Math.random() * poses.length)].value;

  return generateOutfitExample(id, pose);
}

/**
 * While `enabled`: finds the presets without an example and generates them one
 * by one. Nothing is stored: each example is saved by its own request, so an
 * interrupted run (stop, close, reload) is continued by simply starting again.
 */
export function useGenerateMissingExamples(
  kind: GenerationPresetKind,
  enabled: boolean,
) {
  const queryClient = useQueryClient();
  const [run, setRun] = useState<MissingExamplesRun>(INITIAL_RUN);
  const [isStopping, setIsStopping] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const stopRequestedRef = useRef(false);
  // outlives a closed run: the server still finishes its request
  const inFlightRef = useRef<Promise<unknown> | null>(null);

  useEffect(() => {
    if (!enabled) return undefined;

    // set by the cleanup: this run must not start anything or touch the state
    let cancelled = false;
    stopRequestedRef.current = false;

    const start = async () => {
      setIsStopping(false);
      setRun(INITIAL_RUN);

      let missing: IGenerationPreset[];
      try {
        // reopened right after a close: let that one get its example first
        await inFlightRef.current;
        missing = await findWithoutExample(kind, () => cancelled);
      } catch (error) {
        if (!cancelled) {
          setRun({
            ...INITIAL_RUN,
            phase: 'error',
            lastError: toMessage(error, `Unable to load ${kind}.`),
          });
        }
        return;
      }
      if (cancelled) return;

      const total = missing.length;
      let processed = 0;
      let failed = 0;
      let failuresInARow = 0;
      let lastError: string | null = null;
      let phase: MissingExamplesRun['phase'] = 'done';

      for (const preset of missing) {
        if (stopRequestedRef.current) {
          phase = 'stopped';
          break;
        }

        setRun({
          phase: 'running',
          total,
          processed,
          failed,
          current: preset.name,
          lastError,
        });

        try {
          const request = generateExample(kind, preset.id);
          inFlightRef.current = request.catch(() => undefined);
          await request;
          failuresInARow = 0;
          // the gallery behind picks up the new example
          queryClient.invalidateQueries({ queryKey: keys.all(kind) });
        } catch (error) {
          failed += 1;
          failuresInARow += 1;
          lastError = toMessage(error, 'Unable to generate the example.');
        }
        processed += 1;

        if (cancelled) return;
        if (failuresInARow >= MAX_FAILURES_IN_A_ROW && processed < total) {
          phase = 'stopped';
          break;
        }
      }

      setIsStopping(false);
      setRun({ phase, total, processed, failed, current: null, lastError });
    };

    void start();

    return () => {
      cancelled = true;
    };
  }, [attempt, enabled, kind, queryClient]);

  return {
    run,
    isStopping,
    /** stops after the one in progress */
    stop: () => {
      stopRequestedRef.current = true;
      setIsStopping(true);
    },
    /** searches again: only the ones still without an example are left */
    restart: () => setAttempt((value) => value + 1),
  };
}
