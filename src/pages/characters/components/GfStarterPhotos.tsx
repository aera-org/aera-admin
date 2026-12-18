import { useState } from 'react';

import { useGfStarter, useGfStarterPhoto, useMakeGfStarter } from '@/app/gf';
import {
  Badge,
  Button,
  Input,
  Modal,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';
import type { IGfImage } from '@/common/types';

const LEVEL = ['dressed', 'lingerie', 'nude', 'sex'];
// the limits of the endpoint
const MIN = 1;
const MAX = 30;

const describe = (p: IGfImage) =>
  [p.look, p.place, p.action].filter(Boolean).join(' · ');

/**
 * The starter set: typical photos of her life, made once from the seed and
 * sent instantly while the look of a chat is not known yet. A photo that came
 * out wrong is made again or deleted here.
 */
export function GfStarterPhotos({
  characterId,
  scenarioId = null,
  hasSeed,
}: {
  characterId: string | null;
  // which of her seeds: a scenario, or the ordinary one
  scenarioId?: string | null;
  hasSeed: boolean;
}) {
  const photos = useGfStarter(characterId, scenarioId);
  const make = useMakeGfStarter(characterId, scenarioId);
  const { remove, remake } = useGfStarterPhoto(characterId, scenarioId);
  const [count, setCount] = useState(12);
  const [openId, setOpenId] = useState<string | null>(null);

  const all = photos.data ?? [];
  const ready = all.filter((p) => p.status === 'ready').length;
  const making = all.filter((p) => p.status === 'generating').length;
  const opened = all.find((p) => p.id === openId) ?? null;
  const isBusy = remove.isPending || remake.isPending;
  const isCountValid = Number.isInteger(count) && count >= MIN && count <= MAX;

  const handleRemove = (p: IGfImage) => {
    if (!window.confirm('Delete this photo from the starter set?')) return;

    remove.mutate(p.id, { onSuccess: () => setOpenId(null) });
  };

  const handleRemake = (p: IGfImage) => {
    remake.mutate(p.id, { onSuccess: () => setOpenId(null) });
  };

  return (
    <Stack gap="8px">
      <Stack
        direction="horizontal"
        gap="8px"
        style={{ alignItems: 'center', flexWrap: 'wrap' }}
      >
        <Typography variant="body">Starter photos</Typography>
        <Badge tone={ready ? 'success' : undefined}>{ready} ready</Badge>
        {making ? <Badge tone="warning">{making} being made</Badge> : null}
        <Input
          type="number"
          size="sm"
          min={MIN}
          max={MAX}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          invalid={!isCountValid}
          aria-label="How many photos to make"
          style={{ width: 72 }}
        />
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasSeed || !isCountValid || make.isPending}
          loading={make.isPending}
          onClick={() => make.mutate(count)}
        >
          {all.length ? `Make ${count} more` : `Make ${count} photos`}
        </Button>
      </Stack>
      {!hasSeed ? (
        <Typography variant="caption" tone="muted">
          The seed comes first: the photos are planned from it.
        </Typography>
      ) : (
        <Typography variant="caption" tone="muted">
          From {MIN} to {MAX} at a time, as many times as needed. Click a photo
          to see it large, make it again or delete it.
        </Typography>
      )}
      {photos.isLoading ? <Skeleton height={120} /> : null}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: '8px',
        }}
      >
        {all.map((p) => (
          <div key={p.id} title={describe(p)}>
            {p.url ? (
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                aria-label="Open the photo"
                style={{
                  padding: 0,
                  border: 0,
                  background: 'none',
                  cursor: 'zoom-in',
                  display: 'block',
                  width: '100%',
                }}
              >
                <img
                  src={p.url}
                  alt={p.look}
                  style={{ width: '100%', borderRadius: 8, display: 'block' }}
                />
              </button>
            ) : (
              <Skeleton height={160} />
            )}
            <Typography variant="caption" tone="muted">
              {p.status === 'ready' ? LEVEL[p.explicitness] : p.status}
              {p.error ? ` · ${p.error}` : ''}
            </Typography>
            {p.status !== 'generating' ? (
              <Stack direction="horizontal" gap="4px">
                <Button
                  variant="text"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => handleRemake(p)}
                >
                  Remake
                </Button>
                <Button
                  variant="text"
                  size="sm"
                  tone="danger"
                  disabled={isBusy}
                  onClick={() => handleRemove(p)}
                >
                  Delete
                </Button>
              </Stack>
            ) : null}
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(opened)}
        title={opened ? LEVEL[opened.explicitness] : undefined}
        onClose={() => setOpenId(null)}
        actions={
          opened ? (
            <>
              <Button
                variant="secondary"
                disabled={isBusy}
                loading={remake.isPending}
                onClick={() => handleRemake(opened)}
              >
                Make again
              </Button>
              <Button
                variant="secondary"
                tone="danger"
                disabled={isBusy}
                loading={remove.isPending}
                onClick={() => handleRemove(opened)}
              >
                Delete
              </Button>
            </>
          ) : null
        }
      >
        {opened?.url ? (
          <Stack gap="8px">
            <img
              src={opened.url}
              alt={opened.look}
              style={{
                maxWidth: '100%',
                maxHeight: '70vh',
                borderRadius: 8,
                display: 'block',
                margin: '0 auto',
              }}
            />
            <Typography variant="caption" tone="muted">
              {describe(opened)}
            </Typography>
          </Stack>
        ) : null}
      </Modal>
    </Stack>
  );
}
