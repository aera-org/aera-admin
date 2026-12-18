import { isX } from '@/common/is-x';
import type { ConfigScope, IConfigItem } from '@/common/types';

/** Display names for config keys. A key missing here is shown as is. */
const tokenName = isX ? 'credit' : 'air'
const tokenNameC = isX ? 'Credit' : 'Air'


export const CONFIG_LABELS: Record<ConfigScope, Record<string, string>> = {
  tg: {
    credits_price_video: `Video price, ${tokenName}`,
    energy_price_message: 'Message price, fuel',
    offer_subscription_discount:
      'First purchase offer: subscription discount, %',
    offer_air_discount: 'First purchase offer: AIR discount, %',
    offer_active_days: 'First purchase offer: sent on this active day',
    offer_auto_send: 'First purchase offer: auto-send (1 — on, 0 — off)',
    gf_pause_minutes:
      'Girlfriend mode: a silence this long in a meeting gets one reaction, minutes',
    gf_scene_close_hours:
      'Girlfriend mode: a silence this long closes the scene, hours',
    gf_ping_first_hours:
      'Girlfriend mode: she writes first after his silence this long, hours',
    gf_ping_max:
      'Girlfriend mode: her messages without his answer, then she stops',
    gf_photos_per_day:
      'Girlfriend mode: photos she sends in a chat in 24 hours',
    gf_photo_price: 'Girlfriend mode: air to open a sexy photo',
    gf_free_messages:
      'Girlfriend mode: his messages without a subscription (all his chats together)',
    gift_gate_from_scenario_subscribed:
      'Gift to go on: subscribers need it from this scenario of theirs (0 — off)',
    gift_gate_from_scenario_unsubscribed:
      'Gift to go on: users without a subscription who could go on anyway need it from this scenario (0 — off)',
    gift_gate_per_chat:
      'Gift to go on: stages it opens in a chat (1 — Undressing, 2 — and Prelude, 3 — and Sex)',
  },
  web: {
    credits_new_user: `${tokenNameC}s for new user`,
    credits_register: `${tokenNameC}s for registration`,
    feed_new_user: 'Feed size for new user',
    feed_registered_user: 'Feed size for registered user',
    credits_price_message: `Message price, ${tokenName}`,
    credits_price_video: `Video price, ${tokenName}`,
    credits_price_image: `Image price, ${tokenName}`,
    credits_price_voice: `Voice message price, ${tokenName}`,
    credits_price_generation_video_low_per_sec: `Generation video 720p, ${tokenName}s / sec`,
    credits_price_generation_video_medium_per_sec: `Generation video 1024p, ${tokenName}s / sec`,
    credits_price_generation_sound_per_sec: `Generation sound extra, ${tokenName}s / sec`,
    generation_wide_price_multiplier: 'Generation 9:16 and 16:9 price multiplier',
  },
};

/** Keys shown only for isX; hidden in the admin otherwise. */
const X_ONLY_KEYS: Record<ConfigScope, Set<string>> = {
  tg: new Set(),
  web: new Set([
    'credits_price_generation_video_low_per_sec',
    'credits_price_generation_video_medium_per_sec',
    'credits_price_generation_sound_per_sec',
    'generation_wide_price_multiplier',
  ]),
};

/** Keys hidden for isX: the feature is not there. */
const NOT_X_KEYS: Record<ConfigScope, Set<string>> = {
  tg: new Set([
    'offer_subscription_discount',
    'offer_air_discount',
    'offer_active_days',
    'offer_auto_send',
    'gift_gate_from_scenario_subscribed',
    'gift_gate_from_scenario_unsubscribed',
    'gift_gate_per_chat',
  ]),
  web: new Set(),
};

/**
 * Keys nothing reads any more. They stay in the database (the keys are an
 * enumeration there) and are not shown: a setting that changes nothing.
 */
const RETIRED_KEYS: Record<ConfigScope, Set<string>> = {
  // the girlfriend mode is open to everyone: no rollout share
  tg: new Set(['gf_share']),
  web: new Set(),
};

export function isConfigKeyVisible(scope: ConfigScope, key: string) {
  if (RETIRED_KEYS[scope].has(key)) return false;
  if (isX) return !NOT_X_KEYS[scope].has(key);

  return !X_ONLY_KEYS[scope].has(key);
}

export function getConfigLabel(scope: ConfigScope, item: IConfigItem) {
  return CONFIG_LABELS[scope][item.key] ?? item.key;
}
