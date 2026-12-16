import { MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { useEffect, useMemo, useState } from 'react';

import { useCharacters } from '@/app/characters';
import {
  useCreateEmailBroadcast,
  useEmailBroadcastCount,
  useSendEmailBroadcastTest,
} from '@/app/email-broadcast';
import { notifyError } from '@/app/toast';
import { useWebUsers } from '@/app/web-users';
import { SendIcon } from '@/assets/icons';
import {
  Alert,
  Button,
  Checkbox,
  Container,
  Field,
  FormRow,
  Input,
  Modal,
  Popover,
  Select,
  Stack,
  Tag,
  Textarea,
  Typography,
} from '@/atoms';
import type {
  EmailBroadcastFilters,
  EmailBroadcastMessage,
  IFile,
  IWebUser,
} from '@/common/types';
import { FileDir } from '@/common/types';
import { FileUpload, SearchSelect } from '@/components/molecules';
import { AppShell } from '@/components/templates';

import s from '../../broadcast/BroadcastPage.module.scss';

type AudienceMode = 'all' | 'filters' | 'users';
type SubscriptionFilter = 'any' | 'subscribed' | 'unsubscribed';

type ValidationErrors = {
  audience?: string;
  subject?: string;
  text?: string;
  image?: string;
  cta?: string;
  url?: string;
  lastVisitedAfter?: string;
  lastVisitedBefore?: string;
  amount?: string;
};

const SEARCH_DEBOUNCE_MS = 300;
const MAX_TEST_EMAILS = 10;
const IMAGE_UPLOAD_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png';

const audienceOptions = [
  { label: 'All web users with emails on', value: 'all' },
  { label: 'Users by filters', value: 'filters' },
  { label: 'Specific users', value: 'users' },
];

const subscriptionOptions = [
  { label: 'Any', value: 'any' },
  { label: 'Subscribed only', value: 'subscribed' },
  { label: 'Not subscribed', value: 'unsubscribed' },
];

const numberFormatter = new Intl.NumberFormat('en-US');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function parseDateValue(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function parseList(value: string) {
  const items = value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(items));
}

/** Positive integer, or null when empty; undefined when invalid. */
function parseAmount(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1) return undefined;
  return parsed;
}

function formatWebUserName(user: IWebUser) {
  const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
  if (fullName) return fullName;
  if (user.username?.trim()) return `@${user.username.trim()}`;
  return 'No name';
}

