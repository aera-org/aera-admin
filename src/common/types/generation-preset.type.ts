import type { IFile } from './file.type';

/** Web generation presets: where the video takes place. */
export enum SceneType {
  BedroomHome = 'bedroom_home',
  BeachWater = 'beach_water',
  SetsScenarios = 'sets_scenarios',
  SchoolOffice = 'school_office',
  CityTravel = 'city_travel',
  FantasyScifi = 'fantasy_scifi',
  NatureOutdoors = 'nature_outdoors',
  NightlifeParty = 'nightlife_party',
}

/** Web generation presets: what the character wears. */
export enum OutfitType {
  NudeBare = 'nude_bare',
  StockingsSocks = 'stockings_socks',
  RoleplayUniforms = 'roleplay_uniforms',
  LingerieSleep = 'lingerie_sleep',
  DressesFormal = 'dresses_formal',
  Swimwear = 'swimwear',
  FetishBdsm = 'fetish_bdsm',
  Everyday = 'everyday',
  Activewear = 'activewear',
  CostumesCosplay = 'costumes_cosplay',
}

/** Scenes and outfits have the same shape, only the types differ. */
export interface IGenerationPreset<T extends string = string> {
  id: string;
  name: string;
  isActive: boolean;
  /** one of the best: first in the web catalog */
  isTop: boolean;
  nsfw: boolean;
  /** short, for users */
  description: string | null;
  types: T[];
  tags: string[];
  /** goes into the video prompt: environment for scenes, clothes for outfits */
  prompt: string;
  /** id in the partner's data, for seeded ones */
  externalId: string | null;
  exampleId: string | null;
  example: IFile | null;
  createdAt: string;
  updatedAt: string;
}

export type IScene = IGenerationPreset<SceneType>;
export type IOutfit = IGenerationPreset<OutfitType>;

export interface GenerationPresetCreateDto<T extends string = string> {
  name: string;
  prompt: string;
  types: T[];
  isActive: boolean;
  isTop: boolean;
  nsfw: boolean;
  description: string | null;
  tags: string[];
  /** null removes the example on update */
  exampleId: string | null;
}

export type GenerationPresetUpdateDto<T extends string = string> = Partial<
  GenerationPresetCreateDto<T>
>;
