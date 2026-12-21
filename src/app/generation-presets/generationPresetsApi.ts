import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type {
  GenerationPresetCreateDto,
  GenerationPresetUpdateDto,
  IOutfit,
  IScene,
} from '@/common/types';

import type { PaginatedResponse } from '../paginated-response.type';

/** Admin path of the preset; scenes and outfits share the API shape. */
export type GenerationPresetKind = 'scenes' | 'outfits';

export type GenerationPresetByKind = {
  scenes: IScene;
  outfits: IOutfit;
};

export type GenerationPresetTypeByKind = {
  [K in GenerationPresetKind]: GenerationPresetByKind[K]['types'][number];
};

export type GenerationPresetsListParams = {
  search?: string;
  types?: string[];
  isActive?: boolean;
  nsfw?: boolean;
  skip?: number;
  take?: number;
};

const NAMES: Record<GenerationPresetKind, string> = {
  scenes: 'scene',
  outfits: 'outfit',
};

export async function getGenerationPresets<K extends GenerationPresetKind>(
  kind: K,
  params: GenerationPresetsListParams,
) {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.types?.length) query.set('types', params.types.join(','));
  if (typeof params.isActive === 'boolean') {
    query.set('isActive', String(params.isActive));
  }
  if (typeof params.nsfw === 'boolean') query.set('nsfw', String(params.nsfw));
  if (typeof params.skip === 'number') query.set('skip', String(params.skip));
  if (typeof params.take === 'number') query.set('take', String(params.take));

  const suffix = query.toString();
  const res = await apiFetch(`/admin/${kind}${suffix ? `?${suffix}` : ''}`);
  if (!res.ok) {
    throw await buildApiError(res, `Unable to load ${kind}.`);
  }
  return (await res.json()) as PaginatedResponse<GenerationPresetByKind[K]>;
}

export async function getGenerationPresetDetails<
  K extends GenerationPresetKind,
>(kind: K, id: string) {
  const res = await apiFetch(`/admin/${kind}/${id}`);
  if (!res.ok) {
    throw await buildApiError(res, `Unable to load the ${NAMES[kind]}.`);
  }
  return (await res.json()) as GenerationPresetByKind[K];
}

export async function createGenerationPreset<K extends GenerationPresetKind>(
  kind: K,
  payload: GenerationPresetCreateDto<GenerationPresetTypeByKind[K]>,
) {
  const res = await apiFetch(`/admin/${kind}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await buildApiError(res, `Unable to create the ${NAMES[kind]}.`);
  }
  return (await res.json()) as GenerationPresetByKind[K];
}

export async function updateGenerationPreset<K extends GenerationPresetKind>(
  kind: K,
  id: string,
  payload: GenerationPresetUpdateDto<GenerationPresetTypeByKind[K]>,
) {
  const res = await apiFetch(`/admin/${kind}/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw await buildApiError(res, `Unable to update the ${NAMES[kind]}.`);
  }
  return (await res.json()) as GenerationPresetByKind[K];
}

export async function deleteGenerationPreset(
  kind: GenerationPresetKind,
  id: string,
) {
  const res = await apiFetch(`/admin/${kind}/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    throw await buildApiError(res, `Unable to delete the ${NAMES[kind]}.`);
  }
}

/** 3:4 image from the "scene" prompt; replaces the example. Takes a while. */
export async function generateSceneExample(id: string) {
  const res = await apiFetch(`/admin/scenes/${id}/generate-example`, {
    method: 'POST',
  });
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to generate the example.');
  }
  return (await res.json()) as IScene;
}

/** Pose of the model on the example of an outfit. */
export const OUTFIT_EXAMPLE_POSES = [
  { value: 'front', label: 'Front' },
  { value: 'back', label: 'Back' },
  { value: 'kneel', label: 'Kneel' },
] as const;

export type OutfitExamplePose = (typeof OUTFIT_EXAMPLE_POSES)[number]['value'];

/** 3:4 image of the outfit in the pose; replaces the example. Takes a while. */
export async function generateOutfitExample(
  id: string,
  pose: OutfitExamplePose,
) {
  const res = await apiFetch(`/admin/outfits/${id}/generate-example`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pose }),
  });
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to generate the example.');
  }
  return (await res.json()) as IOutfit;
}
