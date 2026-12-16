import { useState } from 'react';

import { useCreateOfPerson, useOfPersons } from '@/app/of';
import {
  Alert,
  Button,
  Card,
  Container,
  EmptyState,
  Field,
  Input,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';
import { AppShell } from '@/components/templates';

import s from './Of.module.scss';
import { OfPersonForm } from './OfPersonForm';
import { OfTotalsCard } from './OfTotalsCard';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The persons of the "of" vertical: the models whose page the bot is. A
 * person is made once from a character of the main bots — the name, the
 * looks, the LoRA and the voice — and lives on her own from then on.
 */
export function OfPersonsPage() {
  const persons = useOfPersons();
  const create = useCreateOfPerson();
  const [characterId, setCharacterId] = useState('');

  const id = characterId.trim();
  const list = persons.data ?? [];

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <Typography variant="h2">OF persons</Typography>
          <Typography variant="body" tone="muted">
            The models of the demo. The bot is the page of the one named in
            OF_PERSON_ID, or of the first one that talks to fans.
          </Typography>
        </div>

        <OfTotalsCard />

        {persons.error ? (
          <Alert
            tone="warning"
            title="Unable to load the persons"
            description={
              persons.error instanceof Error
                ? persons.error.message
                : 'Please try again.'
            }
          />
        ) : null}

        {persons.isLoading ? <Skeleton height={240} /> : null}

        {list.map((person) => (
          <Stack key={person.id} gap="8px">
            <Stack
              direction="horizontal"
              gap="12px"
              style={{ alignItems: 'baseline', flexWrap: 'wrap' }}
            >
              <Typography variant="h3">
                {person.name} {person.emoji ?? ''}, {person.age}
              </Typography>
              <Typography variant="caption" tone="muted">
                {person.id}
              </Typography>
            </Stack>
            {/* a new version from the server starts the form over: the
                drafts are its initial state, not something to sync */}
            <OfPersonForm
              key={`${person.card}|${person.seededAt}|${person.isEnabled}|${person.subscriptionCents}`}
              data={person}
            />
          </Stack>
        ))}

        {!persons.isLoading && !persons.error && !list.length ? (
          <EmptyState
            title="Nobody yet"
            description="Make the first person from a character below."
          />
        ) : null}

        <Card padding="md">
          <Stack gap="12px">
            <Typography variant="h3">New person</Typography>
            <Stack
              direction="horizontal"
              gap="8px"
              style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}
            >
              <Field
                label="Character id"
                labelFor="of-new-character"
                hint="Her name, looks, LoRA and voice are taken from this character once. Nothing else of it is used."
              >
                <Input
                  id="of-new-character"
                  value={characterId}
                  placeholder="ec6c8d64-da6e-4c4d-a43e-c9d5c91be473"
                  invalid={Boolean(id) && !UUID.test(id)}
                  onChange={(event) => setCharacterId(event.target.value)}
                  style={{ width: 360 }}
                />
              </Field>
              <Button
                variant="primary"
                size="sm"
                disabled={!UUID.test(id) || create.isPending}
                loading={create.isPending}
                onClick={() =>
                  create.mutate(
                    { characterId: id },
                    { onSuccess: () => setCharacterId('') },
                  )
                }
              >
                Create
              </Button>
            </Stack>
          </Stack>
        </Card>
      </Container>
    </AppShell>
  );
}
