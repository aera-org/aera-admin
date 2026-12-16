import type { CharacterType } from './character.type';
import type { IPlan } from './plan.type';
import type { ITgUser } from './tg-user.type';

export interface IPayment {
  id: string;
  amount: number;
  character: {
    id: string;
    name: string;
    type: CharacterType;
  } | null;
  scenario: {
    id: string;
    name: string;
  } | null;
  user: ITgUser;
  plan: IPlan;
  ref: string | null;
  // paid from the girlfriend mode: the chat of the mode; the character is
  // then the girl of that chat and there is no scenario
  gfChatId: string | null;
  // the paywall the purchase came from; null — not from a paywall
  paywall: string | null;
  createdAt: string;
}

export interface PaymentsQuery {
  planId?: string;
  userId?: string;
  characterId?: string;
  scenarioId?: string;
  ref?: string;
  // where it was paid from: the girlfriend mode, or everything else
  source?: 'gf' | 'scenario';
  createdAfter?: string;
  createdBefore?: string;
  order?: 'ASC' | 'DESC';
  skip?: number;
  take?: number;
}
