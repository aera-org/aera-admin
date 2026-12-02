import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { formatCount, formatStars } from '@/app/analytics';
import {
  useBroadcastFirstPurchaseOffer,
  useFirstPurchaseOfferAudience,
  useFirstPurchaseOfferStats,
  useSendFirstPurchaseOffer,
} from '@/app/offers';
import { useUsers } from '@/app/users';
import {
  Alert,
  Button,
  Card,
  Container,
  EmptyState,
  Field,
  FormRow,
  Grid,
  Input,
  Section,
  Skeleton,
  Stack,
  Table,
  Typography,
} from '@/atoms';
import { ConfirmModal, SearchSelect } from '@/components/molecules';
import { AppShell } from '@/components/templates';
import { formatUserMeta, formatUserName } from '@/pages/users/userFormat';

import s from './FirstPurchaseOfferPage.module.scss';

const KPI_COUNT = 5;
const SEARCH_DEBOUNCE_MS = 300;

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [delay, value]);

  return debounced;
}

const dayColumns = [
  { key: 'day', label: 'Day (UTC)' },
  { key: 'sent', label: <span className={s.alignRight}>Sent</span> },
  { key: 'purchases', label: <span className={s.alignRight}>Purchases</span> },
  { key: 'conversion', label: <span className={s.alignRight}>Purchases / sent</span> },
  { key: 'revenue', label: <span className={s.alignRight}>Revenue</span> },
];

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function formatPercent(value: number) {
  return `${formatCount(value, 2)}%`;
}

type MetricCardProps = {
  label: string;
  value: string;
  meta?: string;
};

function MetricCard({ label, value, meta }: MetricCardProps) {
  return (
    <Card className={s.kpiCard} padding="md">
      <Typography variant="caption" tone="muted">
        {label}
      </Typography>
      <Typography variant="h2">{value}</Typography>
      {meta ? (
        <Typography variant="caption" tone="muted">
          {meta}
        </Typography>
      ) : null}
    </Card>
  );
}

function Num({ children }: { children: string }) {
  return (
    <Typography variant="body" className={s.alignRight}>
      {children}
    </Typography>
  );
}

