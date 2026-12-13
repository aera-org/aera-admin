import { useGfStarter,useMakeGfStarter } from '@/app/gf';
import { Badge, Button, Skeleton, Stack, Typography } from '@/atoms';

const LEVEL = ['dressed', 'lingerie', 'nude', 'sex'];

/**
 * The starter set: typical photos of her life, made once from the seed and
 * sent instantly while the look of a chat is not known yet.
 */
export function GfStarterPhotos({
  characterId,
  hasSeed,
}: {
  characterId: string | null;
  hasSeed: boolean;
}) {
  const photos = useGfStarter(characterId);
  const make = useMakeGfStarter(characterId);
  const ready = (photos.data ?? []).filter((p) => p.status === 'ready').length;
  const making = (photos.data ?? []).filter(
    (p) => p.status === 'generating',
  ).length;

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
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasSeed || make.isPending || making > 0}
          loading={make.isPending}
          onClick={() => make.mutate(14)}
        >
          {photos.data?.length ? 'Make 14 more' : 'Make 14 photos'}
        </Button>
      </Stack>
      {!hasSeed ? (
        <Typography variant="caption" tone="muted">
          The seed comes first: the photos are planned from it.
        </Typography>
      ) : null}
      {photos.isLoading ? <Skeleton height={120} /> : null}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
          gap: '8px',
        }}
      >
        {(photos.data ?? []).map((p) => (
          <div key={p.id} title={[p.look, p.place, p.action].filter(Boolean).join(' · ')}>
            {p.url ? (
              <img
                src={p.url}
                alt={p.look}
                style={{ width: '100%', borderRadius: 8, display: 'block' }}
              />
            ) : (
              <Skeleton height={160} />
            )}
            <Typography variant="caption" tone="muted">
              {p.status === 'ready' ? LEVEL[p.explicitness] : p.status}
              {p.error ? ` · ${p.error}` : ''}
            </Typography>
          </div>
        ))}
      </div>
    </Stack>
  );
}
