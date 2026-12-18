import { useState } from 'react';

import {
  useGenerateGfSeed,
  useGfCharacter,
  useGfVariants,
  useSaveGfSeed,
  useSeedMissingGf,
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
import type { IGfCharacter, IGfSeed, IGfVariant } from '@/common/types';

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

/** What a tab says about a seed: written or not, offered or not. */
const stateOf = (v: IGfVariant) =>
  !v.hasSeed ? 'no seed' : v.isEnabled ? 'on' : 'off';

const nameOf = (v: IGfVariant) =>
  v.scenarioId ? [v.emoji, v.name].filter(Boolean).join(' ') : 'Ordinary';

/**
 * Girlfriend mode data of the character. She has a seed per scenario of hers
 * — written by a model from the scenario, the card too — and one more
 * without a scenario, the ordinary one: a card written by hand and a seed
 * from it. Each is read and turned on by itself; a user picks among those
 * that are on.
 */
export function GfSection({ characterId }: GfSectionProps) {
  const variants = useGfVariants(characterId);
  const seedMissing = useSeedMissingGf(characterId);
  // undefined — nothing picked yet: the first scenario, or the ordinary one
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const list = variants.data ?? [];
  const scenarioId =
    picked === undefined ? (list[0]?.scenarioId ?? null) : picked;
  const { data, isLoading, error } = useGfCharacter(characterId, scenarioId);

  // owner and developer only: the other roles simply do not see the section
  if (error || variants.error) return null;

  if (isLoading || variants.isLoading || !data) {
    return (
      <div className={s.section}>
        <div className={s.sectionHeader}>
          <Typography variant="h3">Girlfriend mode</Typography>
        </div>
        <Skeleton height={160} />
      </div>
    );
  }

  return (
    <div className={s.section}>
      <div className={s.sectionHeader}>
        <Typography variant="h3">Girlfriend mode</Typography>
        <Button
          variant="secondary"
          size="sm"
          loading={seedMissing.isPending}
          onClick={() => seedMissing.mutate()}
        >
          Write the seeds of all scenarios
        </Button>
      </div>

      <Stack gap="16px">
        <Alert
          tone="info"
          description="She has a seed per scenario: who she is when he comes from it. With several turned on he is asked which she is at the start; with one there is no question. The ordinary one is the girl without a scenario."
        />

        <Stack direction="horizontal" gap="8px" style={{ flexWrap: 'wrap' }}>
          {list.map((v) => (
            <Button
              key={v.scenarioId ?? 'ordinary'}
              variant={v.scenarioId === scenarioId ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setPicked(v.scenarioId)}
            >
              {nameOf(v)} · {stateOf(v)}
            </Button>
          ))}
        </Stack>

        {/* a new version from the server starts the form over: the drafts
            are its initial state, not something to sync */}
        <GfForm
          key={`${scenarioId}|${data.card}|${data.seededAt}|${data.isEnabled}`}
          characterId={characterId}
          scenarioId={scenarioId}
          data={data}
        />
      </Stack>
    </div>
  );
}

function GfForm({
  characterId,
  scenarioId,
  data,
}: {
  characterId: string | null;
  scenarioId: string | null;
  data: IGfCharacter;
}) {
  const update = useUpdateGfCharacter(characterId, scenarioId);
  const generate = useGenerateGfSeed(characterId, scenarioId);
  const saveSeed = useSaveGfSeed(characterId, scenarioId);
  // the seed of a scenario is written from the scenario, the card with it
  const fromScenario = Boolean(scenarioId);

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
    <Stack gap="16px">
      <Stack
        direction="horizontal"
        gap="12px"
        style={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Badge tone={data.isEnabled ? 'success' : undefined}>
          {data.isEnabled ? 'Offered to users' : 'Off'}
        </Badge>
        <Switch
          label="Offer to users"
          checked={data.isEnabled}
          disabled={isBusy || (!hasSeed && !data.isEnabled)}
          onChange={(event) => update.mutate({ isEnabled: event.target.checked })}
        />
      </Stack>

      <Stack gap="16px">
          <Field
            label="Card"
            labelFor="gf-card"
            hint={
              fromScenario
                ? 'Who she is and what he is to her. Written by the model from the scenario, together with the seed; fix it here if it is off.'
                : 'Who she is, in one or two sentences. The only part written by hand: the rest is generated from it.'
            }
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
              disabled={(!fromScenario && !data.card) || isCardChanged || isBusy}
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
              description={
                fromScenario
                  ? 'Generate the seed: it is written from the scenario — who she is, her life, her looks and wardrobe, how the chat starts. Without a seed she cannot be offered to users.'
                  : 'Save the card and generate the seed. Without a seed the character cannot be offered to users.'
              }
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

        <GfStarterPhotos
          characterId={characterId}
          scenarioId={scenarioId}
          hasSeed={hasSeed}
        />
      </Stack>
    </Stack>
  );
}
