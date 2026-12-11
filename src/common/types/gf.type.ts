// Girlfriend mode data of a character: the card (written by hand) and the
// seed (written by a model from the card).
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
}

export interface IGfCharacter {
  characterId: string;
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
