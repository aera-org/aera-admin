import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  OUTFIT_EXAMPLE_POSES,
  type OutfitExamplePose,
  useDeleteGenerationPreset,
  useGenerateOutfitExample,
  useGenerateSceneExample,
  useGenerationPresetDetails,
  useUpdateGenerationPreset,
} from '@/app/generation-presets';
import {
  Alert,
  Button,
  Container,
  FormRow,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';
import { ConfirmModal } from '@/components/molecules/confirm-modal/ConfirmModal';
import { AppShell } from '@/components/templates';

import type { GenerationPresetConfig } from './generationPresetConfig';
import { GenerationPresetForm } from './GenerationPresetForm';
import s from './GenerationPresetFormPage.module.scss';
import {
  type GenerationPresetFormChange,
  type GenerationPresetFormValues,
  getEmptyGenerationPresetFormValues,
  getGenerationPresetFormErrors,
  toGenerationPresetFormValues,
  toGenerationPresetPayload,
} from './generationPresetFormValues';

type GenerationPresetUpdatePageProps = {
  config: GenerationPresetConfig;
};

export function GenerationPresetUpdatePage({
  config,
}: GenerationPresetUpdatePageProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const presetId = id ?? '';
  const {
    data,
    error,
    isLoading,
    refetch: refetchDetails,
  } = useGenerationPresetDetails(config.kind, presetId, Boolean(presetId));
  const updateMutation = useUpdateGenerationPreset(config.kind);
  const deleteMutation = useDeleteGenerationPreset(config.kind);
  const generateMutation = useGenerateSceneExample();
  const generateOutfitMutation = useGenerateOutfitExample();

  const [draft, setDraft] = useState<{
    id: string;
    values: GenerationPresetFormValues;
  } | null>(null);
  const [showErrorsForId, setShowErrorsForId] = useState<string | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const isDirty = Boolean(data && draft?.id === data.id);

  const values = useMemo(() => {
    if (!data) return getEmptyGenerationPresetFormValues();
    if (draft?.id === data.id) return draft.values;
    return toGenerationPresetFormValues(data);
  }, [data, draft]);

  const allErrors = useMemo(
    () => getGenerationPresetFormErrors(values),
    [values],
  );
  const errors = showErrorsForId === data?.id ? allErrors : {};
  const isValid = Object.keys(allErrors).length === 0;

  const handleChange: GenerationPresetFormChange = (field, value) => {
    if (!data) return;
    setDraft({ id: data.id, values: { ...values, [field]: value } });
  };

  const handleUpdate = async () => {
    if (!data) return;

    if (!isValid) {
      setShowErrorsForId(data.id);
      return;
    }

    await updateMutation.mutateAsync({
      id: data.id,
      payload: toGenerationPresetPayload(values),
    });
    setDraft(null);
    setShowErrorsForId(null);
  };

  const handleDelete = async () => {
    if (!data) return;
    await deleteMutation.mutateAsync(data.id);
    setIsDeleteOpen(false);
    navigate(config.path);
  };

  // the example is made from the saved name and prompt
  const handleGenerate = async () => {
    if (!data || isDirty) return;
    await generateMutation.mutateAsync(data.id);
  };

  const handleGenerateOutfit = async (pose: OutfitExamplePose) => {
    if (!data || isDirty) return;
    await generateOutfitMutation.mutateAsync({ id: data.id, pose });
  };

  const isBusy =
    updateMutation.isPending ||
    deleteMutation.isPending ||
    generateMutation.isPending ||
    generateOutfitMutation.isPending;

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <Typography variant="h2">Update {config.name}</Typography>
          </div>
          <div className={s.headerActions}>
            {config.canGenerateExample && data ? (
              <Button
                variant="secondary"
                onClick={handleGenerate}
                loading={generateMutation.isPending}
                disabled={isBusy || isDirty}
                title={
                  isDirty
                    ? 'Save changes first: the example is made from the saved prompt.'
                    : 'Generates a 3:4 image from the "Scene Example" prompt and sets it as the example.'
                }
              >
                {data.example ? 'Regenerate example' : 'Generate example'}
              </Button>
            ) : null}
            {config.kind === 'outfits' && data
              ? OUTFIT_EXAMPLE_POSES.map((pose) => (
                  <Button
                    key={pose.value}
                    variant="secondary"
                    onClick={() => handleGenerateOutfit(pose.value)}
                    loading={
                      generateOutfitMutation.isPending &&
                      generateOutfitMutation.variables?.pose === pose.value
                    }
                    disabled={isBusy || isDirty}
                    title={
                      isDirty
                        ? 'Save changes first: the example is made from the saved prompt.'
                        : `Generates a 3:4 image of the outfit in the "${pose.label}" pose and sets it as the example.`
                    }
                  >
                    {pose.label}
                  </Button>
                ))
              : null}
            <Button variant="secondary" onClick={() => navigate(config.path)}>
              Back to {config.kind}
            </Button>
          </div>
        </div>

        {error ? (
          <Stack className={s.state} gap="12px">
            <Alert
              title={`Unable to load ${config.name}`}
              description={
                error instanceof Error ? error.message : 'Please try again.'
              }
              tone="warning"
            />
            {!data ? (
              <Button variant="secondary" onClick={() => refetchDetails()}>
                Retry
              </Button>
            ) : null}
          </Stack>
        ) : null}

        {!data && isLoading ? (
          <Stack gap="16px" className={s.form}>
            <FormRow columns={2}>
              <Skeleton width={220} height={36} />
              <Skeleton width={220} height={36} />
            </FormRow>
            <Skeleton width={640} height={120} />
            <Skeleton width={640} height={140} />
          </Stack>
        ) : null}

        {data ? (
          <Stack gap="16px" className={s.form}>
            <GenerationPresetForm
              config={config}
              values={values}
              errors={errors}
              onChange={handleChange}
              disabled={isBusy}
            />

            <div className={s.actions}>
              <Button
                variant="ghost"
                tone="danger"
                onClick={() => setIsDeleteOpen(true)}
                disabled={isBusy}
              >
                Delete
              </Button>
              <Button
                onClick={handleUpdate}
                loading={updateMutation.isPending}
                disabled={!isValid || isBusy}
              >
                Save changes
              </Button>
            </div>
          </Stack>
        ) : null}
      </Container>

      <ConfirmModal
        open={isDeleteOpen}
        title={`Delete ${config.name}`}
        description={
          data
            ? `Delete ${data.name}? This cannot be undone.`
            : `Delete this ${config.name}? This cannot be undone.`
        }
        confirmLabel="Delete"
        tone="danger"
        isConfirming={deleteMutation.isPending}
        onConfirm={handleDelete}
        onClose={() => setIsDeleteOpen(false)}
      />
    </AppShell>
  );
}
