// The "of" vertical: a person (a model with a page of her own), her chats
// with fans and what they have earned. Money is in cents.
export interface IOfSeed {
  canon: string[];
  now: { text: string; inDays?: number }[];
  pace: {
    speed: 'slow' | 'medium' | 'fast';
    warms: string;
    cools: string;
    gifts: string;
  };
  voice: { style: string; examples: string[]; emojis?: string[] };
  bed?: { style: string; examples: string[] };
  openings: { label?: string; emoji?: string; premise: string; first: string }[];
}

export interface IOfPerson {
  id: string;
  name: string;
  age: number;
  emoji: string | null;
  appearance: Record<string, unknown>;
  loraId: string | null;
  voiceId: string | null;
  subscriptionCents: number;
  card: string;
  isEnabled: boolean;
  seed: IOfSeed | null;
  seededAt: string | null;
  createdAt: string;
}

export type OfChatStatus = 'active' | 'paused';

export interface IOfChat {
  id: string;
  user: { id: string; username: string | null; firstName: string | null };
  person: { id: string; name: string };
  status: OfChatStatus;
  // what the chat has earned, in cents
  totalCents: number;
  userMessages: number;
  messages: number;
  lastUserMessageAt: string | null;
  lastHerMessageAt: string | null;
  createdAt: string;
}

export interface IOfChatDetails extends IOfChat {
  openingIndex: number | null;
  timeShiftSec: number;
  // what the engine keeps for the chat: scene, look, mood, intention…
  state: Record<string, unknown>;
}

export interface IOfMessage {
  id: string;
  seq: number;
  role: 'user' | 'her';
  kind: 'text' | 'photo' | 'voice';
  text: string;
  inFrame: boolean;
  director: Record<string, unknown> | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface IOfLlmCall {
  id: string;
  kind: string;
  // his message the call was made for
  messageId: string | null;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  createdAt: string;
}

export type OfMemoryType = 'user' | 'canon' | 'boundary' | 'thread' | 'milestone';

/** One record of the memory of a chat: one statement. */
export interface IOfMemory {
  id: string;
  type: OfMemoryType;
  text: string;
  // 1 a detail, 2 worth keeping, 3 important
  weight: number;
  status: 'active' | 'retired' | 'closed' | 'replaced';
  // thread: whose it is
  who: 'he' | 'she' | 'both' | null;
  // thread: the day, YYYY-MM-DD
  due: string | null;
  // milestone: what she felt
  feeling: string | null;
  // closed: how it ended; retired: why
  outcome: string | null;
  fromSeq: number;
  toSeq: number;
  endedSeq: number | null;
  replacesId: string | null;
  createdAt: string;
}

/** What one observer call did. */
export interface IOfObservedBatch {
  fromSeq: number;
  toSeq: number;
  checkpoint: boolean;
  added: number;
  updated: number;
  retired: number;
  closed: number;
  dropped: { op: unknown; reason: string }[];
  conflict?: boolean;
}

/** A closed scene: a fantasy (kind "meeting") or a texting session. */
export interface IOfScene {
  id: string;
  kind: 'meeting' | 'texting';
  place: string | null;
  fromSeq: number;
  toSeq: number;
  startedAt: string;
  endedAt: string;
  closedBy: 'goodbye' | 'silence';
  // null until the observer has written it
  summary: string | null;
  feeling: string | null;
  ending: string | null;
}

/** A photo of hers: of a chat or of the starter set of the person. */
export interface IOfImage {
  id: string;
  kind: 'selfie' | 'moment';
  // 0 dressed, 1 lingerie or partly, 2 nude, 3 sex
  explicitness: number;
  look: string;
  place: string | null;
  action: string | null;
  pose: string | null;
  status: 'generating' | 'ready' | 'failed';
  url: string | null;
  prompt: string | null;
  error: string | null;
  isStarter: boolean;
  createdAt: string;
}

export interface IOfChatsQuery {
  skip: number;
  take: number;
  personId?: string;
  status?: OfChatStatus;
}

export interface IOfChatList {
  data: IOfChat[];
  total: number;
  skip: number;
  take: number;
}

export type OfPurchaseType = 'subscription' | 'photo' | 'voice' | 'tip';

export interface IOfPurchase {
  id: string;
  type: OfPurchaseType;
  amountCents: number;
  messageId: string | null;
  // no real money moved
  isMock: boolean;
  createdAt: string;
}

/** What he has bought in a chat, in cents. */
export interface IOfChatPurchases {
  subscription: { count: number; cents: number };
  // offered — sent covered; bought — unlocked
  photos: { offered: number; bought: number; cents: number };
  voices: { count: number; cents: number };
  tips: { count: number; cents: number };
  totalCents: number;
  list: IOfPurchase[];
}

/** What the vertical (or one person of it) has earned, in cents. */
export interface IOfTotals {
  fans: number;
  chats: number;
  // fans who bought anything besides the subscription
  buyers: number;
  subscriptionCents: number;
  photoCents: number;
  voiceCents: number;
  tipCents: number;
  totalCents: number;
}