/** a path of the web app, or an http(s) url */
function isValidLink(value: string) {
  if (value.startsWith('/')) return !value.startsWith('//');
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function EmailBroadcastPage() {
  const createMutation = useCreateEmailBroadcast();
  const countMutation = useEmailBroadcastCount();
  const testMutation = useSendEmailBroadcastTest();

  const [audienceMode, setAudienceMode] = useState<AudienceMode>('all');
  const [subscriptionFilter, setSubscriptionFilter] =
    useState<SubscriptionFilter>('any');
  const [lastVisitedAfter, setLastVisitedAfter] = useState('');
  const [lastVisitedBefore, setLastVisitedBefore] = useState('');
  const [amount, setAmount] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [isUserPickerOpen, setIsUserPickerOpen] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUsersMeta, setSelectedUsersMeta] = useState<
    Record<string, { label: string; meta: string }>
  >({});
  const [bulkUserIds, setBulkUserIds] = useState('');

  const [characterId, setCharacterId] = useState('');
  const [characterLabel, setCharacterLabel] = useState('');
  const [characterSearch, setCharacterSearch] = useState('');
  const [isLastChat, setIsLastChat] = useState(false);

  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<IFile | null>(null);
  const [cta, setCta] = useState('');
  const [url, setUrl] = useState('');
  const [code, setCode] = useState('');

  const [testEmailsText, setTestEmailsText] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [allUsersConfirmed, setAllUsersConfirmed] = useState(false);

  const isBusy = createMutation.isPending || testMutation.isPending;

  const debouncedCharacterSearch = useDebouncedValue(
    characterSearch,
    SEARCH_DEBOUNCE_MS,
  );
  const charactersQuery = useCharacters(
    {
      search: debouncedCharacterSearch.trim() || undefined,
      isCustom: false,
      order: 'DESC',
      skip: 0,
      take: 20,
    },
    { enabled: audienceMode === 'filters' },
  );
  const characterOptions = useMemo(
    () =>
      (charactersQuery.data?.data ?? []).map((character) => ({
        id: character.id,
        label: character.name,
        meta: character.type,
      })),
    [charactersQuery.data?.data],
  );

  const handleSelectCharacter = (value: string) => {
    setCharacterId(value);
    // the option leaves the list when the search changes
    setCharacterLabel(
      characterOptions.find((option) => option.id === value)?.label ?? '',
    );
    if (!value) setIsLastChat(false);
  };

  const debouncedUserSearch = useDebouncedValue(userSearch, SEARCH_DEBOUNCE_MS);
  const webUsersQuery = useWebUsers(
    {
      search: debouncedUserSearch.trim() || undefined,
      isAnonymous: false,
      order: 'DESC',
      skip: 0,
      take: 20,
    },
    { enabled: audienceMode === 'users' },
  );
  const selectedUserIdSet = useMemo(
    () => new Set(selectedUserIds),
    [selectedUserIds],
  );
  // only those who can get an email
  const userOptions = useMemo(
    () =>
      (webUsersQuery.data?.data ?? []).filter(
        (user) => user.email && !selectedUserIdSet.has(user.id),
      ),
    [selectedUserIdSet, webUsersQuery.data?.data],
  );
  const parsedBulkUserIds = useMemo(
    () => parseList(bulkUserIds),
    [bulkUserIds],
  );

  const addSelectedUser = (user: IWebUser) => {
    setSelectedUserIds((prev) =>
      prev.includes(user.id) ? prev : [...prev, user.id],
    );
    setSelectedUsersMeta((prev) => ({
      ...prev,
      [user.id]: { label: user.email ?? user.id, meta: user.id },
    }));
    setUserSearch('');
    setIsUserPickerOpen(false);
  };

  const addBulkUsers = () => {
    if (!parsedBulkUserIds.length) return;
    setSelectedUserIds((prev) =>
      Array.from(new Set([...prev, ...parsedBulkUserIds])),
    );
    setSelectedUsersMeta((prev) => {
      const next = { ...prev };
      for (const id of parsedBulkUserIds) {
        next[id] ??= { label: id, meta: 'Pasted ID' };
      }
      return next;
    });
    setBulkUserIds('');
  };

  const removeSelectedUser = (id: string) => {
    setSelectedUserIds((prev) => prev.filter((userId) => userId !== id));
  };

  const handleUserPickerOpenChange = (open: boolean) => {
    setIsUserPickerOpen(open);
    if (!open) setUserSearch('');
  };
  const testEmails = useMemo(
    () => parseList(testEmailsText),
    [testEmailsText],
  );
  const invalidTestEmail = testEmails.find(
    (email) => !EMAIL_PATTERN.test(email),
  );

  const messageErrors = useMemo<ValidationErrors>(() => {
    const errors: ValidationErrors = {};
    if (!subject.trim()) errors.subject = 'Enter a subject.';
    if (!text.trim()) errors.text = 'Enter the text.';
    if (!imageFile?.id) errors.image = 'Upload an image.';
    if (!cta.trim()) errors.cta = 'Enter the button text.';
    if (!url.trim()) {
      errors.url = 'Enter the button link.';
    } else if (!isValidLink(url.trim())) {
      errors.url = 'Enter a path like /chats or an http/https URL.';
    }
    return errors;
  }, [cta, imageFile?.id, subject, text, url]);

  const validationErrors = useMemo<ValidationErrors>(() => {
    const errors: ValidationErrors = { ...messageErrors };

    if (audienceMode === 'users' && selectedUserIds.length === 0) {
      errors.audience = 'Select at least one user.';
    }

    if (audienceMode === 'filters') {
      const parsedAfter = parseDateValue(lastVisitedAfter);
      const parsedBefore = parseDateValue(lastVisitedBefore);

      if (lastVisitedAfter.trim() && !parsedAfter) {
        errors.lastVisitedAfter = 'Invalid date and time.';
      }
      if (lastVisitedBefore.trim() && !parsedBefore) {
        errors.lastVisitedBefore = 'Invalid date and time.';
      }
      if (
        parsedAfter &&
        parsedBefore &&
        parsedAfter.getTime() > parsedBefore.getTime()
      ) {
        errors.lastVisitedBefore =
          '"Last visited before" must be after "Last visited after".';
      }
      if (
        subscriptionFilter === 'any' &&
        !lastVisitedAfter.trim() &&
        !lastVisitedBefore.trim() &&
        !characterId
      ) {
        errors.audience = 'Set at least one filter or choose all users.';
      }
    }

    if (audienceMode !== 'users' && parseAmount(amount) === undefined) {
      errors.amount = 'Enter a whole number, 1 or more, or leave empty.';
    }

    return errors;
  }, [
    amount,
    audienceMode,
    characterId,
    lastVisitedAfter,
    lastVisitedBefore,
    messageErrors,
    selectedUserIds.length,
    subscriptionFilter,
  ]);

  const errors = showErrors ? validationErrors : {};
  const isValid = Object.keys(validationErrors).length === 0;

  const buildMessage = (): EmailBroadcastMessage => ({
    subject: subject.trim(),
    text: text.trim(),
    imgId: imageFile?.id ?? '',
    cta: cta.trim(),
    url: url.trim(),
    code: code.trim() || undefined,
  });

  const buildFilters = (): EmailBroadcastFilters => {
    if (audienceMode === 'users') {
      return { userIds: selectedUserIds };
    }

    const filters: EmailBroadcastFilters = {};
    const parsedAmount = parseAmount(amount);
    if (parsedAmount) filters.amount = parsedAmount;

    if (audienceMode === 'all') {
      return filters;
    }

    if (subscriptionFilter === 'subscribed') filters.subscribed = true;
    if (subscriptionFilter === 'unsubscribed') filters.subscribed = false;

    const parsedAfter = parseDateValue(lastVisitedAfter);
    if (parsedAfter) filters.lastVisitedAfter = parsedAfter;

    const parsedBefore = parseDateValue(lastVisitedBefore);
    if (parsedBefore) filters.lastVisitedBefore = parsedBefore;

    if (characterId) {
      filters.characterId = characterId;
      if (isLastChat) filters.isLast = true;
    }

    return filters;
  };

  const resetForm = () => {
    setAudienceMode('all');
    setSubscriptionFilter('any');
    setLastVisitedAfter('');
    setLastVisitedBefore('');
    setAmount('');
    setUserSearch('');
    setIsUserPickerOpen(false);
    setSelectedUserIds([]);
    setSelectedUsersMeta({});
    setBulkUserIds('');
    setCharacterId('');
    setCharacterLabel('');
    setCharacterSearch('');
    setIsLastChat(false);
    setSubject('');
    setText('');
    setImageFile(null);
    setCta('');
    setUrl('');
    setCode('');
    setShowErrors(false);
    setIsConfirmOpen(false);
    setAllUsersConfirmed(false);
    countMutation.reset();
  };

  const sendTest = async () => {
    setShowErrors(true);
    if (Object.keys(messageErrors).length) return;
    if (!testEmails.length || invalidTestEmail) return;

    try {
      await testMutation.mutateAsync({
        message: buildMessage(),
        emails: testEmails.slice(0, MAX_TEST_EMAILS),
      });
    } catch {
      // Errors are handled in mutation callbacks.
    }
  };

  const openConfirmModal = () => {
    setShowErrors(true);
    if (!isValid) return;

    setAllUsersConfirmed(false);
    countMutation.reset();
    setIsConfirmOpen(true);
    void countMutation.mutateAsync(buildFilters()).catch(() => {
      // Errors are surfaced by the mutation toast and modal alert.
    });
  };

  const closeConfirmModal = () => {
    if (createMutation.isPending) return;
    setIsConfirmOpen(false);
  };

  const amountLimit =
    audienceMode !== 'users' ? (parseAmount(amount) ?? null) : null;
  const requiresAllUsersConfirm = audienceMode === 'all' && !amountLimit;
  // the backend count already takes `amount` into account
  const recipientCount = countMutation.data?.count ?? null;

  const sendBroadcast = async () => {
    if (requiresAllUsersConfirm && !allUsersConfirmed) return;
    if (!recipientCount) return;

    try {
      await createMutation.mutateAsync({
        message: buildMessage(),
        filters: buildFilters(),
      });
      resetForm();
    } catch {
      // Errors are handled in mutation callbacks.
    }
  };

  const countErrorMessage =
    countMutation.error instanceof Error
      ? countMutation.error.message
      : 'Unable to count email recipients.';
  const isSendDisabled =
    createMutation.isPending ||
    countMutation.isPending ||
    countMutation.isError ||
    !recipientCount ||
    (requiresAllUsersConfirm && !allUsersConfirmed);

  const testError = !showErrors
    ? undefined
    : invalidTestEmail
      ? `Not an email: ${invalidTestEmail}`
      : testEmails.length > MAX_TEST_EMAILS
        ? `At most ${MAX_TEST_EMAILS} addresses.`
        : undefined;

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <Typography variant="h2">Email Broadcast</Typography>
            <Typography variant="meta" tone="muted">
              Email the web users who keep marketing emails on. Each email has
              an unsubscribe link.
            </Typography>
          </div>

          <div className={s.headerActions}>
            <Button
              iconLeft={<SendIcon />}
              onClick={openConfirmModal}
              loading={createMutation.isPending}
              disabled={isBusy}
            >
              Review and send
            </Button>
            <Button variant="secondary" onClick={resetForm} disabled={isBusy}>
              Reset
            </Button>
          </div>
        </div>

        <Stack gap="16px" className={s.form}>
          <Alert
            tone="warning"
            title="Keep it SFW"
            description="No nudity or explicit text in the image, subject or text: the email provider bans it and can block the account. Lead to the site instead."
          />

          <div className={s.panel}>
            <div className={s.panelHeader}>
              <Typography variant="h3">Audience</Typography>
              <Typography variant="caption" tone="muted">
                Web users with an email who did not turn emails off or
                unsubscribe.
              </Typography>
            </div>

            <Stack gap="12px">
              <Field label="Send to" error={errors.audience}>
                <Select
                  size="sm"
                  value={audienceMode}
                  options={audienceOptions}
                  onChange={(value) => setAudienceMode(value as AudienceMode)}
                  disabled={isBusy}
                  fullWidth
                />
              </Field>

              {audienceMode === 'filters' ? (
                <FormRow columns={3}>
                  <Field label="Subscription status">
                    <Select
                      value={subscriptionFilter}
                      options={subscriptionOptions}
                      onChange={(value) =>
                        setSubscriptionFilter(value as SubscriptionFilter)
                      }
                      disabled={isBusy}
                      fullWidth
                    />
                  </Field>
                  <Field
                    label="Last visited after"
                    error={errors.lastVisitedAfter}
                  >
                    <Input
                      type="datetime-local"
                      size="sm"
                      value={lastVisitedAfter}
                      onChange={(event) =>
                        setLastVisitedAfter(event.target.value)
                      }
                      disabled={isBusy}
                      invalid={Boolean(errors.lastVisitedAfter)}
                      fullWidth
                    />
                  </Field>
                  <Field
                    label="Last visited before"
                    error={errors.lastVisitedBefore}
                  >
                    <Input
                      type="datetime-local"
                      size="sm"
                      value={lastVisitedBefore}
                      onChange={(event) =>
                        setLastVisitedBefore(event.target.value)
                      }
                      disabled={isBusy}
                      invalid={Boolean(errors.lastVisitedBefore)}
                      fullWidth
                    />
                  </Field>
                </FormRow>
              ) : null}

              {audienceMode === 'filters' ? (
                <FormRow columns={2}>
                  <Field
                    label="Character"
                    labelFor="email-broadcast-character"
                    hint="Optional. Only users who had a web chat with this character, in any of its scenarios."
                  >
                    <SearchSelect
                      id="email-broadcast-character"
                      value={characterId}
                      valueLabel={characterLabel}
                      options={characterOptions}
                      search={characterSearch}
                      onSearchChange={setCharacterSearch}
                      onSelect={handleSelectCharacter}
                      placeholder="Search by name"
                      loading={charactersQuery.isLoading}
                      emptyLabel="No characters found."
                      clearLabel="Any character"
                      disabled={isBusy}
                    />
                  </Field>
                  <Field
                    label="Last chat"
                    hint="Only users whose open chat (the last one) is with this character."
                  >
                    <Checkbox
                      checked={isLastChat}
                      onChange={(event) => setIsLastChat(event.target.checked)}
                      label="Their last chat is with this character"
                      disabled={!characterId || isBusy}
                    />
                  </Field>
                </FormRow>
              ) : null}

              {audienceMode !== 'users' ? (
                <Field
                  label="Max recipients"
                  labelFor="email-broadcast-amount"
                  hint="Optional. The oldest accounts first. Leave empty to send to everyone matched."
                  error={errors.amount}
                >
                  <Input
                    id="email-broadcast-amount"
                    type="number"
                    size="sm"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="No limit"
                    disabled={isBusy}
                    invalid={Boolean(errors.amount)}
                    fullWidth
                  />
                </Field>
              ) : null}

              {audienceMode === 'users' ? (
                <Stack gap="12px">
                  <Field
                    label="Find users"
                    hint="Search by email, name or username. Only users with an email are listed."
                  >
                    <Popover
                      open={isUserPickerOpen}
                      onOpenChange={handleUserPickerOpenChange}
                      disableTriggerToggle
                      trigger={
                        <div className={s.userPickerTrigger}>
                          <Input
                            size="sm"
                            value={userSearch}
                            onFocus={() => setIsUserPickerOpen(true)}
                            onChange={(event) => {
                              setUserSearch(event.target.value);
                              if (!isUserPickerOpen) setIsUserPickerOpen(true);
                            }}
                            iconLeft={<MagnifyingGlassIcon />}
                            placeholder="Start typing an email..."
                            disabled={isBusy}
                            fullWidth
                          />
                        </div>
                      }
                      content={
                        <div className={s.userPickerMenu}>
                          {webUsersQuery.isLoading ? (
                            <Typography variant="caption" tone="muted">
                              Loading users...
                            </Typography>
                          ) : userOptions.length === 0 ? (
                            <Typography variant="caption" tone="muted">
                              No users found.
                            </Typography>
                          ) : (
                            <div className={s.userPickerList}>
                              {userOptions.map((user) => (
                                <Button
                                  key={user.id}
                                  variant="ghost"
                                  size="sm"
                                  className={s.userOption}
                                  onClick={() => addSelectedUser(user)}
                                  fullWidth
                                >
                                  <span className={s.userOptionContent}>
                                    <Typography as="span" variant="control">
                                      {user.email}
                                    </Typography>
                                    <Typography
                                      as="span"
                                      variant="caption"
                                      tone="muted"
                                    >
                                      {`${formatWebUserName(user)} / ${user.id}`}
                                    </Typography>
                                  </span>
                                </Button>
                              ))}
                            </div>
                          )}
                        </div>
                      }
                    />
                  </Field>

                  <Field
                    label="Paste user IDs"
                    hint="Web user IDs, separated by spaces, commas or new lines. Users who turned emails off are skipped."
                  >
                    <Stack gap="8px">
                      <Textarea
                        size="sm"
                        rows={2}
                        value={bulkUserIds}
                        onChange={(event) => setBulkUserIds(event.target.value)}
                        placeholder="00000000-0000-0000-0000-000000000000"
                        disabled={isBusy}
                        fullWidth
                      />
                      <div className={s.inlineActions}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={addBulkUsers}
                          disabled={isBusy || parsedBulkUserIds.length === 0}
                        >
                          Add IDs
                        </Button>
                        <Typography variant="caption" tone="muted">
                          {parsedBulkUserIds.length > 0
                            ? `${parsedBulkUserIds.length} IDs ready`
                            : 'No IDs parsed'}
                        </Typography>
                      </div>
                    </Stack>
                  </Field>

                  {selectedUserIds.length > 0 ? (
                    <div className={s.selectedUsers}>
                      {selectedUserIds.map((id) => (
                        <Tag key={id} onRemove={() => removeSelectedUser(id)}>
                          {`${selectedUsersMeta[id]?.label ?? id}${
                            selectedUsersMeta[id]?.label === id ? '' : ` (${id})`
                          }`}
                        </Tag>
                      ))}
                    </div>
                  ) : null}
                </Stack>
              ) : null}
            </Stack>
          </div>

          <div className={s.panel}>
            <div className={s.panelHeader}>
              <Typography variant="h3">Email</Typography>
              <Typography variant="caption" tone="muted">
                An image, a heading, the text and one button.
              </Typography>
            </div>

            <Stack gap="12px">
              <Field
                label="Subject"
                hint="Also the heading of the email."
                error={errors.subject}
                labelFor="email-broadcast-subject"
              >
                <Input
                  id="email-broadcast-subject"
                  size="sm"
                  maxLength={200}
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  invalid={Boolean(errors.subject)}
                  disabled={isBusy}
                  fullWidth
                />
              </Field>

              <Field
                label="Text"
                error={errors.text}
                labelFor="email-broadcast-text"
              >
                <Textarea
                  id="email-broadcast-text"
                  size="sm"
                  rows={4}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  invalid={Boolean(errors.text)}
                  disabled={isBusy}
                  fullWidth
                />
              </Field>

              <Field label="Image" error={errors.image}>
                <FileUpload
                  label="Image file (JPEG or PNG, SFW)"
                  folder={FileDir.Public}
                  accept={IMAGE_UPLOAD_ACCEPT}
                  value={imageFile}
                  disabled={isBusy}
                  onChange={(file) => setImageFile(file)}
                  onError={(message) =>
                    notifyError(new Error(message), 'Unable to upload image.')
                  }
                />
              </Field>

              <FormRow columns={2}>
                <Field
                  label="Button text"
                  error={errors.cta}
                  labelFor="email-broadcast-cta"
                >
                  <Input
                    id="email-broadcast-cta"
                    size="sm"
                    maxLength={60}
                    value={cta}
                    onChange={(event) => setCta(event.target.value)}
                    placeholder="Open chat"
                    invalid={Boolean(errors.cta)}
                    disabled={isBusy}
                    fullWidth
                  />
                </Field>
                <Field
                  label="Button link"
                  hint="A path of the web app (/chats) or a full https URL."
                  error={errors.url}
                  labelFor="email-broadcast-url"
                >
                  <Input
                    id="email-broadcast-url"
                    size="sm"
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    placeholder="/chats"
                    invalid={Boolean(errors.url)}
                    disabled={isBusy}
                    fullWidth
                  />
                </Field>
              </FormRow>

              <Field
                label="Promo code (optional)"
                hint="Shown in a box above the button. Create the code itself separately."
                labelFor="email-broadcast-code"
              >
                <Input
                  id="email-broadcast-code"
                  size="sm"
                  maxLength={60}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  disabled={isBusy}
                  fullWidth
                />
              </Field>
            </Stack>
          </div>

          <div className={s.panel}>
            <div className={s.panelHeader}>
              <Typography variant="h3">Test</Typography>
              <Typography variant="caption" tone="muted">
                Send this email right away to a few addresses to check it.
              </Typography>
            </div>

            <Stack gap="12px">
              <Field
                label="Addresses"
                hint={`Up to ${MAX_TEST_EMAILS}, separated by spaces or commas.`}
                error={testError}
                labelFor="email-broadcast-test"
              >
                <Input
                  id="email-broadcast-test"
                  size="sm"
                  value={testEmailsText}
                  onChange={(event) => setTestEmailsText(event.target.value)}
                  placeholder="me@example.com"
                  invalid={Boolean(testError)}
                  disabled={isBusy}
                  fullWidth
                />
              </Field>
              <div className={s.inlineActions}>
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft={<SendIcon />}
                  onClick={sendTest}
                  loading={testMutation.isPending}
                  disabled={isBusy || testEmails.length === 0}
                >
                  Send test
                </Button>
              </div>
            </Stack>
          </div>
        </Stack>
      </Container>

      <Modal
        open={isConfirmOpen}
        title="Confirm email broadcast"
        onClose={closeConfirmModal}
        actions={
          <div className={s.modalActions}>
            <Button
              variant="secondary"
              onClick={closeConfirmModal}
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              iconLeft={<SendIcon />}
              onClick={sendBroadcast}
              loading={createMutation.isPending}
              disabled={isSendDisabled}
            >
              Send emails
            </Button>
          </div>
        }
      >
        <Stack gap="12px">
          <Typography variant="body">
            The emails are queued right away and cannot be recalled.
          </Typography>
          {countMutation.isPending ? (
            <Typography variant="body" tone="muted">
              Counting recipients...
            </Typography>
          ) : null}
          {recipientCount !== null ? (
            <Typography variant="body">
              Will be sent to {numberFormatter.format(recipientCount)} users
              {amountLimit ? ` (limit ${numberFormatter.format(amountLimit)})` : ''}
            </Typography>
          ) : null}
          {recipientCount === 0 ? (
            <Typography variant="body" tone="muted">
              Nobody matches: nothing to send.
            </Typography>
          ) : null}
          {audienceMode === 'filters' && characterId ? (
            <Typography variant="body" tone="muted">
              Only users who had a web chat with{' '}
              {characterLabel || 'this character'}
              {isLastChat ? ', and it is their last chat' : ''}.
            </Typography>
          ) : null}
          {countMutation.isError ? (
            <Alert
              tone="danger"
              title="Unable to count email recipients."
              description={countErrorMessage}
            />
          ) : null}
          {requiresAllUsersConfirm ? (
            <Checkbox
              checked={allUsersConfirmed}
              onChange={(event) => setAllUsersConfirmed(event.target.checked)}
              label="I understand this email goes to all web users with emails on."
              disabled={createMutation.isPending}
            />
          ) : null}
        </Stack>
      </Modal>
    </AppShell>
  );
}
