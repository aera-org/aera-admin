import type { GenerationPresetKind } from '@/app/generation-presets';
import { OutfitType, SceneType } from '@/common/types';

export type GenerationPresetConfig = {
  kind: GenerationPresetKind;
  path: string;
  /** "Scenes" */
  title: string;
  /** "scene" */
  name: string;
  typeLabels: Record<string, string>;
  namePlaceholder: string;
  promptLabel: string;
  promptHint: string;
  promptPlaceholder: string;
  /** scenes: the example can be generated from the "scene" prompt */
  canGenerateExample: boolean;
  /** "Generate missing" on the list; an outfit gets a random pose */
  canGenerateMissing: boolean;
};

const SCENE_TYPE_LABELS: Record<SceneType, string> = {
  [SceneType.BedroomHome]: 'Bedroom & Home',
  [SceneType.BeachWater]: 'Beach & Water',
  [SceneType.SetsScenarios]: 'Sets & Scenarios',
  [SceneType.SchoolOffice]: 'School & Office',
  [SceneType.CityTravel]: 'City & Travel',
  [SceneType.FantasyScifi]: 'Fantasy & Sci-Fi',
  [SceneType.NatureOutdoors]: 'Nature & Outdoors',
  [SceneType.NightlifeParty]: 'Nightlife & Party',
};

const OUTFIT_TYPE_LABELS: Record<OutfitType, string> = {
  [OutfitType.NudeBare]: 'Nude & Bare',
  [OutfitType.StockingsSocks]: 'Stockings & Socks',
  [OutfitType.RoleplayUniforms]: 'Roleplay & Uniforms',
  [OutfitType.LingerieSleep]: 'Lingerie & Sleep',
  [OutfitType.DressesFormal]: 'Dresses & Formal',
  [OutfitType.Swimwear]: 'Swimwear',
  [OutfitType.FetishBdsm]: 'Fetish & BDSM',
  [OutfitType.Everyday]: 'Everyday',
  [OutfitType.Activewear]: 'Activewear',
  [OutfitType.CostumesCosplay]: 'Costumes & Cosplay',
};

export const SCENE_CONFIG: GenerationPresetConfig = {
  kind: 'scenes',
  path: '/scenes',
  title: 'Scenes',
  name: 'scene',
  typeLabels: SCENE_TYPE_LABELS,
  namePlaceholder: 'Sunny beach',
  promptLabel: 'Prompt',
  promptHint:
    'Environment in the video prompt. Also goes into the example image prompt.',
  promptPlaceholder:
    'sunny tropical beach, white sand, turquoise water, palm trees',
  canGenerateExample: true,
  canGenerateMissing: true,
};

export const OUTFIT_CONFIG: GenerationPresetConfig = {
  kind: 'outfits',
  path: '/outfits',
  title: 'Outfits',
  name: 'outfit',
  typeLabels: OUTFIT_TYPE_LABELS,
  namePlaceholder: 'Black lace lingerie',
  promptLabel: 'Prompt',
  promptHint: 'Clothes of the character in the video prompt.',
  promptPlaceholder: 'black lace lingerie set, sheer stockings',
  canGenerateExample: false,
  canGenerateMissing: true,
};

export function getTypeOptions(config: GenerationPresetConfig) {
  return Object.entries(config.typeLabels).map(([value, label]) => ({
    label,
    value,
  }));
}
