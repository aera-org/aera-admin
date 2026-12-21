import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type {
  IGfAnalytics,
  IGfCharacter,
  IGfChatDetails,
  IGfChatList,
  IGfChatPurchases,
  IGfChatsQuery,
  IGfImage,
  IGfLlmCall,
  IGfMemory,
  IGfMessage,
  IGfObservedBatch,
  IGfScene,
  IGfSeed,
  IGfVariant,
} from '@/common/types';

const BASE = '/admin/gf';

const json = (body: unknown): RequestInit => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** Which of her seeds a request is about: a scenario, or the ordinary one. */
const of = (scenarioId?: string | null) =>
  scenarioId ? `?scenarioId=${scenarioId}` : '';

export async function getGfVariants(characterId: string) {
  const res = await apiFetch(`${BASE}/characters/${characterId}/variants`);
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to load the girlfriend mode data.');
  }
  return (await res.json()) as IGfVariant[];
}

export async function seedMissingGf() {
  const res = await apiFetch(`${BASE}/seeds/missing`, { method: 'POST' });
  if (!res.ok) throw await buildApiError(res, 'Unable to start.');
  // lingerie — older seeds that get her lingerie filled in (absent on an
  // older backend)
  return (await res.json()) as { started: number; lingerie?: number };
}

export async function getGfCharacter(
  characterId: string,
  scenarioId?: string | null,
) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}${of(scenarioId)}`,
  );
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to load the girlfriend mode data.');
  }
  return (await res.json()) as IGfCharacter;
}

export async function updateGfCharacter(
  characterId: string,
  data: { card?: string; isEnabled?: boolean },
  scenarioId?: string | null,
) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}${of(scenarioId)}`,
    { method: 'PUT', ...json(data) },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to save.');
  return (await res.json()) as IGfCharacter;
}

export async function generateGfSeed(
  characterId: string,
  scenarioId?: string | null,
) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}/seed${of(scenarioId)}`,
    { method: 'POST' },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to generate the seed.');
  return (await res.json()) as IGfCharacter;
}

export async function saveGfSeed(
  characterId: string,
  seed: IGfSeed,
  scenarioId?: string | null,
) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}/seed${of(scenarioId)}`,
    { method: 'PUT', ...json({ seed }) },
  );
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

export async function getGfChats(params: IGfChatsQuery) {
  const query = new URLSearchParams({
    skip: String(params.skip),
    take: String(params.take),
  });
  if (params.isSimulation !== undefined) {
    query.set('isSimulation', String(params.isSimulation));
  }
  if (params.status) query.set('status', params.status);

  const res = await apiFetch(`${BASE}/chats?${query.toString()}`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the chats.');
  return (await res.json()) as IGfChatList;
}

export async function getGfChat(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the chat.');
  return (await res.json()) as IGfChatDetails;
}

// the whole chat: loaded part by part, in order
export async function getGfMessages(chatId: string) {
  const PART = 500;
  const all: IGfMessage[] = [];

  for (;;) {
    const afterSeq = all.length ? all[all.length - 1].seq : 0;
    const res = await apiFetch(
      `${BASE}/chats/${chatId}/messages?afterSeq=${afterSeq}&take=${PART}`,
    );
    if (!res.ok) throw await buildApiError(res, 'Unable to load the messages.');

    const part = (await res.json()) as IGfMessage[];
    all.push(...part);

    if (part.length < PART) return all;
  }
}

export async function getGfCalls(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/calls`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the model calls.');
  return (await res.json()) as IGfLlmCall[];
}

export async function getGfMemory(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/memory`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the memory.');
  return (await res.json()) as IGfMemory[];
}

// waits for the model: may take a minute
export async function runGfObserver(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/observe`, {
    method: 'POST',
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to run the observer.');
  return (await res.json()) as IGfObservedBatch[];
}

export async function getGfScenes(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/scenes`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the scenes.');
  return (await res.json()) as IGfScene[];
}

// testers' and simulated chats only: the backend refuses the rest
export async function shiftGfTime(chatId: string, hours: number) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/time-shift`, {
    method: 'POST',
    ...json({ hours }),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to shift the time.');
  return (await res.json()) as { timeShiftSec: number };
}

export async function getGfStarter(
  characterId: string,
  scenarioId?: string | null,
) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}/photos${of(scenarioId)}`,
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to load the photos.');
  return (await res.json()) as IGfImage[];
}

export async function makeGfStarter(
  characterId: string,
  count: number,
  scenarioId?: string | null,
) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}/photos/starter${of(scenarioId)}`,
    { method: 'POST', ...json({ count }) },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to make the photos.');
  return (await res.json()) as { asked: number };
}

export async function removeGfStarter(characterId: string, imageId: string) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}/photos/${imageId}`,
    { method: 'DELETE' },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to delete the photo.');
}

export async function remakeGfStarter(characterId: string, imageId: string) {
  const res = await apiFetch(
    `${BASE}/characters/${characterId}/photos/${imageId}/remake`,
    { method: 'POST' },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to remake the photo.');
}

export async function getGfChatPurchases(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/purchases`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the purchases.');
  return (await res.json()) as IGfChatPurchases;
}

export async function getGfChatPhotos(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/photos`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the photos.');
  return (await res.json()) as IGfImage[];
}

export async function getGfAnalytics(from: string, to: string) {
  const query = new URLSearchParams({ from, to });
  const res = await apiFetch(`${BASE}/analytics?${query.toString()}`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the numbers.');
  return (await res.json()) as IGfAnalytics;
}
