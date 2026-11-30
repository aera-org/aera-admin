import { notifyError } from '@/app/toast';
import {
  Checkbox,
  Field,
  FormRow,
  Input,
  Switch,
  Textarea,
  Typography,
} from '@/atoms';
import { FileDir } from '@/common/types';
import { FileUpload } from '@/components/molecules';

import {
  type GenerationPresetConfig,
  getTypeOptions,
} from './generationPresetConfig';
import s from './GenerationPresetForm.module.scss';
import type {
  GenerationPresetFormChange,
  GenerationPresetFormErrors,
  GenerationPresetFormValues,
} from './generationPresetFormValues';

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';

type GenerationPresetFormProps = {
  config: GenerationPresetConfig;
  values: GenerationPresetFormValues;
  errors: GenerationPresetFormErrors;
  disabled?: boolean;
  onChange: GenerationPresetFormChange;
};

export function GenerationPresetForm({
  config,
  values,
  errors,
  disabled = false,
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
    <div className={s.layout}>
      <aside className={s.side}>
        {values.example?.url ? (
          <img
            key={values.example.id}
            className={s.examplePreview}
            src={values.example.url}
            alt={values.name || 'Example'}
          />
        ) : (
          <div className={s.examplePlaceholder}>
            <Typography variant="caption" tone="muted">
              No example
            </Typography>
          </div>
        )}
        <FileUpload
          label="Example image"
          folder={FileDir.Public}
          accept={IMAGE_ACCEPT}
          value={values.example}
          onChange={(file) => onChange('example', file)}
          onError={(message) =>
            notifyError(new Error(message), 'Unable to upload example image.')
          }
          disabled={disabled}
          preview={false}
        />
        <Typography variant="caption" tone="muted">
          Shown to users when choosing. Without an example it is hidden on the
          web.
        </Typography>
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
