import {
  Checkbox,
  Field,
  FormRow,
  Input,
  Switch,
  Textarea,
} from '@/atoms';

import {
  type GenerationPresetConfig,
  getTypeOptions,
} from './generationPresetConfig';
import { GenerationPresetExample } from './GenerationPresetExample';
import s from './GenerationPresetForm.module.scss';
import type {
  GenerationPresetFormChange,
  GenerationPresetFormErrors,
  GenerationPresetFormValues,
} from './generationPresetFormValues';

type GenerationPresetFormProps = {
  config: GenerationPresetConfig;
  values: GenerationPresetFormValues;
  errors: GenerationPresetFormErrors;
  disabled?: boolean;
  /** in a drawer: a narrower example column */
  compact?: boolean;
  onChange: GenerationPresetFormChange;
};

export function GenerationPresetForm({
  config,
  values,
  errors,
  disabled = false,
  compact = false,
  onChange,
}: GenerationPresetFormProps) {
  const id = (field: string) => `${config.name}-${field}`;

  const toggleType = (type: string, checked: boolean) => {
    onChange(
      'types',
      checked
        ? [...values.types, type]
        : values.types.filter((t) => t !== type),
    );
  };

  return (
    <div className={compact ? `${s.layout} ${s.compact}` : s.layout}>
      <aside className={s.side}>
        <GenerationPresetExample
          value={values.example}
          alt={values.name || 'Example'}
          disabled={disabled}
          onChange={(file) => onChange('example', file)}
        />
      </aside>

      <div className={s.fields}>
        <FormRow columns={2}>
          <Field label="Name" labelFor={id('name')} error={errors.name}>
            <Input
              id={id('name')}
              size="sm"
              value={values.name}
              onChange={(event) => onChange('name', event.target.value)}
              placeholder={config.namePlaceholder}
              disabled={disabled}
              fullWidth
            />
          </Field>

          <Field label="Status" labelFor={id('is-active')}>
            <div className={s.flags}>
              <Switch
                id={id('is-active')}
                checked={values.isActive}
                onChange={(event) => onChange('isActive', event.target.checked)}
                label={values.isActive ? 'Active' : 'Inactive'}
                disabled={disabled}
              />
              <Checkbox
                id={id('top')}
                checked={values.isTop}
                onChange={(event) => onChange('isTop', event.target.checked)}
                label="Top"
                disabled={disabled}
              />
              <Checkbox
                id={id('nsfw')}
                checked={values.nsfw}
                onChange={(event) => onChange('nsfw', event.target.checked)}
                label="NSFW"
                disabled={disabled}
              />
            </div>
          </Field>
        </FormRow>

        <Field
          label="Types"
          hint="Filters on the web. Optional."
          error={errors.types}
        >
          <div className={s.types}>
            {getTypeOptions(config).map((option) => (
              <Checkbox
                key={option.value}
                id={id(`type-${option.value}`)}
                checked={values.types.includes(option.value)}
                onChange={(event) =>
                  toggleType(option.value, event.target.checked)
                }
                label={option.label}
                disabled={disabled}
              />
            ))}
          </div>
        </Field>

        <Field
          label={config.promptLabel}
          labelFor={id('prompt')}
          hint={config.promptHint}
          error={errors.prompt}
        >
          <Textarea
            id={id('prompt')}
            size="sm"
            value={values.prompt}
            onChange={(event) => onChange('prompt', event.target.value)}
            rows={4}
            placeholder={config.promptPlaceholder}
            disabled={disabled}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            fullWidth
          />
        </Field>

        <Field
          label="Description"
          labelFor={id('description')}
          hint="Short, for users. Optional."
        >
          <Textarea
            id={id('description')}
            size="sm"
            value={values.description}
            onChange={(event) => onChange('description', event.target.value)}
            rows={2}
            disabled={disabled}
            fullWidth
          />
        </Field>

        <Field
          label="Tags"
          labelFor={id('tags')}
          hint="Comma-separated. Optional."
          error={errors.tags}
        >
          <Input
            id={id('tags')}
            size="sm"
            value={values.tags}
            onChange={(event) => onChange('tags', event.target.value)}
            placeholder="tropical, sunset, cozy"
            disabled={disabled}
            fullWidth
          />
        </Field>
      </div>
    </div>
  );
}
