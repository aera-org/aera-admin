import type { KeyboardEvent } from 'react';

import { notifyError } from '@/app/toast';
import { TrashIcon } from '@/assets/icons';
import { IconButton, Input, Progress, Typography } from '@/atoms';
import { FileDir, type IFile } from '@/common/types';
import { useFileUpload } from '@/components/molecules';

import s from './GenerationPresetForm.module.scss';

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';

type GenerationPresetExampleProps = {
  value: IFile | null;
  alt: string;
  disabled?: boolean;
  onChange: (file: IFile | null) => void;
};

/** The example image; a click on it opens the file picker. */
export function GenerationPresetExample({
  value,
  alt,
  disabled = false,
  onChange,
}: GenerationPresetExampleProps) {
  const {
    inputId,
    inputKey,
    accept,
    status,
    progress,
    isBusy,
    isDisabled,
    openPicker,
    handleFileChange,
    handleClear,
  } = useFileUpload({
    folder: FileDir.Public,
    accept: IMAGE_ACCEPT,
    value,
    disabled,
    onChange,
    onError: (message) =>
      notifyError(new Error(message), 'Unable to upload example image.'),
  });

  const label = value?.url ? 'Replace example image' : 'Upload example image';
  const uploadText =
    status === 'uploading' && progress > 0
      ? `Uploading ${progress}%`
      : 'Uploading...';

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openPicker();
  };

  return (
    <div className={s.example}>
      <div
        className={[
          s.exampleZone,
          !value?.url && s.exampleZoneEmpty,
          isDisabled && s.exampleZoneDisabled,
        ]
          .filter(Boolean)
          .join(' ')}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label={label}
        aria-disabled={isDisabled || undefined}
        title={isDisabled ? undefined : label}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
      >
        {value?.url ? (
          <img
            key={value.id}
            className={s.exampleImage}
            src={value.url}
            alt={alt}
          />
        ) : (
          <div className={s.examplePlaceholder}>
            <Typography variant="body" tone="muted">
              No example
            </Typography>
            <Typography variant="caption" tone="muted">
              Click to upload
            </Typography>
          </div>
        )}

        {isBusy ? (
          <div className={s.exampleProgress}>
            <Progress value={progress} size="sm" />
            <Typography variant="meta" tone="muted">
              {uploadText}
            </Typography>
          </div>
        ) : null}
      </div>

      {value && !isBusy ? (
        <div className={s.exampleActions}>
          <IconButton
            aria-label="Remove example"
            tooltip="Remove example"
            variant="ghost"
            tone="danger"
            size="sm"
            icon={<TrashIcon />}
            disabled={isDisabled}
            onClick={handleClear}
          />
        </div>
      ) : null}

      <Input
        key={inputKey}
        id={inputId}
        type="file"
        accept={accept}
        disabled={isDisabled}
        onChange={handleFileChange}
        wrapperClassName={s.hiddenInputWrapper}
      />
    </div>
  );
}
