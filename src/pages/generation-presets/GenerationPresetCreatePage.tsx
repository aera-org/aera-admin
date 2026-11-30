import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useCreateGenerationPreset } from '@/app/generation-presets';
import { PlusIcon } from '@/assets/icons';
import { Button, Container, Stack, Typography } from '@/atoms';
import { AppShell } from '@/components/templates';

import type { GenerationPresetConfig } from './generationPresetConfig';
import { GenerationPresetForm } from './GenerationPresetForm';
import s from './GenerationPresetFormPage.module.scss';
import {
  type GenerationPresetFormChange,
  type GenerationPresetFormValues,
  getEmptyGenerationPresetFormValues,
  getGenerationPresetFormErrors,
  toGenerationPresetPayload,
} from './generationPresetFormValues';

type GenerationPresetCreatePageProps = {
  config: GenerationPresetConfig;
};

export function GenerationPresetCreatePage({
  config,
}: GenerationPresetCreatePageProps) {
  const navigate = useNavigate();
  const createMutation = useCreateGenerationPreset(config.kind);
  const [values, setValues] = useState<GenerationPresetFormValues>(
    getEmptyGenerationPresetFormValues,
  );
  const [showErrors, setShowErrors] = useState(false);

  const allErrors = useMemo(
    () => getGenerationPresetFormErrors(values),
    [values],
  );
  const errors = showErrors ? allErrors : {};
  const isValid = Object.keys(allErrors).length === 0;

  const handleChange: GenerationPresetFormChange = (field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const handleCreate = async () => {
    if (!isValid) {
      setShowErrors(true);
      return;
    }

    const created = await createMutation.mutateAsync(
      toGenerationPresetPayload(values),
    );
    // scenes: open it, so the example can be generated
    navigate(
      config.canGenerateExample ? `${config.path}/${created.id}` : config.path,
    );
  };

  const title = `Create ${config.name}`;

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <Typography variant="h2">{title}</Typography>
          </div>
          <Button variant="ghost" onClick={() => navigate(config.path)}>
            Back to {config.kind}
          </Button>
        </div>

        <Stack gap="16px" className={s.form}>
          <GenerationPresetForm
            config={config}
            values={values}
            errors={errors}
            onChange={handleChange}
            disabled={createMutation.isPending}
          />

          <div className={s.actions}>
            <Button
              variant="secondary"
              onClick={() => navigate(config.path)}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              iconLeft={<PlusIcon />}
              onClick={handleCreate}
              loading={createMutation.isPending}
              disabled={!isValid || createMutation.isPending}
            >
              {title}
            </Button>
          </div>
        </Stack>
      </Container>
    </AppShell>
  );
}
