import { OUTFIT_CONFIG, SCENE_CONFIG } from './generationPresetConfig';
import { GenerationPresetCreatePage } from './GenerationPresetCreatePage';
import { GenerationPresetsPage } from './GenerationPresetsPage';

// Web generation presets: scenes and outfits share the pages.

export function ScenesPage() {
  return <GenerationPresetsPage config={SCENE_CONFIG} />;
}

export function SceneCreatePage() {
  return <GenerationPresetCreatePage config={SCENE_CONFIG} />;
}

export function OutfitsPage() {
  return <GenerationPresetsPage config={OUTFIT_CONFIG} />;
}

export function OutfitCreatePage() {
  return <GenerationPresetCreatePage config={OUTFIT_CONFIG} />;
}
