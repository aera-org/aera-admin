import { useState } from 'react';

import { useGfAnalytics } from '@/app/gf';
import {
  Alert,
  Card,
  Container,
  Field,
  Input,
  Skeleton,
  Stack,
  Table,
  Typography,
} from '@/atoms';
import { AppShell } from '@/components/templates';

import s from './Gf.module.scss';

const day = (d: Date) => d.toISOString().slice(0, 10);
const pct = (v: number) => `${Math.round(v * 100)}%`;

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card padding="md">
      <Typography variant="caption" tone="muted">
        {label}
      </Typography>
      <Typography variant="h2">{value}</Typography>
      {hint ? (
        <Typography variant="caption" tone="muted">
          {hint}
        </Typography>
      ) : null}
    </Card>
  );
}

/**
 * The numbers of the girlfriend mode (docs/gf-mode/work.md, "Как понять,
 * что режим работает"): no main number and no thresholds — watched and
 * tuned. Simulated chats are not counted.
 */
export function GfAnalyticsPage() {
  const [to, setTo] = useState(() => day(new Date()));
  const [from, setFrom] = useState(() =>
    day(new Date(Date.now() - 30 * 86_400_000)),
  );
  const { data, error, isLoading } = useGfAnalytics(
    new Date(from).toISOString(),
    new Date(new Date(to).getTime() + 86_400_000).toISOString(),
  );

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <Typography variant="h2">Girlfriend mode: numbers</Typography>
          <Typography variant="body" tone="muted">
            People whose first message to her falls into the period.
          </Typography>
          <Stack direction="horizontal" gap="12px">
            <Field label="From" labelFor="gf-from">
              <Input
                id="gf-from"
                type="date"
                size="sm"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </Field>
            <Field label="To" labelFor="gf-to">
              <Input
                id="gf-to"
                type="date"
                size="sm"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </Field>
          </Stack>
        </div>

        {error ? (
          <Alert
            tone="warning"
            title="Unable to load the numbers"
            description={error instanceof Error ? error.message : ''}
          />
        ) : null}
        {isLoading ? <Skeleton height={240} /> : null}

        {data ? (
          <Stack gap="16px">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '12px',
              }}
            >
              <Stat label="People" value={String(data.users)} />
              {data.returns.map((r) => (
                <Stat
                  key={r.day}
                  label={`Came back on day ${r.day}`}
                  value={pct(r.share)}
                  hint={`${r.returned} of ${r.eligible} who could`}
                />
              ))}
              <Stat
                label="His messages per active day"
                value={String(data.messagesPerActiveDay)}
              />
              <Stat
                label="Active days in the first two weeks"
                value={String(data.activeDaysFirst14)}
              />
              <Stat
                label={'Left within 10 messages after "not yet"'}
                value={pct(data.slower.share)}
                hint={`${data.slower.left} of ${data.slower.chats} chats`}
              />
              <Stat
                label="Reached the free limit"
                value={String(data.money.reachedLimit)}
                hint={`${data.money.subscribed} subscribed now`}
              />
              <Stat
                label="Sexy photos opened"
                value={String(data.money.photosOpened)}
              />
              <Stat label="Voices" value={String(data.money.voices)} />
              <Stat label="Gifts" value={String(data.money.gifts)} />
              <Stat
                label="Photos failed"
                value={pct(data.photos.share)}
                hint={`${data.photos.failed} of ${data.photos.made}`}
              />
            </div>

            <Card padding="md">
              <Stack gap="8px">
                <Typography variant="h3">
                  Her messages first: answered within a day
                </Typography>
                <Table
                  columns={[
                    { key: 'reason', label: 'Reason' },
                    { key: 'sent', label: 'Sent' },
                    { key: 'answered', label: 'Answered' },
                    { key: 'share', label: 'Share' },
                  ]}
                  rows={data.pings.map((p) => ({
                    id: p.reason,
                    reason: p.reason,
                    sent: p.sent,
                    answered: p.answered,
                    share: pct(p.share),
                  }))}
                />
              </Stack>
            </Card>
          </Stack>
        ) : null}
      </Container>
    </AppShell>
  );
}
