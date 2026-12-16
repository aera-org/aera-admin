import { useState } from 'react';

import {
  useGenerateOfSeed,
  useSaveOfSeed,
  useUpdateOfPerson,
} from '@/app/of';
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  Input,
  Stack,
  Switch,
  Textarea,
} from '@/atoms';
import type { IOfPerson, IOfSeed } from '@/common/types';

import { formatMoney } from './ofFormat';
import { OfStarterPhotos } from './OfStarterPhotos';

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const toText = (seed: IOfSeed | null) =>
  seed ? JSON.stringify(seed, null, 2) : '';

/**
 * A person of the "of" vertical: the card (one or two sentences, written by
 * hand), the seed (the base canon a model writes from the card), the price of
 * the subscription and whether she talks to the fans of the bot.
 */
export function OfPersonForm({ data }: { data: IOfPerson }) {
  const update = useUpdateOfPerson(data.id);
  const generate = useGenerateOfSeed(data.id);
  const saveSeed = useSaveOfSeed(data.id);

  const [card, setCard] = useState(data.card);
  const [price, setPrice] = useState(String(data.subscriptionCents / 100));
  const [seedText, setSeedText] = useState(toText(data.seed));
  const [seedError, setSeedError] = useState<string | null>(null);

  const isBusy = update.isPending || generate.isPending || saveSeed.isPending;
  const isCardChanged = card.trim() !== data.card;
  const isSeedChanged = seedText !== toText(data.seed);
  const hasSeed = Boolean(data.seed);
  const priceCents = Math.round(Number(price) * 100);
  const isPriceValid = Number.isFinite(priceCents) && priceCents >= 0;
  const isPriceChanged = isPriceValid && priceCents !== data.subscriptionCents;

  const handleSaveSeed = () => {
    let seed: IOfSeed;

    try {
      seed = JSON.parse(seedText) as IOfSeed;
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
    <Card padding="md">
      <Stack gap="16px">
        <Stack
          direction="horizontal"
          gap="12px"
          style={{
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
          }}
        >
          <Stack
            direction="horizontal"
            gap="12px"
            style={{ alignItems: 'center', flexWrap: 'wrap' }}
          >
            <Badge tone={data.isEnabled ? 'success' : undefined}>
              {data.isEnabled ? 'Talks to fans' : 'Off'}
            </Badge>
            <Badge tone={data.loraId ? 'success' : 'warning'}>
              {data.loraId ? 'LoRA' : 'no LoRA: no photos'}
            </Badge>
            <Badge outline>{data.voiceId ? 'own voice' : 'default voice'}</Badge>
            <Badge outline>
              subscription {formatMoney(data.subscriptionCents)}
            </Badge>
          </Stack>
          <Switch
            label="Talks to fans"
            checked={data.isEnabled}
            disabled={isBusy || (!hasSeed && !data.isEnabled)}
            onChange={(event) =>
              update.mutate({ isEnabled: event.target.checked })
            }
          />
        </Stack>

        <Field
          label="Card"
          labelFor={`of-card-${data.id}`}
          hint="Who she is, in one or two sentences. The only part written by hand: the rest is generated from it."
        >
          <Textarea
            id={`of-card-${data.id}`}
            rows={3}
            fullWidth
            value={card}
            onChange={(event) => setCard(event.target.value)}
            placeholder="New on here and still figuring it out. A sweet blonde student who blushes at her own photos."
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

        <Stack
          direction="horizontal"
          gap="8px"
          style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}
        >
          <Field
            label="Subscription, $ a month"
            labelFor={`of-price-${data.id}`}
            hint="What /start costs him. Mocked: written down, not charged."
          >
            <Input
              id={`of-price-${data.id}`}
              type="number"
              min={0}
              step="0.01"
              value={price}
              invalid={!isPriceValid}
              onChange={(event) => setPrice(event.target.value)}
              style={{ width: 120 }}
            />
          </Field>
          <Button
            variant="secondary"
            size="sm"
            disabled={!isPriceChanged || isBusy}
            onClick={() => update.mutate({ subscriptionCents: priceCents })}
          >
            Save price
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
            description="Save the card and generate the seed. Without a seed she cannot talk to fans."
          />
        )}

        <Field
          label="Seed"
          labelFor={`of-seed-${data.id}`}
          hint={
            data.seededAt
              ? `Her base canon, the same for every fan. Written ${dateTime.format(new Date(data.seededAt))}. Read it and fix what is off before switching her on.`
              : 'Her base canon, the same for every fan.'
          }
          error={seedError}
        >
          <Textarea
            id={`of-seed-${data.id}`}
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

        <OfStarterPhotos personId={data.id} hasSeed={hasSeed} />
      </Stack>
    </Card>
  );
}
