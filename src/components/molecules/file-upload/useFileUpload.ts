import type { ChangeEvent, MutableRefObject } from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import { isApiRequestError } from '@/app/api/apiErrors';
import { markFileUploaded, signUpload } from '@/app/files/filesApi';
import type { FileDir, IFile } from '@/common/types';
import { FileStatus } from '@/common/types';

export const DEFAULT_ACCEPT =
  'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';
const EXTENSION_TO_MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  m4v: 'video/mp4',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
} as const;

export type FileUploadStatus =
  | 'idle'
  | 'selected'
  | 'signing'
  | 'uploading'
  | 'finalizing'
  | 'done'
  | 'error';

export type UseFileUploadOptions = {
  folder: FileDir;
  accept?: string;
  maxSizeMb?: number;
  disabled?: boolean;
  value?: IFile | null;
  onChange?: (file: IFile | null) => void;
  onError?: (message: string) => void;
};

function getFileExtension(name: string) {
  const parts = name.split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1].toLowerCase();
}

function isAcceptedFile(file: File, accept: string) {
  const tokens = accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const type = file.type.toLowerCase();
  const extension = getFileExtension(file.name);

  return tokens.some((token) => {
    if (token === '*/*') {
      return true;
    }
    if (token.startsWith('.')) {
      return extension === token.slice(1);
    }
    if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1);
      return type.startsWith(prefix);
    }
    return type === token;
  });
}

function resolveMimeType(file: File) {
  if (file.type) {
    return file.type;
  }
  const extension = getFileExtension(file.name);
  return (
    EXTENSION_TO_MIME[extension as keyof typeof EXTENSION_TO_MIME] ??
    'application/octet-stream'
  );
}

function resolveErrorMessage(error: unknown) {
  if (isApiRequestError(error)) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Upload failed.';
}

function uploadToPresigned(
  presigned: { url: string; fields: Record<string, string> },
  file: File,
  onProgress: (value: number) => void,
  requestRef: MutableRefObject<XMLHttpRequest | null>,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    requestRef.current = xhr;
    xhr.open('POST', presigned.url);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total === 0) {
        return;
      }
      const nextValue = Math.round((event.loaded / event.total) * 100);
      onProgress(nextValue);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error('Upload failed.'));
    };
    xhr.onerror = () => reject(new Error('Upload failed.'));
    xhr.onabort = () => reject(new Error('Upload canceled.'));

    const formData = new FormData();
    Object.entries(presigned.fields).forEach(([key, value]) => {
      formData.append(key, value);
    });
    formData.append('file', file);

    xhr.send(formData);
  });
}

/** Upload state behind FileUpload; use it directly for a custom trigger. */
export function useFileUpload({
  folder,
  accept = DEFAULT_ACCEPT,
  maxSizeMb,
  disabled = false,
  value = null,
  onChange,
  onError,
}: UseFileUploadOptions) {
  const inputId = useId();
  const [status, setStatus] = useState<FileUploadStatus>(
    value?.status === FileStatus.UPLOADED ? 'done' : 'idle',
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadedFile, setUploadedFile] = useState<IFile | null>(value);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [inputKey, setInputKey] = useState(0);
  const uploadRequestRef = useRef<XMLHttpRequest | null>(null);

  const isBusy =
    status === 'signing' || status === 'uploading' || status === 'finalizing';
  const isDisabled = disabled || isBusy;

  useEffect(() => {
    return () => {
      uploadRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setUploadedFile(value ?? null);
    setStatus(value?.status === FileStatus.UPLOADED ? 'done' : 'idle');
    setErrorMessage(null);
    if (!value) {
      setSelectedFile(null);
      setProgress(0);
    }
  }, [value]);

  const handleClear = () => {
    if (isDisabled) return;
    setSelectedFile(null);
    setUploadedFile(null);
    setStatus('idle');
    setErrorMessage(null);
    setProgress(0);
    setInputKey((prev) => prev + 1);
    onChange?.(null);
  };

  const handleTriggerClick = () => {
    if (isDisabled) return;
    const element = document.getElementById(inputId);
    if (element instanceof HTMLInputElement) {
      element.click();
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || isDisabled) return;

    setInputKey((prev) => prev + 1);
    setErrorMessage(null);
    setSelectedFile(file);
    setProgress(0);
    setStatus('selected');

    if (!isAcceptedFile(file, accept)) {
      const message =
        accept === DEFAULT_ACCEPT
          ? 'Only PNG, JPG, JPEG, or WEBP files are allowed.'
          : 'Selected file type is not allowed.';
      setErrorMessage(message);
      setStatus('error');
      onError?.(message);
      return;
    }

    if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
      const message = `File must be ${maxSizeMb} MB or less.`;
      setErrorMessage(message);
      setStatus('error');
      onError?.(message);
      return;
    }

    try {
      setStatus('signing');
      const mime = resolveMimeType(file);
      const { presigned, file: signedFile } = await signUpload({
        fileName: file.name,
        mime,
        folder,
      });
      setUploadedFile(signedFile);

      setStatus('uploading');
      await uploadToPresigned(presigned, file, setProgress, uploadRequestRef);

      setStatus('finalizing');
      const success = await markFileUploaded(signedFile.id);
      if (!success) {
        throw new Error('Unable to finalize upload.');
      }

      const nextFile = { ...signedFile, status: FileStatus.UPLOADED };
      setUploadedFile(nextFile);
      setStatus('done');
      setProgress(100);
      onChange?.(nextFile);
    } catch (error) {
      const message = resolveErrorMessage(error);
      setErrorMessage(message);
      setStatus('error');
      onError?.(message);
    } finally {
      uploadRequestRef.current = null;
    }
  };

  return {
    inputId,
    inputKey,
    accept,
    status,
    progress,
    isBusy,
    isDisabled,
    errorMessage,
    selectedFile,
    uploadedFile,
    openPicker: handleTriggerClick,
    handleFileChange,
    handleClear,
  };
}
