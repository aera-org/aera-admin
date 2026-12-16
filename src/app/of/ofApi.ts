import { apiFetch } from '@/app/api';
import { buildApiError } from '@/app/api/apiErrors';
import type {
  IOfChatDetails,
  IOfChatList,
  IOfChatPurchases,
  IOfChatsQuery,
  IOfImage,
  IOfLlmCall,
  IOfMemory,
  IOfMessage,
  IOfObservedBatch,
  IOfPerson,
  IOfScene,
  IOfSeed,
  IOfTotals,
} from '@/common/types';

const BASE = '/admin/of';

const json = (body: unknown): RequestInit => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export async function getOfPerson(personId: string) {
  const res = await apiFetch(`${BASE}/persons/${personId}`);
  if (!res.ok) {
    throw await buildApiError(res, 'Unable to load the person.');
  }
  return (await res.json()) as IOfPerson;
}

export async function updateOfPerson(
  personId: string,
  data: { card?: string; isEnabled?: boolean; subscriptionCents?: number },
) {
  const res = await apiFetch(`${BASE}/persons/${personId}`, {
    method: 'PUT',
    ...json(data),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to save.');
  return (await res.json()) as IOfPerson;
}

export async function generateOfSeed(personId: string) {
  const res = await apiFetch(`${BASE}/persons/${personId}/seed`, {
    method: 'POST',
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to generate the seed.');
  return (await res.json()) as IOfPerson;
}

export async function saveOfSeed(personId: string, seed: IOfSeed) {
  const res = await apiFetch(`${BASE}/persons/${personId}/seed`, {
    method: 'PUT',
    ...json({ seed }),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to save the seed.');
  return (await res.json()) as IOfPerson;
}

export async function getOfPersons() {
  const res = await apiFetch(`${BASE}/persons`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the persons.');
  return (await res.json()) as IOfPerson[];
}

// a person is made from a character of the main bots: the name, the looks,
// the LoRA and the voice are taken once
export async function createOfPerson(data: { characterId: string; card?: string }) {
  const res = await apiFetch(`${BASE}/persons`, {
    method: 'POST',
    ...json(data),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to create the person.');
  return (await res.json()) as IOfPerson;
}

export async function getOfTotals(personId?: string) {
  const query = personId ? `?personId=${personId}` : '';
  const res = await apiFetch(`${BASE}/totals${query}`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the totals.');
  return (await res.json()) as IOfTotals;
}

export async function getOfChats(params: IOfChatsQuery) {
  const query = new URLSearchParams({
    skip: String(params.skip),
    take: String(params.take),
  });
  if (params.personId) query.set('personId', params.personId);
  if (params.status) query.set('status', params.status);

  const res = await apiFetch(`${BASE}/chats?${query.toString()}`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the chats.');
  return (await res.json()) as IOfChatList;
}

export async function getOfChat(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the chat.');
  return (await res.json()) as IOfChatDetails;
}

// the whole chat: loaded part by part, in order
export async function getOfMessages(chatId: string) {
  const PART = 500;
  const all: IOfMessage[] = [];

  for (;;) {
    const afterSeq = all.length ? all[all.length - 1].seq : 0;
    const res = await apiFetch(
      `${BASE}/chats/${chatId}/messages?afterSeq=${afterSeq}&take=${PART}`,
    );
    if (!res.ok) throw await buildApiError(res, 'Unable to load the messages.');

    const part = (await res.json()) as IOfMessage[];
    all.push(...part);

    if (part.length < PART) return all;
  }
}

export async function getOfCalls(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/calls`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the model calls.');
  return (await res.json()) as IOfLlmCall[];
}

export async function getOfMemory(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/memory`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the memory.');
  return (await res.json()) as IOfMemory[];
}

// waits for the model: may take a minute
export async function runOfObserver(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/observe`, {
    method: 'POST',
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to run the observer.');
  return (await res.json()) as IOfObservedBatch[];
}

export async function getOfScenes(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/scenes`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the scenes.');
  return (await res.json()) as IOfScene[];
}

export async function shiftOfTime(chatId: string, hours: number) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/time-shift`, {
    method: 'POST',
    ...json({ hours }),
  });
  if (!res.ok) throw await buildApiError(res, 'Unable to shift the time.');
  return (await res.json()) as { timeShiftSec: number };
}

export async function getOfStarter(personId: string) {
  const res = await apiFetch(`${BASE}/persons/${personId}/photos`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the photos.');
  return (await res.json()) as IOfImage[];
}

export async function makeOfStarter(personId: string, count: number) {
  const res = await apiFetch(
    `${BASE}/persons/${personId}/photos/starter`,
    { method: 'POST', ...json({ count }) },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to make the photos.');
  return (await res.json()) as { asked: number };
}

export async function removeOfStarter(personId: string, imageId: string) {
  const res = await apiFetch(
    `${BASE}/persons/${personId}/photos/${imageId}`,
    { method: 'DELETE' },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to delete the photo.');
}

export async function remakeOfStarter(personId: string, imageId: string) {
  const res = await apiFetch(
    `${BASE}/persons/${personId}/photos/${imageId}/remake`,
    { method: 'POST' },
  );
  if (!res.ok) throw await buildApiError(res, 'Unable to remake the photo.');
}

export async function getOfChatPurchases(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/purchases`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the purchases.');
  return (await res.json()) as IOfChatPurchases;
}

export async function getOfChatPhotos(chatId: string) {
  const res = await apiFetch(`${BASE}/chats/${chatId}/photos`);
  if (!res.ok) throw await buildApiError(res, 'Unable to load the photos.');
  return (await res.json()) as IOfImage[];
}
