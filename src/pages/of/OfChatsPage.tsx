import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useOfChats, useOfPersons } from '@/app/of';
import {
  Alert,
  Badge,
  Container,
  EmptyState,
  Field,
  Pagination,
  Select,
  Skeleton,
  Table,
  Typography,
} from '@/atoms';
import type { OfChatStatus } from '@/common/types';
import { AppShell } from '@/components/templates';

import s from './Of.module.scss';
import { formatDateTime, formatMoney } from './ofFormat';
import { OfTotalsCard } from './OfTotalsCard';

const PAGE_SIZE = 25;

const STATUS_OPTIONS = [
  { label: 'Any status', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Put aside (restarted)', value: 'paused' },
];

const COLUMNS = [
  { key: 'person', label: 'Person' },
  { key: 'user', label: 'Fan' },
  { key: 'earned', label: 'Earned' },
  { key: 'messages', label: 'Messages (his / all)' },
  { key: 'last', label: 'His last message' },
  { key: 'status', label: 'Status' },
];

/** Chats of the "of" vertical: the list. The chat itself opens on a click. */
export function OfChatsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [personId, setPersonId] = useState('all');
  const [status, setStatus] = useState('all');
  const persons = useOfPersons();

  const { data, isLoading, error } = useOfChats({
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    personId: personId === 'all' ? undefined : personId,
    status: status === 'all' ? undefined : (status as OfChatStatus),
  });

  const chats = useMemo(() => data?.data ?? [], [data]);
  const personOptions = useMemo(
    () => [
      { label: 'Everybody', value: 'all' },
      ...(persons.data ?? []).map((p) => ({ label: p.name, value: p.id })),
    ],
    [persons.data],
  );

  const rows = useMemo(
    () =>
      chats.map((chat) => ({
        person: <Typography variant="body">{chat.person.name}</Typography>,
        user: (
          <Typography variant="body">
            {chat.user.username ??
              chat.user.firstName ??
              chat.user.id.slice(0, 8)}
          </Typography>
        ),
        earned: (
          <Typography variant="body">{formatMoney(chat.totalCents)}</Typography>
        ),
        messages: (
          <Typography variant="body">
            {chat.userMessages} / {chat.messages}
          </Typography>
        ),
        last: (
          <Typography variant="body" tone="muted">
            {formatDateTime(chat.lastUserMessageAt)}
          </Typography>
        ),
        status: (
          <Badge tone={chat.status === 'active' ? 'success' : undefined}>
            {chat.status}
          </Badge>
        ),
      })),
    [chats],
  );

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <Typography variant="h2">OF chats</Typography>
          <Typography variant="body" tone="muted">
            The demo of a model&apos;s page: whole conversations with her fans,
            what the engine decided on every turn and what each chat earned.
            The payments are mocked.
          </Typography>
        </div>

        <OfTotalsCard personId={personId === 'all' ? undefined : personId} />

        <div className={s.filters}>
          <Field label="Person" labelFor="of-person">
            <Select
              id="of-person"
              options={personOptions}
              value={personId}
              onChange={(value) => {
                setPersonId(value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="Status" labelFor="of-status">
            <Select
              id="of-status"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
          </Field>
        </div>

        {error ? (
          <Alert
            tone="warning"
            title="Unable to load the chats"
            description={
              error instanceof Error ? error.message : 'Please try again.'
            }
          />
        ) : null}

        {isLoading && !data ? (
          <Skeleton height={240} />
        ) : chats.length ? (
          <>
            <Table
              columns={COLUMNS}
              rows={rows}
              scrollable
              getRowProps={(_row, index) => ({
                className: s.row,
                onClick: () => navigate(`/of/chats/${chats[index].id}`),
              })}
            />
            {totalPages > 1 ? (
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={setPage}
              />
            ) : null}
          </>
        ) : error ? null : (
          <EmptyState
            title="No chats yet"
            description="They appear when somebody presses /start in the bot of the vertical."
          />
        )}
      </Container>
    </AppShell>
  );
}
