import type {
  GenerationPresetCreateDto,
  IFile,
  IGenerationPreset,
} from '@/common/types';

export type GenerationPresetFormValues = {
  name: string;
  prompt: string;
  types: string[];
  isActive: boolean;
  isTop: boolean;
  example: IFile | null;
  nsfw: boolean;
  description: string;
  /** comma-separated */
  tags: string;
};

export type GenerationPresetFormField = keyof GenerationPresetFormValues;

export type GenerationPresetFormErrors = Partial<
  Record<GenerationPresetFormField, string>
>;

export type GenerationPresetFormChange = <F extends GenerationPresetFormField>(
  field: F,
  value: GenerationPresetFormValues[F],
) => void;

export function getEmptyGenerationPresetFormValues(): GenerationPresetFormValues {
  return {
    name: '',
    prompt: '',
    types: [],
    isActive: true,
    isTop: false,
    example: null,
    nsfw: false,
    description: '',
    tags: '',
  };
}

export function toGenerationPresetFormValues(
  data: IGenerationPreset,
): GenerationPresetFormValues {
  return {
    name: data.name ?? '',
    prompt: data.prompt ?? '',
    types: data.types ?? [],
    isActive: data.isActive,
    isTop: data.isTop ?? false,
    example: data.example ?? null,
    nsfw: data.nsfw ?? false,
    description: data.description ?? '',
    tags: (data.tags ?? []).join(', '),
  };
}

function parseTags(value: string) {
  const seen = new Set<string>();

  return value
    .split(',')
    .map((tag) => tag.trim().replace(/^#+/, '').trim())
    .filter((tag) => {
      const key = tag.toLowerCase();
      if (!tag || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function getGenerationPresetFormErrors(
  values: GenerationPresetFormValues,
): GenerationPresetFormErrors {
  const errors: GenerationPresetFormErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Enter a name.';
  } else if (values.name.trim().length > 255) {
    errors.name = 'Keep the name under 255 characters.';
  }
  if (!values.prompt.trim()) {
    errors.prompt = 'Enter a prompt.';
  }
  if (parseTags(values.tags).some((tag) => tag.length > 255)) {
    errors.tags = 'Keep each tag under 255 characters.';
  } else if (parseTags(values.tags).length > 50) {
    errors.tags = 'Use up to 50 tags.';
  }

  return errors;
}

/** A removed example and an emptied description are sent as `null` so PATCH clears them. */
export function toGenerationPresetPayload<T extends string>(
  values: GenerationPresetFormValues,
): GenerationPresetCreateDto<T> {
  return {
    name: values.name.trim(),
    prompt: values.prompt.trim(),
    types: values.types as T[],
    isActive: values.isActive,
    isTop: values.isTop,
    nsfw: values.nsfw,
    description: values.description.trim() || null,
    tags: parseTags(values.tags),
    exampleId: values.example?.id ?? null,
  };
}
