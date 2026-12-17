export interface BroadcastFilters {
  lastVisitedBefore?: Date;
  lastVisitedAfter?: Date;
  subscribed?: boolean;
  userIds?: string[];
  /** isX: promote the rvb bot to users not yet notified, in random order. */
  rvb?: boolean;
  /** Max number of recipients. */
  amount?: number;
  /** Only users who had a chat with this character (any of its scenarios). */
  characterId?: string;
  /** With characterId: only if their open chat (the last one) is with it. */
  isLast?: boolean;
  /** With characterId: only if they wrote to it the most (favorite). */
  isFavorite?: boolean;
}

export enum MessageActionType {
  Callback = 'cb',
  Url = 'url',
  App = 'app',
}

/** Broadcasts are written in English; these are the other languages of the bot. */
export const BROADCAST_I18N_LANGUAGES = ['ru', 'es', 'fr', 'de', 'it', 'pl'] as const;
export type BroadcastLanguage = (typeof BROADCAST_I18N_LANGUAGES)[number];

export const BROADCAST_LANGUAGE_NAMES: Record<BroadcastLanguage | 'en', string> = {
  en: 'English',
  ru: 'Russian',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  pl: 'Polish',
};

export interface BroadcastTranslation {
  text: string;
  /** Button labels, in the order of the actions. */
  actions: string[];
}

export type BroadcastI18n = Partial<Record<BroadcastLanguage, BroadcastTranslation>>;

interface BroadcastMessage {
  imgId?: string;
  videoId?: string;
  /** English; a user of another language gets its translation, if any. */
  text: string;
  actions?: {
    text: string;
    value: string;
    type: MessageActionType;
  }[];
  i18n?: BroadcastI18n;
}

export interface BroadcastTranslateDto {
  text: string;
  actions: string[];
}

export interface BroadcastTranslateResponse {
  translations: BroadcastI18n;
  /** Languages the model failed: their users get English. */
  failed: BroadcastLanguage[];
}

export interface BroadcastDto {
  message: BroadcastMessage;
  filters: BroadcastFilters;
}

export interface BroadcastCountResponse {
  count: number;
  /** Matched users by bot language (no language counts as en). */
  byLanguage?: Partial<Record<BroadcastLanguage | 'en', number>>;
}
