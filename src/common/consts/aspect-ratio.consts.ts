import { VideoAspectRatio } from '@/common/types/video-generation.types';

/**
 * Image formats of batch images and generations; the pixel size is the one the
 * backend uses.
 */
export const IMAGE_ASPECT_RATIO_OPTIONS = [
  { label: 'Square (1:1) · 1024×1024', value: VideoAspectRatio.Square },
  { label: 'Standard (3:4) · 864×1152', value: VideoAspectRatio.Standard },
  { label: 'Vertical (9:16) · 720×1280', value: VideoAspectRatio.Vertical },
  { label: 'Horizontal (16:9) · 1280×720', value: VideoAspectRatio.Horizontal },
];

export function formatImageAspectRatio(value: VideoAspectRatio | undefined) {
  if (!value) return '-';
  return (
    IMAGE_ASPECT_RATIO_OPTIONS.find((option) => option.value === value)
      ?.label ?? value
  );
}
