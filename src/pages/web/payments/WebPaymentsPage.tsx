import { MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '@/app/auth';
import { useRefundWebPayment, useWebPayments } from '@/app/web-payments';
import {
  Alert,
  Badge,
  Button,
  Container,
  EmptyState,
  Field,
  Input,
  Pagination,
  Select,
  Skeleton,
  Stack,
  Table,
  Typography,
} from '@/atoms';
import {
  type IWebPayment,
  PaymentWebKind,
  PaymentWebReversal,
  PlanWebType,
  UserRole,
} from '@/common/types';
import { ConfirmModal } from '@/components/molecules/confirm-modal/ConfirmModal';
import { AppShell } from '@/components/templates';

import {
  formatDate,
  PLAN_PERIOD_LABELS,
  PLAN_TIER_LABELS,
  PLAN_TYPE_LABELS,
} from '../webFormat';
import s from '../WebPage.module.scss';

type QueryUpdate = {
  search?: string;
  userId?: string;
  kind?: string;
  status?: string;
  order?: string;
  page?: number;
  pageSize?: number;
};

const ORDER_OPTIONS = [
  { label: 'Newest first', value: 'DESC' },
  { label: 'Oldest first', value: 'ASC' },
];

const KIND_LABELS: Record<PaymentWebKind, string> = {
  [PaymentWebKind.Initial]: 'Purchase',
  [PaymentWebKind.Renewal]: 'Renewal',
};

const KIND_OPTIONS = [
  { label: 'All', value: '' },
  { label: KIND_LABELS[PaymentWebKind.Initial], value: PaymentWebKind.Initial },
  { label: KIND_LABELS[PaymentWebKind.Renewal], value: PaymentWebKind.Renewal },
];

const STATUS_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Paid', value: 'paid' },
  { label: 'Reversed', value: 'reversed' },
];

const REVERSAL_LABELS: Record<PaymentWebReversal, string> = {
  [PaymentWebReversal.Refund]: 'Refunded',
  [PaymentWebReversal.Chargeback]: 'Chargeback',
  [PaymentWebReversal.Void]: 'Voided',
};

const PAGE_SIZE_OPTIONS = [20, 50, 100];
const DEFAULT_ORDER = 'DESC';
const DEFAULT_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function parsePositiveNumber(value: string | null, fallback: number) {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
}

function parsePageSize(value: string | null) {
  const parsed = parsePositiveNumber(value, DEFAULT_PAGE_SIZE);
  return PAGE_SIZE_OPTIONS.includes(parsed) ? parsed : DEFAULT_PAGE_SIZE;
}

function formatUsd(value: number) {
  return `$${value.toFixed(2)}`;
}

