import { Fragment, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useGfCalls, useGfChat, useGfMessages } from '@/app/gf';
import {
  Alert,
  Badge,
  Card,
  Container,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';
import type { IGfLlmCall, IGfMessage } from '@/common/types';
import { AppShell } from '@/components/templates';

import s from './Gf.module.scss';
import { formatDateTime, formatGap, formatTime } from './gfFormat';
import { GfMemoryCard } from './GfMemoryCard';
import { GfScenesCard } from './GfScenesCard';

// a pause this long is shown between two messages
const GAP_MS = 60 * 60 * 1000;

// state fields in the order they are worth reading
const STATE_LABELS: [key: string, label: string][] = [
  ['isTogether', 'Together (a meeting)'],
  ['scene', 'Scene'],
  ['look', 'Look'],
  ['frame', 'Frame (a game)'],
  ['mood', 'Mood'],
  ['intention', 'Intention'],
  ['relationship', 'Relationship'],
  ['profile', 'Profile'],
  ['portrait', 'Portrait'],
  ['sceneSoFar', 'This scene so far'],
  ['observedSeq', 'Memory covers messages up to'],
  ['relationshipSeq', 'Relationship rewritten at message'],
  ['herLifeUntil', 'Her life made up until'],
  ['nextPingAt', 'Next ping'],
  ['pingReason', 'Ping reason'],
  ['unansweredPings', 'Unanswered pings'],
];

function show(value: unknown) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') {
    return Object.keys(value).length ? JSON.stringify(value, null, 2) : '—';
  }
  return String(value);
}

function Turn({
  message,
  calls,
}: {
  message: IGfMessage;
  calls: IGfLlmCall[];
}) {
  if (!message.director && !calls.length) return null;

  const tokensIn = calls.reduce((sum, c) => sum + c.inputTokens, 0);
  const tokensOut = calls.reduce((sum, c) => sum + c.outputTokens, 0);

  return (
    <details className={s.turn}>
      <summary>
        {calls.length} model call{calls.length === 1 ? '' : 's'}, {tokensIn} in
        / {tokensOut} out
        {message.director ? ', director' : ''}
      </summary>
      {message.director ? (
        <pre className={s.code}>{JSON.stringify(message.director, null, 2)}</pre>
      ) : null}
      {calls.length ? (
        <pre className={s.code}>
          {calls
            .map(
              (c) =>
                `${c.kind}  ${c.model ?? '?'}  ${c.inputTokens} in / ${c.outputTokens} out  ${c.latencyMs} ms`,
            )
            .join('\n')}
        </pre>
      ) : null}
    </details>
  );
}

/** A girlfriend mode chat: the feed, what each turn cost, and its state. */
export function GfChatPage() {
  const { id } = useParams();
  const chatId = id ?? null;

  const chat = useGfChat(chatId);
  const messages = useGfMessages(chatId);
  const calls = useGfCalls(chatId);

  const callsByMessage = useMemo(() => {
    const map = new Map<string, IGfLlmCall[]>();

    for (const call of calls.data ?? []) {
      if (!call.messageId) continue;
      map.set(call.messageId, [...(map.get(call.messageId) ?? []), call]);
    }

    return map;
  }, [calls.data]);

  const error = chat.error ?? messages.error;
  const data = chat.data;
  const feed = messages.data ?? [];

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <Typography variant="body" tone="muted">
            <Link to="/gf/chats">Girlfriend mode chats</Link>
          </Typography>
          <Stack
            direction="horizontal"
            gap="12px"
            style={{ alignItems: 'center', flexWrap: 'wrap' }}
          >
            <Typography variant="h2">
              {data ? data.character.name : 'Chat'}
            </Typography>
            {data ? (
              <>
                <Badge tone={data.status === 'active' ? 'success' : undefined}>
                  {data.status}
                </Badge>
                {data.isSimulation ? (
                  <Badge tone="accent">simulation</Badge>
                ) : null}
              </>
            ) : null}
          </Stack>
          {data ? (
            <Typography variant="body" tone="muted">
              {data.isSimulation
                ? 'Simulated user'
                : `User ${data.user.username ?? data.user.id}`}
              {' · '}started {formatDateTime(data.createdAt)}
              {' · '}
              {data.userMessages} of his messages, {data.messages} in all
              {data.timeShiftSec
                ? ` · clock shifted by ${formatGap(data.timeShiftSec * 1000)}`
                : ''}
            </Typography>
          ) : null}
        </div>

        {error ? (
          <Alert
            tone="warning"
            title="Unable to load the chat"
            description={
              error instanceof Error ? error.message : 'Please try again.'
            }
          />
        ) : null}

        <div className={s.columns}>
          <div className={s.feed}>
            {messages.isLoading ? <Skeleton height={320} /> : null}
            {feed.map((message, index) => {
              const previous = feed[index - 1];
              const gap = previous
                ? new Date(message.createdAt).getTime() -
                  new Date(previous.createdAt).getTime()
                : 0;
              const isHis = message.role === 'user';

              return (
                <Fragment key={message.id}>
                  {gap >= GAP_MS ? (
                    <div className={s.gap}>— {formatGap(gap)} later —</div>
                  ) : null}
                  <div className={`${s.message} ${isHis ? s.his : s.her}`}>
                    <div className={s.bubble}>{message.text}</div>
                    <span className={s.meta}>
                      #{message.seq} · {formatTime(message.createdAt)}
                      {message.kind !== 'text' ? ` · ${message.kind}` : ''}
                      {message.inFrame ? ' · in a game' : ''}
                    </span>
                  </div>
                  {/* under his message: the director and her answer; under
                      the last message of a batch: the observer */}
                  <Turn
                    message={message}
                    calls={callsByMessage.get(message.id) ?? []}
                  />
                </Fragment>
              );
            })}
          </div>

          <div className={s.side}>
            <Card padding="md">
              <Stack gap="12px">
                <Typography variant="h3">State now</Typography>
                {chat.isLoading ? <Skeleton height={200} /> : null}
                {data
                  ? STATE_LABELS.map(([key, label]) => (
                      <div key={key} className={s.stateRow}>
                        <Typography variant="body" tone="muted">
                          {label}
                        </Typography>
                        <pre className={s.code}>{show(data.state[key])}</pre>
                      </div>
                    ))
                  : null}
              </Stack>
            </Card>
            <GfScenesCard chatId={chatId} />
            <GfMemoryCard chatId={chatId} />
          </div>
        </div>
      </Container>
    </AppShell>
  );
}
