// Girlfriend mode data of a character, one per scenario of hers (the seed is
// written by a model from the scenario, the card too) and one more without a
// scenario: the ordinary one, a card written by hand and a seed from it.
export interface IGfSeed {
  canon: string[];
  now: { text: string; inDays?: number }[];
  pace: {
    speed: 'slow' | 'medium' | 'fast';
    warms: string;
    cools: string;
    gifts: string;
  };
  voice: { style: string; examples: string[] };
  openings: { premise: string; first: string }[];
  // how she looks and dresses: the seed of a scenario has it; lingerie — what
  // she is down to on a lingerie photo (seeds written before it have none)
  look?: {
    appearance: string;
    style: string;
    signature: string;
    home: string;
    lingerie?: string;
  };
}

/** One way a chat with her can start, and what the mode has for it. */
export interface IGfVariant {
  /** null — the ordinary one */
  scenarioId: string | null;
  name: string | null;
  emoji: string | null;
  hasSeed: boolean;
  isEnabled: boolean;
  seededAt: string | null;
}

export interface IGfCharacter {
  characterId: string;
  /** the scenario this seed is written from; null — the ordinary one */
  scenarioId: string | null;
  card: string;
  isEnabled: boolean;
  seed: IGfSeed | null;
  seededAt: string | null;
}

export type GfChatStatus = 'active' | 'paused';

export interface IGfChat {
  id: string;
  user: { id: string; username: string | null };
  character: { id: string; name: string };
  status: GfChatStatus;
  // made by the simulated user
  isSimulation: boolean;
  userMessages: number;
  messages: number;
  lastUserMessageAt: string | null;
  lastHerMessageAt: string | null;
  createdAt: string;
}

export interface IGfChatDetails extends IGfChat {
  openingIndex: number | null;
  timeShiftSec: number;
  // what the engine keeps for the chat: scene, look, mood, intention…
  state: Record<string, unknown>;
}

export interface IGfMessage {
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

export interface IGfLlmCall {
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

export type GfMemoryType = 'user' | 'canon' | 'boundary' | 'thread' | 'milestone';

/** One record of the memory of a chat: one statement. */
export interface IGfMemory {
  id: string;
  type: GfMemoryType;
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
export interface IGfObservedBatch {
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

/** A closed scene: a meeting or a texting session, with its record. */
export interface IGfScene {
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

/** A photo of hers: of a chat or of the starter set of the character. */
export interface IGfImage {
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

export interface IGfChatsQuery {
  skip: number;
  take: number;
  // undefined — both
  isSimulation?: boolean;
  status?: GfChatStatus;
}

export interface IGfChatList {
  data: IGfChat[];
  total: number;
  skip: number;
  take: number;
}

/** The numbers of the mode for a period. */
export interface IGfAnalytics {
  from: string;
  to: string;
  users: number;
  returns: { day: number; eligible: number; returned: number; share: number }[];
  messagesPerActiveDay: number;
  activeDaysFirst14: number;
  pings: { reason: string; sent: number; answered: number; share: number }[];
  slower: { chats: number; left: number; share: number };
  money: {
    reachedLimit: number;
    subscribed: number;
    photosOpened: number;
    voices: number;
    gifts: number;
    // Paid with stars from the mode, against those who wrote in it in the
    // period. Spending air inside the mode is not a transaction here.
    paid: {
      activeUsers: number;
      activeChats: number;
      transactions: number;
      customers: number;
      payingChats: number;
      stars: number;
      subscriptionStars: number;
      airStars: number;
      otherStars: number;
      usd: number;
      // customers among those who wrote; chats with a payment among chats
      userConversion: number;
      chatConversion: number;
      // stars per person who wrote, and per customer
      arpu: number;
      arpc: number;
      transactionsPerCustomer: number;
      // customers of the period with two payments from the mode or more
      repeatCustomers: number;
      repeatShare: number;
    };
    // by the paywall the purchase came from; null — not from a paywall
    paidByPaywall: {
      paywall: string | null;
      payments: number;
      payers: number;
      stars: number;
    }[];
    // his messages in the mode before his first payment from it
    firstPayment: { customers: number; median: number; average: number };
    paidByCharacter: {
      characterId: string;
      name: string;
      payments: number;
      payers: number;
      stars: number;
    }[];
  };
  photos: { made: number; failed: number; share: number };
}

/** What he has bought in a chat; the air is counted at today's prices. */
export interface IGfChatPurchases {
  subscription: { active: boolean; until: string | null };
  gifts: { count: number; air: number; names: string[] };
  voices: { count: number; air: number };
  // paid — sent covered; bought — opened for air
  photos: { paid: number; bought: number; air: number };
}
