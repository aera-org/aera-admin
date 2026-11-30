import { Badge, Button, Field, Input, Progress, Typography } from '@/atoms';
import type { FileDir, IFile } from '@/common/types';
import { FileStatus } from '@/common/types';

import s from './FileUpload.module.scss';
import { useFileUpload } from './useFileUpload';

type FileUploadProps = {
  label?: string;
  hint?: string;
  required?: boolean;
  folder: FileDir;
  accept?: string;
  maxSizeMb?: number;
  disabled?: boolean;
  value?: IFile | null;
  onChange?: (file: IFile | null) => void;
  onError?: (message: string) => void;
  name?: string;
  className?: string;
  buttonLabel?: string;
  /** small image preview under the input; off when the page shows its own */
  preview?: boolean;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function FileUpload({
  label = 'File',
  required,
  folder,
  accept,
  maxSizeMb,
  disabled,
  value,
  onChange,
  onError,
  name,
  className,
  buttonLabel = 'Choose file',
  preview = true,
}: FileUploadProps) {
  const {
    inputId,
    inputKey,
    accept: resolvedAccept,
    status,
    progress,
    isBusy,
    isDisabled,
    errorMessage,
    selectedFile,
    uploadedFile,
    openPicker,
    handleFileChange,
    handleClear,
  } = useFileUpload({
    folder,
    accept,
    maxSizeMb,
    disabled,
    value,
    onChange,
    onError,
  });

  // const resolvedHint =
  //   hint ??
  //   (maxSizeMb
  //     ? `PNG, JPG, JPEG, WEBP. Up to ${maxSizeMb} MB.`
  //     : 'PNG, JPG, JPEG, WEBP.');

  const fileName =
    selectedFile?.name || uploadedFile?.name || 'No file selected';
  const fileSize = selectedFile ? formatBytes(selectedFile.size) : null;
  const hasFile = Boolean(selectedFile || uploadedFile);
  const isImageUpload = (uploadedFile?.mime ?? '').startsWith('image/');
  const showPreview =
    preview &&
    uploadedFile?.status === FileStatus.UPLOADED &&
    Boolean(uploadedFile.url) &&
    isImageUpload;

  const statusText =
    status === 'signing'
      ? 'Preparing upload...'
      : status === 'finalizing'
        ? 'Finalizing...'
        : null;

  const uploadText =
    status === 'uploading'
      ? progress > 0
        ? `Uploading ${progress}%`
        : 'Uploading...'
      : null;

  return (
    <Field
      label={label}
      // hint={resolvedHint}
      required={required}
      error={errorMessage ?? undefined}
      labelFor={inputId}
      className={className}
    >
      <div className={s.root}>
        <div className={s.row}>
          <Button
            variant="secondary"
            disabled={isDisabled}
            onClick={openPicker}
          >
            {buttonLabel}
          </Button>
          <div className={s.info}>
            <Typography
              className={s.name}
              variant="body"
              tone={hasFile ? 'default' : 'muted'}
              truncate
            >
              {fileName}
            </Typography>
            {fileSize ? (
              <Typography className={s.meta} variant="meta" tone="muted">
                {fileSize}
              </Typography>
            ) : null}
          </div>
          {status === 'done' ? <Badge tone="success">Uploaded</Badge> : null}
          {(selectedFile || uploadedFile) && !isBusy ? (
            <Button
              variant="text"
              size="sm"
              onClick={handleClear}
              disabled={isDisabled}
            >
              Clear
            </Button>
          ) : null}
        </div>

        {uploadText ? (
          <div className={s.progressRow}>
            <Progress value={progress} size="sm" />
            <Typography variant="meta" tone="muted">
              {uploadText}
            </Typography>
          </div>
        ) : statusText ? (
          <Typography variant="meta" tone="muted">
            {statusText}
          </Typography>
        ) : null}

        {showPreview && uploadedFile?.url ? (
          <div className={s.previewRow}>
            <img
              className={s.preview}
              src={uploadedFile.url}
              alt={uploadedFile.name}
            />
          </div>
        ) : null}

        <Input
          key={inputKey}
          id={inputId}
          name={name}
          type="file"
          accept={resolvedAccept}
          disabled={isDisabled}
          onChange={handleFileChange}
          wrapperClassName={s.hiddenInputWrapper}
          className={s.hiddenInput}
        />
      </div>
    </Field>
  );
}
