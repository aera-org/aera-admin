import {
  CharacterBodyType,
  CharacterBreastSize,
  CharacterEthnicity,
  CharacterEyeColor,
  CharacterHairColor,
  CharacterHairStyle,
  CharacterPersonality,
} from '@/common/types';

const hairColorLabels: Record<CharacterHairColor, string> = {
  [CharacterHairColor.Blond]: 'Blond',
  [CharacterHairColor.Brunette]: 'Brunette',
  [CharacterHairColor.Redhead]: 'Redhead',
  [CharacterHairColor.Black]: 'Black',
  [CharacterHairColor.Pink]: 'Pink',
  [CharacterHairColor.Silver]: 'Silver',
  [CharacterHairColor.White]: 'White',
  [CharacterHairColor.Violet]: 'Violet',
  [CharacterHairColor.Red]: 'Red',
  [CharacterHairColor.Teal]: 'Teal',
  [CharacterHairColor.Blue]: 'Blue',
  [CharacterHairColor.Ombre]: 'Ombré',
};

const hairStyleLabels: Record<CharacterHairStyle, string> = {
  [CharacterHairStyle.Straight]: 'Straight',
  [CharacterHairStyle.Bangs]: 'Bangs',
  [CharacterHairStyle.Curly]: 'Curly',
  [CharacterHairStyle.Bun]: 'Bun',
  [CharacterHairStyle.Short]: 'Short',
  [CharacterHairStyle.Ponytail]: 'Ponytail',
  [CharacterHairStyle.Braids]: 'Braids',
};

const eyeColorLabels: Record<CharacterEyeColor, string> = {
  [CharacterEyeColor.Brown]: 'Brown',
  [CharacterEyeColor.Blue]: 'Blue',
  [CharacterEyeColor.Green]: 'Green',
  [CharacterEyeColor.Violet]: 'Violet',
  [CharacterEyeColor.Pink]: 'Pink',
  [CharacterEyeColor.Red]: 'Red',
  [CharacterEyeColor.Amber]: 'Amber',
  [CharacterEyeColor.Gold]: 'Gold',
  [CharacterEyeColor.Emerald]: 'Emerald',
  [CharacterEyeColor.IceBlue]: 'Ice blue',
};

const ethnicityLabels: Record<CharacterEthnicity, string> = {
  [CharacterEthnicity.Caucasian]: 'Caucasian',
  [CharacterEthnicity.Arabian]: 'Arabian',
  [CharacterEthnicity.Latina]: 'Latina',
  [CharacterEthnicity.Asian]: 'Asian',
  [CharacterEthnicity.Afro]: 'Afro',
  [CharacterEthnicity.Indian]: 'Indian',
};

const bodyTypeLabels: Record<CharacterBodyType, string> = {
  [CharacterBodyType.Skinny]: 'Skinny',
  [CharacterBodyType.Athletic]: 'Athletic',
  [CharacterBodyType.Average]: 'Average',
  [CharacterBodyType.Curvy]: 'Curvy',
  [CharacterBodyType.Bbw]: 'BBW',
};

const breastSizeLabels: Record<CharacterBreastSize, string> = {
  [CharacterBreastSize.Small]: 'Small',
  [CharacterBreastSize.Medium]: 'Medium',
  [CharacterBreastSize.Large]: 'Large',
  [CharacterBreastSize.ExtraLarge]: 'Extra large',
};

const personalityLabels: Record<CharacterPersonality, string> = {
  [CharacterPersonality.Hot]: 'Hot',
  [CharacterPersonality.Submissive]: 'Submissive',
  [CharacterPersonality.Dominant]: 'Dominant',
  [CharacterPersonality.Shy]: 'Shy',
  [CharacterPersonality.Caring]: 'Caring',
  [CharacterPersonality.Devoted]: 'Devoted',
  [CharacterPersonality.Playful]: 'Playful',
  [CharacterPersonality.Sassy]: 'Sassy',
  [CharacterPersonality.Mysterious]: 'Mysterious',
  [CharacterPersonality.Romantic]: 'Romantic',
  [CharacterPersonality.Intellectual]: 'Intellectual',
};

export const HAIR_COLOR_OPTIONS = Object.values(CharacterHairColor).map(
  (value) => ({
    value,
    label: hairColorLabels[value],
  }),
);

export const HAIR_STYLE_OPTIONS = Object.values(CharacterHairStyle).map(
  (value) => ({
    value,
    label: hairStyleLabels[value],
  }),
);

export const EYE_COLOR_OPTIONS = Object.values(CharacterEyeColor).map(
  (value) => ({
    value,
    label: eyeColorLabels[value],
  }),
);

export const ETHNICITY_OPTIONS = Object.values(CharacterEthnicity).map(
  (value) => ({
    value,
    label: ethnicityLabels[value],
  }),
);

export const BODY_TYPE_OPTIONS = Object.values(CharacterBodyType).map(
  (value) => ({
    value,
    label: bodyTypeLabels[value],
  }),
);

export const BREAST_SIZE_OPTIONS = Object.values(CharacterBreastSize).map(
  (value) => ({
    value,
    label: breastSizeLabels[value],
  }),
);

const isX = import.meta.env.VITE_PERSONALITY_ON === 'true';

export const PERSONALITY_OPTIONS = Object.values(CharacterPersonality).filter(o => isX ? true : o !== CharacterPersonality.Devoted).map(
  (value) => ({
    value,
    label: personalityLabels[value],
  }),
);

export function getHairColorLabel(value: CharacterHairColor | null | undefined) {
  return value ? hairColorLabels[value] : '-';
}

export function getHairStyleLabel(value: CharacterHairStyle | null | undefined) {
  return value ? hairStyleLabels[value] : '-';
}

export function getEyeColorLabel(value: CharacterEyeColor | null | undefined) {
  return value ? eyeColorLabels[value] : '-';
}

export function getEthnicityLabel(
  value: CharacterEthnicity | null | undefined,
) {
  return value ? ethnicityLabels[value] : '-';
}

export function getBodyTypeLabel(value: CharacterBodyType | null | undefined) {
  return value ? bodyTypeLabels[value] : '-';
}

export function getBreastSizeLabel(
  value: CharacterBreastSize | null | undefined,
) {
  return value ? breastSizeLabels[value] : '-';
}

export function getCharacterPersonalityLabel(
  value: CharacterPersonality | null | undefined,
) {
  return value ? personalityLabels[value] : '-';
}

export function formatCharacterPersonalities(
  values: CharacterPersonality[] | null | undefined,
) {
  if (!values?.length) return '-';

  return values.map((value) => getCharacterPersonalityLabel(value)).join(', ');
}
