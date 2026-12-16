import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useGfChats } from '@/app/gf';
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
import type { GfChatStatus } from '@/common/types';
import { AppShell } from '@/components/templates';

import s from './Gf.module.scss';
import { formatDateTime } from './gfFormat';

const PAGE_SIZE = 25;

const KIND_OPTIONS = [
  { label: 'Real and simulated', value: 'all' },
  { label: 'Real users', value: 'real' },
  { label: 'Simulated', value: 'sim' },
];

const STATUS_OPTIONS = [
  { label: 'Any status', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'Paused', value: 'paused' },
];

const COLUMNS = [
  { key: 'character', label: 'Character' },
  { key: 'user', label: 'User' },
  { key: 'messages', label: 'Messages (his / all)' },
  { key: 'last', label: 'His last message' },
  { key: 'status', label: 'Status' },
];

/** Girlfriend mode chats: the list. The chat itself opens on a click. */
export function GfChatsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('all');

  const { data, isLoading, error } = useGfChats({
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    isSimulation: kind === 'all' ? undefined : kind === 'sim',
    status: status === 'all' ? undefined : (status as GfChatStatus),
  });

  const chats = useMemo(() => data?.data ?? [], [data]);

  const rows = useMemo(
    () =>
      chats.map((chat) => ({
        character: <Typography variant="body">{chat.character.name}</Typography>,
        user: (
          <Typography variant="body">
            {chat.isSimulation
              ? 'simulated user'
              : (chat.user.username ?? chat.user.id.slice(0, 8))}
          </Typography>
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
          <>
            <Badge tone={chat.status === 'active' ? 'success' : undefined}>
              {chat.status}
            </Badge>{' '}
            {chat.isSimulation ? <Badge tone="accent">simulation</Badge> : null}
          </>
        ),
      })),
    [chats],
  );

  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <Typography variant="h2">Girlfriend mode chats</Typography>
          <Typography variant="body" tone="muted">
            Whole conversations, with what the engine decided on every turn.
            For tuning the prompts.
          </Typography>
        </div>

        <div className={s.filters}>
          <Field label="Who" labelFor="gf-kind">
            <Select
              id="gf-kind"
              options={KIND_OPTIONS}
              value={kind}
              onChange={(value) => {
                setKind(value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="Status" labelFor="gf-status">
            <Select
              id="gf-status"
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
                onClick: () => navigate(`/gf/chats/${chats[index].id}`),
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
            description="They appear when somebody starts one: /girlfriend in the bot, or her card in the mini app."
          />
        )}
      </Container>
    </AppShell>
  );
}
