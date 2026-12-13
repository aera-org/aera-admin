import { useState } from 'react';

import {
  useGenerateGfSeed,
  useGfCharacter,
  useSaveGfSeed,
  useUpdateGfCharacter,
} from '@/app/gf';
import {
  Alert,
  Badge,
  Button,
  Field,
  Skeleton,
  Stack,
  Switch,
  Textarea,
  Typography,
} from '@/atoms';
import type { IGfCharacter, IGfSeed } from '@/common/types';

import s from '../CharacterDetailsPage.module.scss';
import { GfStarterPhotos } from './GfStarterPhotos';

type GfSectionProps = {
  characterId: string | null;
};

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const toText = (seed: IGfSeed | null) =>
  seed ? JSON.stringify(seed, null, 2) : '';

/**
 * Girlfriend mode data of the character: the card (one or two sentences,
 * written by hand), the seed (the base canon a model writes from the card)
 * and whether the character is offered to users.
 */
export function GfSection({ characterId }: GfSectionProps) {
  const { data, isLoading, error } = useGfCharacter(characterId);

  // owner and developer only: the other roles simply do not see the section
  if (error) return null;

  if (isLoading || !data) {
    return (
      <div className={s.section}>
        <div className={s.sectionHeader}>
          <Typography variant="h3">Girlfriend mode</Typography>
        </div>
        <Skeleton height={160} />
      </div>
    );
  }

  // a new version from the server starts the form over: the drafts are its
  // initial state, not something to sync
  return (
    <GfForm
      key={`${data.card}|${data.seededAt}|${data.isEnabled}`}
      characterId={characterId}
      data={data}
    />
  );
}

function GfForm({
  characterId,
  data,
}: {
  characterId: string | null;
  data: IGfCharacter;
}) {
  const update = useUpdateGfCharacter(characterId);
  const generate = useGenerateGfSeed(characterId);
  const saveSeed = useSaveGfSeed(characterId);

  const [card, setCard] = useState(data.card);
  const [seedText, setSeedText] = useState(toText(data.seed));
  const [seedError, setSeedError] = useState<string | null>(null);

  const isBusy = update.isPending || generate.isPending || saveSeed.isPending;
  const isCardChanged = card.trim() !== data.card;
  const isSeedChanged = seedText !== toText(data.seed);
  const hasSeed = Boolean(data.seed);

  const handleSaveSeed = () => {
    let seed: IGfSeed;

    try {
      seed = JSON.parse(seedText) as IGfSeed;
    } catch (e) {
      setSeedError(
        `Not valid JSON: ${e instanceof Error ? e.message : 'check the text'}`,
      );
      return;
    }

    setSeedError(null);
    saveSeed.mutate(seed);
  };

  return (
    <div className={s.section}>
      <div className={s.sectionHeader}>
        <Stack
          direction="horizontal"
          gap="12px"
          style={{ alignItems: 'center' }}
        >
          <Typography variant="h3">Girlfriend mode</Typography>
          <Badge tone={data.isEnabled ? 'success' : undefined}>
            {data.isEnabled ? 'Offered to users' : 'Off'}
          </Badge>
        </Stack>
        <Switch
          label="Offer to users"
          checked={data.isEnabled}
          disabled={isBusy || (!hasSeed && !data.isEnabled)}
          onChange={(event) => update.mutate({ isEnabled: event.target.checked })}
        />
      </div>

      <Stack gap="16px">
          <Field
            label="Card"
            labelFor="gf-card"
            hint="Who she is, in one or two sentences. The only part written by hand: the rest is generated from it."
          >
            <Textarea
              id="gf-card"
              rows={3}
              fullWidth
              value={card}
              onChange={(event) => setCard(event.target.value)}
              placeholder="A med student from Prague. Sarcastic, but gets attached fast."
            />
          </Field>

          <Stack direction="horizontal" gap="8px">
            <Button
              variant="secondary"
              size="sm"
              disabled={!isCardChanged || isBusy}
              loading={update.isPending}
              onClick={() => update.mutate({ card })}
            >
              Save card
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!data.card || isCardChanged || isBusy}
              loading={generate.isPending}
              onClick={() => generate.mutate()}
            >
              {hasSeed ? 'Regenerate seed' : 'Generate seed'}
            </Button>
          </Stack>

          {hasSeed ? (
            <Alert
              tone="info"
              description="Regenerating replaces the seed for new chats. Chats that have already started keep what she has told about herself."
            />
          ) : (
            <Alert
              tone="warning"
              title="No seed yet"
              description="Save the card and generate the seed. Without a seed the character cannot be offered to users."
            />
          )}

          <Field
            label="Seed"
            labelFor="gf-seed"
            hint={
              data.seededAt
                ? `Her base canon, the same for every user. Written ${dateTime.format(new Date(data.seededAt))}. Read it and fix what is off before offering her.`
                : 'Her base canon, the same for every user.'
            }
            error={seedError}
          >
            <Textarea
              id="gf-seed"
              rows={hasSeed ? 24 : 4}
              fullWidth
              invalid={Boolean(seedError)}
              value={seedText}
              onChange={(event) => setSeedText(event.target.value)}
              disabled={!hasSeed}
              spellCheck={false}
              style={{ fontFamily: 'var(--font-mono, monospace)' }}
            />
          </Field>

          <Stack direction="horizontal" gap="8px">
            <Button
              variant="secondary"
              size="sm"
              disabled={!isSeedChanged || isBusy}
              loading={saveSeed.isPending}
              onClick={handleSaveSeed}
            >
              Save seed
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!isSeedChanged || isBusy}
              onClick={() => {
                setSeedText(toText(data.seed));
                setSeedError(null);
              }}
            >
              Discard changes
            </Button>
        </Stack>

        <GfStarterPhotos characterId={characterId} hasSeed={hasSeed} />
      </Stack>
    </div>
  );
}
