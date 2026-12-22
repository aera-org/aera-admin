import { useMemo, useState } from 'react';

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
  Skeleton,
  Stack,
} from '@/atoms';
import { Drawer } from '@/components/molecules';
import { ConfirmModal } from '@/components/molecules/confirm-modal/ConfirmModal';

import type { GenerationPresetConfig } from './generationPresetConfig';
import s from './GenerationPresetDetailsDrawer.module.scss';
import { GenerationPresetForm } from './GenerationPresetForm';
import {
  type GenerationPresetFormChange,
  type GenerationPresetFormValues,
  getEmptyGenerationPresetFormValues,
  getGenerationPresetFormErrors,
  toGenerationPresetFormValues,
  toGenerationPresetPayload,
} from './generationPresetFormValues';

type GenerationPresetDetailsDrawerProps = {
  config: GenerationPresetConfig;
  /** the drawer is open while it is set */
  presetId: string | null;
  onClose: () => void;
};

/** A scene or an outfit: edit it over the list, the example included. */
export function GenerationPresetDetailsDrawer({
  config,
  presetId: openId,
  onClose,
}: GenerationPresetDetailsDrawerProps) {
  const presetId = openId ?? '';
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
    handleClose();
  };

  // unsaved edits are dropped with the drawer
  const handleClose = () => {
    setDraft(null);
    setShowErrorsForId(null);
    onClose();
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
    <>
      <Drawer
        open={Boolean(openId)}
        onOpenChange={(open) => {
          if (!open) handleClose();
        }}
        title={data?.name || `Update ${config.name}`}
        ariaLabel={`Update ${config.name}`}
        className={s.drawer}
      >
        {data &&
        (config.canGenerateExample || config.kind === 'outfits') ? (
          <div className={s.headerActions}>
            {config.canGenerateExample ? (
              <Button
                variant="secondary"
                size="sm"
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
            {config.kind === 'outfits'
              ? OUTFIT_EXAMPLE_POSES.map((pose) => (
                  <Button
                    key={pose.value}
                    variant="secondary"
                    size="sm"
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
          </div>
        ) : null}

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
          <Stack gap="16px">
            <Skeleton width="100%" height={36} />
            <Skeleton width="100%" height={120} />
            <Skeleton width="100%" height={140} />
          </Stack>
        ) : null}

        {data ? (
          <Stack gap="16px">
            <GenerationPresetForm
              config={config}
              values={values}
              errors={errors}
              onChange={handleChange}
              disabled={isBusy}
              compact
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
      </Drawer>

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
    </>
  );
}
