import { useOfTotals } from '@/app/of';
import { Card, Skeleton, Stack, Typography } from '@/atoms';

import { formatMoney } from './ofFormat';

/** What the vertical, or one person of it, has earned. */
export function OfTotalsCard({ personId }: { personId?: string }) {
  const totals = useOfTotals(personId);
  const data = totals.data;

  if (totals.error) return null;

  return (
    <Card padding="md">
      {totals.isLoading || !data ? (
        <Skeleton height={56} />
      ) : (
        <Stack direction="horizontal" gap="32px" style={{ flexWrap: 'wrap' }}>
          <Figure label="Earned" value={formatMoney(data.totalCents)} />
          <Figure label="Fans" value={String(data.fans)} />
          <Figure
            label="Buyers"
            value={`${data.buyers}${data.fans ? ` (${Math.round((data.buyers / data.fans) * 100)}%)` : ''}`}
          />
          <Figure
            label="Per fan"
            value={formatMoney(
              data.fans ? Math.round(data.totalCents / data.fans) : 0,
            )}
          />
          <Figure label="Photos" value={formatMoney(data.photoCents)} />
          <Figure label="Tips" value={formatMoney(data.tipCents)} />
          <Figure label="Voices" value={formatMoney(data.voiceCents)} />
          <Figure
            label="Subscriptions"
            value={formatMoney(data.subscriptionCents)}
          />
        </Stack>
      )}
    </Card>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap="2px">
      <Typography variant="caption" tone="muted">
        {label}
      </Typography>
      <Typography variant="h3">{value}</Typography>
    </Stack>
  );
}
