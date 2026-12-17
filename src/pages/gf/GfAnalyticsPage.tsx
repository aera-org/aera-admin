import { useState } from 'react';

import { formatUsd } from '@/app/analytics';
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
  Tooltip,
  Typography,
} from '@/atoms';
import { AppShell } from '@/components/templates';

import s from './Gf.module.scss';

const day = (d: Date) => d.toISOString().slice(0, 10);
const pct = (v: number) => `${Math.round(v * 100)}%`;
// a conversion to a payment is a few percent: a decimal matters
const pct1 = (v: number) => `${Math.round(v * 1000) / 10}%`;

// what the conversions and ARPU are counted against
const DENOMINATOR_TIP =
  'The denominator is those who wrote in the mode in the period, not the cohort of those who came in it. A man who came a month ago and paid today is not in the cohort of the period, but he is in the conversion.';

// the paywalls of the mode, in plain words
const PAYWALL_LABEL: Record<string, string> = {
  ContinueChatPaywall: 'Message limit',
  MorePhotosPaywall: 'Photo limit',
  LockedPhotosPaywall: 'Unopened photos',
  NewChatPaywall: 'Start over',
  NotEnoughAir: 'Not enough credits',
};

function Stat({
  label,
  value,
  hint,
  tip,
}: {
  label: string;
  value: string;
  hint?: string;
  // shown on hover: how the number is counted
  tip?: string;
}) {
  const card = (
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

  // a wrapper of its own: the tooltip needs an element to hang on
  return tip ? (
    <Tooltip content={tip}>
      <div style={{ cursor: 'help' }}>{card}</div>
    </Tooltip>
  ) : (
    card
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
              <Stack gap="12px">
                <Typography variant="h3">Money</Typography>
                <Typography variant="caption" tone="muted">
                  Stars paid from her chat. Credits spent inside the mode
                  (photos, voices, gifts) are not counted here.
                </Typography>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                    gap: '12px',
                  }}
                >
                  <Stat
                    label="Revenue"
                    value={`⭐️${data.money.paid.stars}`}
                    hint={`${formatUsd(data.money.paid.usd)} · subs ⭐️${data.money.paid.subscriptionStars} · credits ⭐️${data.money.paid.airStars}${data.money.paid.otherStars ? ` · other ⭐️${data.money.paid.otherStars}` : ''}`}
                  />
                  <Stat
                    label="Transactions"
                    value={String(data.money.paid.transactions)}
                  />
                  <Stat
                    label="Customers"
                    value={String(data.money.paid.customers)}
                  />
                  <Stat
                    label="Conversion (users)"
                    value={pct1(data.money.paid.userConversion)}
                    hint={`${data.money.paid.customers} of ${data.money.paid.activeUsers}`}
                    tip={DENOMINATOR_TIP}
                  />
                  <Stat
                    label="Conversion (chats)"
                    value={pct1(data.money.paid.chatConversion)}
                    hint={`${data.money.paid.payingChats} of ${data.money.paid.activeChats}`}
                    tip={DENOMINATOR_TIP}
                  />
                  <Stat
                    label="ARPU"
                    value={`⭐️${data.money.paid.arpu}`}
                    tip={`Revenue per user who wrote in the mode in the period. ${DENOMINATOR_TIP}`}
                  />
                  <Stat
                    label="ARPC"
                    value={`⭐️${data.money.paid.arpc}`}
                    tip="Revenue per customer: a user who paid from the mode in the period."
                  />
                  <Stat
                    label="Transactions / customer"
                    value={String(data.money.paid.transactionsPerCustomer)}
                  />
                  <Stat
                    label="Repeat customers"
                    value={pct1(data.money.paid.repeatShare)}
                    hint={`${data.money.paid.repeatCustomers} of ${data.money.paid.customers}`}
                    tip="Customers of the period who have paid from the mode twice or more, counting their earlier payments."
                  />
                  <Stat
                    label="Messages to 1st payment"
                    value={String(data.money.firstPayment.median)}
                    hint={`median · avg ${data.money.firstPayment.average} · ${data.money.firstPayment.customers} first payments`}
                    tip="His messages in the mode before his first payment from it, for those whose first payment falls into the period."
                  />
                </div>
              </Stack>
            </Card>

            {data.money.paidByPaywall.length ? (
              <Card padding="md">
                <Stack gap="8px">
                  <Typography variant="h3">Money by paywall</Typography>
                  <Typography variant="caption" tone="muted">
                    Which paywall the purchase came from. "Not from a
                    paywall" — the /subscription command or the shop opened
                    by hand.
                  </Typography>
                  <Table
                    columns={[
                      { key: 'paywall', label: 'Paywall' },
                      { key: 'stars', label: 'Stars' },
                      { key: 'payers', label: 'Customers' },
                      { key: 'payments', label: 'Transactions' },
                    ]}
                    rows={data.money.paidByPaywall.map((w) => ({
                      id: w.paywall ?? 'none',
                      paywall: PAYWALL_LABEL[w.paywall ?? ''] ?? w.paywall ?? 'Not from a paywall',
                      stars: `⭐️${w.stars}`,
                      payers: w.payers,
                      payments: w.payments,
                    }))}
                  />
                </Stack>
              </Card>
            ) : null}

            {data.money.paidByCharacter.length ? (
              <Card padding="md">
                <Stack gap="8px">
                  <Typography variant="h3">Money by girl</Typography>
                  <Typography variant="caption" tone="muted">
                    These payments are not in the breakdowns by character and
                    scenario of the payments analytics.
                  </Typography>
                  <Table
                    columns={[
                      { key: 'name', label: 'Girl' },
                      { key: 'stars', label: 'Stars' },
                      { key: 'payers', label: 'Customers' },
                      { key: 'payments', label: 'Transactions' },
                    ]}
                    rows={data.money.paidByCharacter.map((c) => ({
                      id: c.characterId,
                      name: c.name,
                      stars: `⭐️${c.stars}`,
                      payers: c.payers,
                      payments: c.payments,
                    }))}
                  />
                </Stack>
              </Card>
            ) : null}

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
