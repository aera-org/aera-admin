import { useState } from 'react';

import { useGfScenes, useShiftGfTime } from '@/app/gf';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';

import s from './Gf.module.scss';
import { formatDateTime } from './gfFormat';

/**
 * Closed scenes of the chat, and moving its clock forward to check a pause
 * ("he is back after three days") without waiting.
 */
export function GfScenesCard({ chatId }: { chatId: string | null }) {
  const scenes = useGfScenes(chatId);
  const shift = useShiftGfTime(chatId);
  const [hours, setHours] = useState('26');
  const value = Number(hours);

  return (
    <Card padding="md">
      <Stack gap="12px">
        <Stack
          direction="horizontal"
          gap="8px"
          style={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Typography variant="h3">Scenes</Typography>
          <Badge>{scenes.data?.length ?? 0} closed</Badge>
        </Stack>

        <Stack
            direction="horizontal"
            gap="8px"
            style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}
          >
            <Field label="Move the clock forward, hours" labelFor="gf-shift">
              <Input
                id="gf-shift"
                type="number"
                size="sm"
                min={0.1}
                max={720}
                value={hours}
                onChange={(event) => setHours(event.target.value)}
              />
            </Field>
            <Button
              variant="secondary"
              size="sm"
              loading={shift.isPending}
              disabled={!chatId || !(value > 0 && value <= 720)}
              onClick={() => shift.mutate(value)}
            >
              Shift time
            </Button>
          </Stack>
        <Typography variant="caption" tone="muted">
          Testers&apos; and simulated chats only: his next message comes after
          this pause.
        </Typography>

        {scenes.isLoading ? <Skeleton height={120} /> : null}
        {scenes.data && !scenes.data.length ? (
          <Typography variant="body" tone="muted">
            None closed yet: a scene closes on a goodbye or after a long
            silence.
          </Typography>
        ) : null}
        {[...(scenes.data ?? [])].reverse().map((scene) => (
          <div key={scene.id} className={s.record}>
            <div>
              {scene.summary ?? (
                <span className={s.recordNote}>
                  the observer has not written the record yet
                </span>
              )}
              {scene.feeling ? (
                <span className={s.recordNote}> — felt: {scene.feeling}</span>
              ) : null}
            </div>
            {scene.ending ? <div className={s.meta}>{scene.ending}</div> : null}
            <span className={s.meta}>
              #{scene.fromSeq}–#{scene.toSeq} · {scene.kind}
              {scene.place ? ` (${scene.place})` : ''} · closed by{' '}
              {scene.closedBy} · {formatDateTime(scene.endedAt)}
            </span>
          </div>
        ))}
      </Stack>
    </Card>
  );
}
