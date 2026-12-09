import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type { IGfCharacter, IGfSeed } from '@/common/types';

const BASE = '/admin/gf';

const json = (body: unknown): RequestInit => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export async function getGfCharacter(characterId: string) {
  const res = await apiFetch(`${BASE}/characters/${characterId}`);
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to load the girlfriend mode data.');
  }
  return (await res.json()) as IGfCharacter;
}

export async function updateGfCharacter(
  characterId: string,
  data: { card?: string; isEnabled?: boolean },
) {
  const res = await apiFetch(`${BASE}/characters/${characterId}`, {
    method: 'PUT',
    ...json(data),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to save.');
  return (await res.json()) as IGfCharacter;
}

export async function generateGfSeed(characterId: string) {
  const res = await apiFetch(`${BASE}/characters/${characterId}/seed`, {
    method: 'POST',
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to generate the seed.');
  return (await res.json()) as IGfCharacter;
}

export async function saveGfSeed(characterId: string, seed: IGfSeed) {
  const res = await apiFetch(`${BASE}/characters/${characterId}/seed`, {
    method: 'PUT',
    ...json({ seed }),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to save the seed.');
  return (await res.json()) as IGfCharacter;
}

export async function setGfTester(userId: string, isTester: boolean) {
  const res = await apiFetch(`${BASE}/testers`, {
    method: 'POST',
    ...json({ userId, isTester }),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to change the tester.');
  return (await res.json()) as { userId: string; isTester: boolean };
}
