import { useState } from 'react';

import { useGfMemory, useRunGfObserver } from '@/app/gf';
import {
  Badge,
  Button,
  Card,
  Skeleton,
  Stack,
  Switch,
  Typography,
} from '@/atoms';
import type { GfMemoryType, IGfMemory } from '@/common/types';

import s from './Gf.module.scss';

// in the order they are worth reading
const GROUPS: [type: GfMemoryType, label: string][] = [
  ['boundary', 'His boundaries'],
  ['user', 'About him'],
  ['canon', 'Her canon (beyond the seed)'],
  ['thread', 'Threads'],
  ['milestone', 'Milestones'],
];

const WHOSE = { he: 'his', she: 'hers', both: 'both' } as const;

function MemoryRecord({ record }: { record: IGfMemory }) {
  const isActive = record.status === 'active';
  const details = [
    `w${record.weight}`,
    `#${record.fromSeq}${record.toSeq !== record.fromSeq ? `–${record.toSeq}` : ''}`,
    record.who ? WHOSE[record.who] : '',
    record.due ? `due ${record.due}` : '',
  ].filter(Boolean);

  return (
    <div className={`${s.record} ${isActive ? '' : s.recordEnded}`}>
      <div>
        {record.text}
        {record.feeling ? (
          <span className={s.recordNote}> — felt: {record.feeling}</span>
        ) : null}
      </div>
      <span className={s.meta}>
        {details.join(' · ')}
        {!isActive ? ` · ${record.status} at #${record.endedSeq ?? '?'}` : ''}
        {record.outcome ? ` · ${record.outcome}` : ''}
      </span>
    </div>
  );
}

/** What the observer has remembered, and a button to run it now. */
export function GfMemoryCard({ chatId }: { chatId: string | null }) {
  const memory = useGfMemory(chatId);
  const run = useRunGfObserver(chatId);
  const [showEnded, setShowEnded] = useState(false);

  const records = (memory.data ?? []).filter(
    (r) => showEnded || r.status === 'active',
  );
  const active = (memory.data ?? []).filter((r) => r.status === 'active');

  return (
    <Card padding="md">
      <Stack gap="12px">
        <Stack
          direction="horizontal"
          gap="8px"
          style={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Typography variant="h3">Memory</Typography>
          <Badge>{active.length} active</Badge>
        </Stack>
        <Stack
          direction="horizontal"
          gap="12px"
          style={{ alignItems: 'center', flexWrap: 'wrap' }}
        >
          <Button
            variant="secondary"
            size="sm"
            loading={run.isPending}
            disabled={!chatId}
            onClick={() => run.mutate()}
          >
            Run the observer now
          </Button>
          <Switch
            label="Show retired and replaced"
            checked={showEnded}
            onChange={(event) => setShowEnded(event.target.checked)}
          />
        </Stack>
        {memory.isLoading ? <Skeleton height={160} /> : null}
        {memory.data && !memory.data.length ? (
          <Typography variant="body" tone="muted">
            Nothing yet: the observer reads every few of his messages.
          </Typography>
        ) : null}
        {GROUPS.map(([type, label]) => {
          const group = records.filter((r) => r.type === type);

          if (!group.length) return null;

          return (
            <div key={type} className={s.stateRow}>
              <Typography variant="body" tone="muted">
                {label}
              </Typography>
              {group.map((record) => (
                <MemoryRecord key={record.id} record={record} />
              ))}
            </div>
          );
        })}
      </Stack>
    </Card>
  );
}