function formatPlan(plan: IWebPayment['plan']) {
  if (!plan) return '-';
  if (plan.type === PlanWebType.Credits) return PLAN_TYPE_LABELS[plan.type];
  return [
    PLAN_TIER_LABELS[plan.tier],
    plan.period ? PLAN_PERIOD_LABELS[plan.period] : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function formatUser(user: IWebPayment['user']) {
  if (!user) return 'Deleted user';
  if (user.username) return `@${user.username}`;
  return user.email ?? user.id;
}

function getRefundDescription(payment: IWebPayment) {
  const base = `Return ${formatUsd(payment.amount)} to the payer in full? The credits this payment gave are taken back.`;

  if (payment.plan?.type === PlanWebType.Subscription) {
    return `${base} The subscription is cancelled and closed right away. The payment system refunds the sale, not a single charge: for a subscription with renewals it decides which charge is returned.`;
  }

  return base;
}

export function WebPaymentsPage() {
  const navigate = useNavigate();
  const { user: admin } = useAuth();
  const canRefund = admin?.role === UserRole.Owner;

  const [searchParams, setSearchParams] = useSearchParams();
  const rawSearch = searchParams.get('search') ?? '';
  const userId = searchParams.get('userId') ?? '';
  const rawKind = searchParams.get('kind');
  const kind =
    rawKind === PaymentWebKind.Initial || rawKind === PaymentWebKind.Renewal
      ? rawKind
      : '';
  const rawStatus = searchParams.get('status');
  const status =
    rawStatus === 'paid' || rawStatus === 'reversed' ? rawStatus : '';
  const order = searchParams.get('order') === 'ASC' ? 'ASC' : DEFAULT_ORDER;
  const page = parsePositiveNumber(searchParams.get('page'), 1);
  const pageSize = parsePageSize(searchParams.get('pageSize'));

  const [searchInput, setSearchInput] = useState(rawSearch);
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const normalizedSearch = debouncedSearch.trim();

  const [refundTarget, setRefundTarget] = useState<IWebPayment | null>(null);
  const refundMutation = useRefundWebPayment();

  const updateSearchParams = useCallback(
    (update: QueryUpdate, replace = false) => {
      const next = new URLSearchParams(searchParams);
      const setOrDelete = (key: string, value: string | undefined) => {
        if (value === undefined) return;
        if (value) next.set(key, value);
        else next.delete(key);
      };

      setOrDelete('search', update.search?.trim());
      setOrDelete('userId', update.userId);
      setOrDelete('kind', update.kind);
      setOrDelete('status', update.status);
      if (update.order !== undefined) {
        setOrDelete('order', update.order === DEFAULT_ORDER ? '' : update.order);
      }
      if (update.page !== undefined) {
        setOrDelete('page', update.page > 1 ? String(update.page) : '');
      }
      if (update.pageSize !== undefined) {
        setOrDelete(
          'pageSize',
          update.pageSize !== DEFAULT_PAGE_SIZE ? String(update.pageSize) : '',
        );
      }

      setSearchParams(next, { replace });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    setSearchInput(rawSearch);
  }, [rawSearch]);

  useEffect(() => {
    if (normalizedSearch === rawSearch) return;
    updateSearchParams({ search: normalizedSearch, page: 1 }, true);
  }, [normalizedSearch, rawSearch, updateSearchParams]);

  const queryParams = useMemo(
    () => ({
      externalId: normalizedSearch || undefined,
      userId: userId || undefined,
      kind: kind || undefined,
      isReversed: status ? status === 'reversed' : undefined,
      order,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    [kind, normalizedSearch, order, page, pageSize, status, userId],
  );

  const { data, error, isLoading, refetch } = useWebPayments(queryParams);

  const payments = useMemo(() => data?.data ?? [], [data?.data]);
  const total = data?.total ?? 0;
  const effectiveTake = data?.take ?? pageSize;
  const effectiveSkip = data?.skip ?? (page - 1) * pageSize;
  const totalPages = total > 0 ? Math.ceil(total / effectiveTake) : 1;

  useEffect(() => {
    if (!data || total === 0) return;
    if (page > totalPages) {
      updateSearchParams({ page: totalPages }, true);
    }
  }, [data, page, total, totalPages, updateSearchParams]);

  const columns = useMemo(
    () => [
      { key: 'date', label: 'Date' },
      { key: 'user', label: 'User' },
      { key: 'plan', label: 'Plan' },
      { key: 'amount', label: 'Amount' },
      { key: 'status', label: 'Status' },
      { key: 'external', label: 'Payment system id' },
      { key: 'actions', label: '' },
    ],
    [],
  );

  const rows = useMemo(
    () =>
      payments.map((payment) => ({
        date: (
          <Typography variant="caption" tone="muted">
            {formatDate(payment.createdAt)}
          </Typography>
        ),
        user: payment.user ? (
          <Button
            variant="text"
            size="sm"
            onClick={() => navigate(`/web/users/${payment.user?.id}`)}
          >
            {formatUser(payment.user)}
          </Button>
        ) : (
          <Typography variant="body" tone="muted">
            {formatUser(payment.user)}
          </Typography>
        ),
        plan: (
          <div className={s.cell}>
            <Typography variant="body">{formatPlan(payment.plan)}</Typography>
            <Typography variant="caption" tone="muted">
              {KIND_LABELS[payment.kind]}
            </Typography>
          </div>
        ),
        amount: (
          <div className={s.cell}>
            <Typography variant="body">{formatUsd(payment.amount)}</Typography>
            <Typography variant="caption" tone="muted">
              {payment.credits} credits
            </Typography>
          </div>
        ),
        status: payment.reversal ? (
          <div className={s.cell}>
            <Badge tone="danger" outline>
              {REVERSAL_LABELS[payment.reversal]}
            </Badge>
            <Typography variant="caption" tone="muted">
              {formatDate(payment.reversedAt)}
            </Typography>
          </div>
        ) : payment.provider ? (
          <Badge tone="success">Paid</Badge>
        ) : (
          <Badge outline>No payment system</Badge>
        ),
        external: (
          <div className={s.cell}>
            <Typography variant="caption" tone="muted">
              {payment.externalTransactionId ?? '-'}
            </Typography>
            {payment.externalSubscriptionId &&
            payment.externalSubscriptionId !==
              payment.externalTransactionId ? (
              <Typography variant="caption" tone="muted">
                Sale {payment.externalSubscriptionId}
              </Typography>
            ) : null}
          </div>
        ),
        actions:
          canRefund && payment.canRefund ? (
            <div className={s.alignRight}>
              <Button
                variant="ghost"
                tone="danger"
                size="sm"
                onClick={() => setRefundTarget(payment)}
              >
                Refund
              </Button>
            </div>
          ) : null,
      })),
    [canRefund, navigate, payments],
  );

  const skeletonRows = useMemo(
    () =>
      Array.from({ length: 6 }, () => ({
        date: <Skeleton width={120} height={12} />,
        user: <Skeleton width={140} height={12} />,
        plan: <Skeleton width={110} height={12} />,
        amount: <Skeleton width={60} height={12} />,
        status: <Skeleton width={70} height={20} />,
        external: <Skeleton width={150} height={12} />,
        actions: null,
      })),
    [],
  );

  const showSkeleton = isLoading && !data;
  const showEmpty = !showSkeleton && !error && payments.length === 0;
  const showTable = !showEmpty && !error;
  const showFooter = showTable && !showSkeleton;

  const rangeStart = total === 0 ? 0 : effectiveSkip + 1;
  const rangeEnd =
    total === 0 ? 0 : Math.min(effectiveSkip + effectiveTake, total);

  const handleRefund = () => {
    if (!refundTarget) return;
    refundMutation.mutate(refundTarget.id, {
      onSettled: () => setRefundTarget(null),
    });
  };

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <Typography variant="h2">Web payments</Typography>
            {data ? (
              <Typography variant="meta" tone="muted">
                {formatUsd(data.extra.totalAmount)} received, reversed payments
                not counted
              </Typography>
            ) : null}
          </div>
        </div>

        <div className={s.filterRow}>
          <Field
            className={s.filterField}
            label="Payment system id"
            labelFor="web-payments-search"
          >
            <Input
              id="web-payments-search"
              placeholder="Transaction or subscription id, exact"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              iconLeft={<MagnifyingGlassIcon />}
              fullWidth
            />
          </Field>
          <Field label="Kind" labelFor="web-payments-kind">
            <Select
              id="web-payments-kind"
              options={KIND_OPTIONS}
              value={kind}
              size="sm"
              variant="ghost"
              onChange={(value) => updateSearchParams({ kind: value, page: 1 })}
            />
          </Field>
          <Field label="Status" labelFor="web-payments-status">
            <Select
              id="web-payments-status"
              options={STATUS_OPTIONS}
              value={status}
              size="sm"
              variant="ghost"
              onChange={(value) =>
                updateSearchParams({ status: value, page: 1 })
              }
            />
          </Field>
          <Field label="Order" labelFor="web-payments-order">
            <Select
              id="web-payments-order"
              options={ORDER_OPTIONS}
              value={order}
              size="sm"
              variant="ghost"
              onChange={(value) => updateSearchParams({ order: value, page: 1 })}
            />
          </Field>
          {userId ? (
            <Field label="User">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => updateSearchParams({ userId: '', page: 1 })}
              >
                Show all users
              </Button>
            </Field>
          ) : null}
        </div>

        {error ? (
          <Stack className={s.state} gap="12px">
            <Alert
              title="Unable to load web payments"
              description={
                error instanceof Error ? error.message : 'Please try again.'
              }
              tone="warning"
            />
            <Button variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </Stack>
        ) : null}

        {showEmpty ? (
          <EmptyState
            title="No web payments found"
            description="Try adjusting your search or filters."
          />
        ) : null}

        {showTable ? (
          <div className={s.tableWrap}>
            <Table columns={columns} rows={showSkeleton ? skeletonRows : rows} />

            {showFooter ? (
              <div className={s.footer}>
                <Typography variant="meta" tone="muted">
                  {total === 0
                    ? 'No results'
                    : `Showing ${rangeStart}-${rangeEnd} of ${total.toLocaleString()}`}
                </Typography>
                <div className={s.paginationRow}>
                  <Select
                    options={PAGE_SIZE_OPTIONS.map((size) => ({
                      label: `${size} / page`,
                      value: String(size),
                    }))}
                    size="sm"
                    variant="ghost"
                    value={String(pageSize)}
                    onChange={(value) =>
                      updateSearchParams({ pageSize: Number(value), page: 1 })
                    }
                    fitContent
                  />
                  {totalPages > 1 ? (
                    <Pagination
                      page={page}
                      totalPages={totalPages}
                      onChange={(nextPage) =>
                        updateSearchParams({ page: nextPage })
                      }
                    />
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Container>

      <ConfirmModal
        open={Boolean(refundTarget)}
        title="Refund payment"
        description={refundTarget ? getRefundDescription(refundTarget) : null}
        confirmLabel="Refund"
        tone="danger"
        isConfirming={refundMutation.isPending}
        onConfirm={handleRefund}
        onClose={() => setRefundTarget(null)}
      />
    </AppShell>
  );
}