export function FirstPurchaseOfferPage() {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [isConfirmOpen, setConfirmOpen] = useState(false);

  const isRangeValid = !start || !end || start <= end;

  const { data, error, isLoading, refetch } = useFirstPurchaseOfferStats(
    isRangeValid
      ? { start: start || undefined, end: end || undefined }
      : {},
  );
  const audience = useFirstPurchaseOfferAudience(true);
  const broadcast = useBroadcastFirstPurchaseOffer();
  const sendToUser = useSendFirstPurchaseOffer();

  // one user, picked by hand
  const [userId, setUserId] = useState('');
  const [userLabel, setUserLabel] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [isSendConfirmOpen, setSendConfirmOpen] = useState(false);
  const debouncedUserSearch = useDebouncedValue(userSearch, SEARCH_DEBOUNCE_MS);
  const usersQuery = useUsers({
    search: debouncedUserSearch.trim() || undefined,
    order: 'DESC',
    skip: 0,
    take: 20,
  });
  const userOptions = useMemo(
    () =>
      (usersQuery.data?.data ?? []).map((user) => ({
        id: user.id,
        label: formatUserName(user),
        meta: formatUserMeta(user),
      })),
    [usersQuery.data?.data],
  );

  const handleSelectUser = (value: string) => {
    setUserId(value);
    // the option leaves the list when the search changes
    setUserLabel(
      userOptions.find((option) => option.id === value)?.label ?? '',
    );
  };

  const handleSendToUser = () => {
    sendToUser.mutate(userId, {
      onSettled: () => setSendConfirmOpen(false),
    });
  };

  const settings = data?.settings;
  const isBroadcasting = !!data?.isBroadcasting || broadcast.isPending;
  const audienceCount = audience.data?.audience;

  const rows = useMemo(
    () =>
      (data?.byDay ?? []).map((d) => ({
        day: <Typography variant="body">{d.day}</Typography>,
        sent: <Num>{formatCount(d.sent)}</Num>,
        purchases: <Num>{formatCount(d.purchases)}</Num>,
        conversion: (
          <Num>{d.sent ? formatPercent((d.purchases / d.sent) * 100) : '-'}</Num>
        ),
        revenue: <Num>{formatStars(d.revenue, 0)}</Num>,
      })),
    [data?.byDay],
  );

  const showSkeleton = isLoading && !data;

  const handleBroadcast = () => {
    broadcast.mutate(undefined, {
      onSettled: () => setConfirmOpen(false),
    });
  };

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <Typography variant="h2">First purchase offer</Typography>
          <Typography variant="body" tone="muted">
            {settings ? (
              <>
                Users who never paid get it once, on their {settings.activeDays}
                th active day of the last 3 months: −
                {settings.subscriptionDiscount}% on subscriptions and −
                {settings.airDiscount}% on AIR packs for {settings.hours} hours.
                The numbers are set in <Link to="/config">Config</Link>.
              </>
            ) : (
              'A one-time discount for users who never paid.'
            )}
          </Typography>
        </div>

        {settings && !settings.autoSend ? (
          <Alert
            title="Auto-send is off"
            description={
              <>
                The offer goes out only by hand from this page. To send it by
                itself when a user becomes eligible, set “auto-send” to 1 in{' '}
                <Link to="/config">Config</Link>.
              </>
            }
            tone="warning"
          />
        ) : null}

        <Section
          title="Send to a user"
          description="To any user, whoever they are: paid or not, eligible or not, offered before or not. Starts a new discount for them."
        >
          <Card className={s.broadcast} padding="md">
            <div className={s.userPicker}>
              <Field label="User" labelFor="offer-user">
                <SearchSelect
                  id="offer-user"
                  value={userId}
                  valueLabel={userLabel}
                  options={userOptions}
                  search={userSearch}
                  onSearchChange={setUserSearch}
                  onSelect={handleSelectUser}
                  placeholder="Search by username"
                  loading={usersQuery.isLoading}
                  emptyLabel="No users found."
                  clearLabel="Nobody"
                />
              </Field>
            </div>
            <Stack gap="8px" className={s.broadcastActions}>
              <Button
                variant="primary"
                onClick={() => setSendConfirmOpen(true)}
                loading={sendToUser.isPending}
                disabled={!userId || sendToUser.isPending}
              >
                Send to this user
              </Button>
            </Stack>
          </Card>
        </Section>

        <Section
          title="Broadcast"
          description="Sends the offer to everyone eligible right now. After that it goes out by itself, when a user becomes eligible."
        >
          <Card className={s.broadcast} padding="md">
            <div className={s.broadcastInfo}>
              <Typography variant="caption" tone="muted">
                Eligible now
              </Typography>
              {audience.isLoading ? (
                <Skeleton width={80} height={28} />
              ) : audience.error ? (
                <Typography variant="body" tone="muted">
                  {audience.error instanceof Error
                    ? audience.error.message
                    : 'Unable to load.'}
                </Typography>
              ) : (
                <Typography variant="h2">
                  {formatCount(audienceCount ?? 0)}
                </Typography>
              )}
              <Typography variant="caption" tone="muted">
                Never paid, active on enough days, not blocked, not offered
                yet.
              </Typography>
            </div>
            <Stack gap="8px" className={s.broadcastActions}>
              <Button
                variant="primary"
                onClick={() => setConfirmOpen(true)}
                loading={isBroadcasting}
                disabled={
                  isBroadcasting || audience.isLoading || !audienceCount
                }
              >
                {isBroadcasting ? 'Sending…' : 'Send the offer'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => audience.refetch()}
                disabled={audience.isFetching}
              >
                Recount
              </Button>
            </Stack>
          </Card>
        </Section>

        <div className={s.filters}>
          <FormRow columns={2}>
            <Field label="From">
              <Input
                type="date"
                size="sm"
                value={start}
                max={end || todayUtc()}
                onChange={(event) => setStart(event.target.value)}
                fullWidth
              />
            </Field>
            <Field label="To">
              <Input
                type="date"
                size="sm"
                value={end}
                min={start || undefined}
                max={todayUtc()}
                onChange={(event) => setEnd(event.target.value)}
                fullWidth
              />
            </Field>
          </FormRow>
          <Typography variant="caption" tone="muted">
            UTC dates, both included. Empty — all time.
          </Typography>
        </div>

        {!isRangeValid ? (
          <Alert
            title="Wrong period"
            description="The start date is after the end date."
            tone="warning"
          />
        ) : null}

        {error ? (
          <Stack className={s.state} gap="12px">
            <Alert
              title="Unable to load the stats"
              description={
                error instanceof Error ? error.message : 'Please try again.'
              }
              tone="warning"
            />
            <Button variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </Stack>
        ) : (
          <>
            <Section title="Totals">
              <Grid columns={KPI_COUNT} gap={4}>
                {showSkeleton ? (
                  Array.from({ length: KPI_COUNT }).map((_, index) => (
                    <Skeleton key={`offer-kpi-${index}`} height={124} />
                  ))
                ) : (
                  <>
                    <MetricCard
                      label="Sent"
                      value={formatCount(data?.sent ?? 0)}
                      meta="Offers delivered"
                    />
                    <MetricCard
                      label="Buyers"
                      value={formatCount(data?.buyers ?? 0)}
                      meta="Users who paid with the discount"
                    />
                    <MetricCard
                      label="Conversion"
                      value={formatPercent(data?.conversion ?? 0)}
                      meta="Buyers / sent"
                    />
                    <MetricCard
                      label="Purchases"
                      value={formatCount(data?.purchases ?? 0)}
                      meta="Payments with the discount"
                    />
                    <MetricCard
                      label="Revenue"
                      value={formatStars(data?.revenue ?? 0, 0)}
                      meta="Paid with the discount"
                    />
                  </>
                )}
              </Grid>
            </Section>

            <Section title="By day">
              {showSkeleton ? (
                <Skeleton height={160} />
              ) : rows.length ? (
                <Table columns={dayColumns} rows={rows} />
              ) : (
                <EmptyState
                  title="Nothing yet"
                  description="No offers were sent in this period."
                />
              )}
            </Section>
          </>
        )}
      </Container>

      <ConfirmModal
        open={isConfirmOpen}
        title="Send the offer?"
        description={
          <>
            {formatCount(audienceCount ?? 0)} users will get a pinned message
            with the discount. It cannot be undone. A user gets the offer only
            once, so repeating it is safe.
          </>
        }
        confirmLabel="Send"
        isConfirming={broadcast.isPending}
        onConfirm={handleBroadcast}
        onClose={() => setConfirmOpen(false)}
      />

      <ConfirmModal
        open={isSendConfirmOpen}
        title="Send the offer to this user?"
        description={
          <>
            {userLabel || userId} will get a pinned message with the discount
            {settings ? ` for ${settings.hours} hours` : ''}, even if they got
            the offer before.
          </>
        }
        confirmLabel="Send"
        isConfirming={sendToUser.isPending}
        onConfirm={handleSendToUser}
        onClose={() => setSendConfirmOpen(false)}
      />
    </AppShell>
  );
}
