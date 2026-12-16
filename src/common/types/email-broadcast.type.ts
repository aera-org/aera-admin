export interface EmailBroadcastFilters {
  lastVisitedBefore?: Date;
  lastVisitedAfter?: Date;
  /** true — with an active subscription, false — without. */
  subscribed?: boolean;
  /** Web user ids. */
  userIds?: string[];
  /** Only users who had a web chat with this character. */
  characterId?: string;
  /** With characterId: only if their open chat is with it. */
  isLast?: boolean;
  /** Max number of recipients. */
  amount?: number;
}

export interface EmailBroadcastMessage {
  /** Subject, also the heading of the email. */
  subject: string;
  text: string;
  imgId: string;
  /** Button text. */
  cta: string;
  /** Button link: absolute, or a path of the web app (/chats). */
  url: string;
  /** Promo code shown in the email. */
  code?: string;
}

export interface EmailBroadcastDto {
  message: EmailBroadcastMessage;
  filters: EmailBroadcastFilters;
}

export interface EmailBroadcastTestDto {
  message: EmailBroadcastMessage;
  emails: string[];
}

export interface EmailBroadcastResponse {
  success: boolean;
  broadcastId: string | null;
  count: number;
}

export interface EmailBroadcastTestResponse {
  success: boolean;
  count: number;
  /** false when the backend runs with EMAIL_OFF. */
  sent: boolean;
}
