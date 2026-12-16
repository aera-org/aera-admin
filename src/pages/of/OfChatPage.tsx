import { Fragment, useMemo } from 'react';
import { useParams } from 'react-router-dom';

import {
  useOfCalls,
  useOfChat,
  useOfChatPhotos,
  useOfMessages,
} from '@/app/of';
import {
  Alert,
  Badge,
  Card,
  Container,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';
import type { IOfImage, IOfLlmCall, IOfMessage } from '@/common/types';
import { AppShell } from '@/components/templates';

import s from './Of.module.scss';
import { formatDateTime, formatGap, formatMoney, formatTime } from './ofFormat';
import { OfMemoryCard } from './OfMemoryCard';
import { OfPurchasesCard } from './OfPurchasesCard';
import { OfScenesCard } from './OfScenesCard';

// a pause this long is shown between two messages
const GAP_MS = 60 * 60 * 1000;

// state fields in the order they are worth reading
const STATE_LABELS: [key: string, label: string][] = [
  ['isTogether', 'In a fantasy (sexting)'],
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

/**
 * Her photo in the feed: the picture, how explicit, and what it cost him —
 * free (went open) or with a price (went covered: still locked, or bought).
 */
function PhotoBubble({
  message,
  photo,
}: {
  message: IOfMessage;
  photo?: IOfImage;
}) {
  const meta = (message.meta ?? {}) as {
    blurred?: boolean;
    openedAt?: string;
    pending?: boolean;
    gift?: boolean;
    priceCents?: number;
    discounted?: boolean;
  };
  const level = ['dressed', 'lingerie', 'nude', 'sex'][photo?.explicitness ?? 0];

  return (
    <div>
      {photo?.url ? (
        <img
          src={photo.url}
          alt={photo.look}
          style={{ maxWidth: 240, borderRadius: 8, display: 'block' }}
        />
      ) : null}
      <div className={s.chips}>
        {meta.blurred ? (
          <>
            <Badge tone="warning" className={s.chip}>
              {meta.priceCents ? formatMoney(meta.priceCents) : 'paid'}
            </Badge>
            {meta.discounted ? (
              <Badge outline className={s.chip}>
                cheaper
              </Badge>
            ) : null}
            {meta.openedAt ? (
              <Badge tone="success" className={s.chip}>
                bought
              </Badge>
            ) : (
              <Badge outline className={s.chip}>
                locked
              </Badge>
            )}
          </>
        ) : (
          <Badge outline className={s.chip}>
            free
          </Badge>
        )}
        {meta.gift ? (
          <Badge outline className={s.chip}>
            after a tip
          </Badge>
        ) : null}
        {meta.pending ? (
          <Badge outline className={s.chip}>
            on its way
          </Badge>
        ) : null}
      </div>
      <div className={s.meta}>
        {message.text} · {level}
        {photo?.isStarter ? ' · starter' : ''}
      </div>
    </div>
  );
}

/** Her message nobody asked for: why she wrote first. */
function pingOf(message: IOfMessage) {
  const meta = message.meta as {
    ping?: { reason: string; nth: number };
    opened?: boolean;
    tipButton?: boolean;
  } | null;

  return [
    meta?.ping ? ` · wrote first: ${meta.ping.reason} #${meta.ping.nth}` : '',
    meta?.opened ? ' · her reaction to the unlock' : '',
    meta?.tipButton ? ' · tip buttons' : '',
  ].join('');
}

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
  message: IOfMessage;
  calls: IOfLlmCall[];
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

/** A chat of the "of" vertical: the feed, what it earned, and its state. */
export function OfChatPage() {
  const { id } = useParams();
  const chatId = id ?? null;

  const chat = useOfChat(chatId);
  const messages = useOfMessages(chatId);
  const calls = useOfCalls(chatId);
  const photos = useOfChatPhotos(chatId);
  const photoById = useMemo(
    () => new Map((photos.data ?? []).map((p) => [p.id, p])),
    [photos.data],
  );

  const callsByMessage = useMemo(() => {
    const map = new Map<string, IOfLlmCall[]>();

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
          <Stack
            direction="horizontal"
            gap="12px"
            style={{ alignItems: 'center', flexWrap: 'wrap' }}
          >
            <Typography variant="h2">
              {data ? data.person.name : 'Chat'}
            </Typography>
            {data ? (
              <>
                <Badge tone={data.status === 'active' ? 'success' : undefined}>
                  {data.status}
                </Badge>
                <Badge tone="accent">{formatMoney(data.totalCents)}</Badge>
              </>
            ) : null}
          </Stack>
          {data ? (
            <Typography variant="body" tone="muted">
              Fan {data.user.username ?? data.user.firstName ?? data.user.id}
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
                    <div className={s.bubble}>
                      {message.kind === 'photo' ? (
                        <PhotoBubble
                          message={message}
                          photo={photoById.get(
                            String(
                              (message.meta as { imageId?: string } | null)
                                ?.imageId ?? '',
                            ),
                          )}
                        />
                      ) : (
                        message.text
                      )}
                    </div>
                    <span className={s.meta}>
                      #{message.seq} · {formatTime(message.createdAt)}
                      {message.kind !== 'text' ? ` · ${message.kind}` : ''}
                      {message.inFrame ? ' · in a game' : ''}
                      {pingOf(message)}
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
            <OfPurchasesCard chatId={chatId} />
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
            <OfScenesCard chatId={chatId} />
            <OfMemoryCard chatId={chatId} />
          </div>
        </div>
      </Container>
    </AppShell>
  );
}
