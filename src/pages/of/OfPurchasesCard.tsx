import { useOfChatPurchases } from '@/app/of';
import { Badge, Card, Skeleton, Stack, Typography } from '@/atoms';

import { formatMoney, formatTime } from './ofFormat';

const LABEL = {
  subscription: 'Subscription',
  photo: 'Photo unlocked',
  voice: 'Voice message',
  tip: 'Tip',
} as const;

/**
 * What he has bought in this chat, in dollars: the subscription, photos he
 * unlocked, voice messages and tips — and the purchases one by one. The
 * payments are mocked: no real money moved.
 */
export function OfPurchasesCard({ chatId }: { chatId: string | null }) {
  const purchases = useOfChatPurchases(chatId);
  const data = purchases.data;

  return (
    <Card padding="md">
      <Stack gap="12px">
        <Stack
          direction="horizontal"
          gap="8px"
          style={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Typography variant="h3">Purchases</Typography>
          {data ? (
            <Badge tone="success">{formatMoney(data.totalCents)}</Badge>
          ) : null}
        </Stack>

        {purchases.isLoading ? <Skeleton height={80} /> : null}

        {data ? (
          <Stack gap="6px">
            <Row label="Subscription">
              {formatMoney(data.subscription.cents)}
            </Row>
            <Row label="Photos">
              {data.photos.bought} unlocked of {data.photos.offered} offered ·{' '}
              {formatMoney(data.photos.cents)}
            </Row>
            <Row label="Tips">
              {data.tips.count} · {formatMoney(data.tips.cents)}
            </Row>
            <Row label="Voices">
              {data.voices.count} · {formatMoney(data.voices.cents)}
            </Row>

            {data.list.length ? (
              <details>
                <summary>
                  <Typography variant="caption" tone="muted">
                    One by one ({data.list.length})
                  </Typography>
                </summary>
                <Stack gap="4px" style={{ marginTop: 8 }}>
                  {data.list.map((p) => (
                    <Typography key={p.id} variant="caption">
                      {formatTime(p.createdAt)} · {LABEL[p.type]} ·{' '}
                      {formatMoney(p.amountCents)}
                    </Typography>
                  ))}
                </Stack>
              </details>
            ) : null}

            <Typography variant="caption" tone="muted">
              A demo: the payments are mocked, no real money moved.
            </Typography>
          </Stack>
        ) : null}
      </Stack>
    </Card>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Stack
      direction="horizontal"
      gap="8px"
      style={{ alignItems: 'baseline', flexWrap: 'wrap' }}
    >
      <Typography variant="body" tone="muted" style={{ minWidth: 96 }}>
        {label}
      </Typography>
      <Typography variant="body">{children}</Typography>
    </Stack>
  );
}
