import { MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { useEffect, useMemo, useState } from 'react';

import {
  useBroadcastCount,
  useCreateBroadcast,
  useTranslateBroadcast,
} from '@/app/broadcast';
import { useCharacters } from '@/app/characters';
import { notifyError } from '@/app/toast';
import { useUsers } from '@/app/users';
import { PlusIcon, SendIcon } from '@/assets/icons';
import {
  Alert,
  Button,
  ButtonGroup,
  Checkbox,
  Container,
  Field,
  FormRow,
  Input,
  Modal,
  Popover,
  Select,
  Stack,
  Switch,
  Tabs,
  Tag,
  Textarea,
  Typography,
} from '@/atoms';
import { isX } from '@/common/is-x';
import type {
  BroadcastDto,
  BroadcastFilters,
  BroadcastI18n,
  BroadcastLanguage,
  IFile,
  ITgUser,
} from '@/common/types';
import {
  BROADCAST_I18N_LANGUAGES,
  BROADCAST_LANGUAGE_NAMES,
  FileDir,
  MessageActionType,
} from '@/common/types';
import { FileUpload, SearchSelect } from '@/components/molecules';
import { AppShell } from '@/components/templates';

import s from './BroadcastPage.module.scss';

type AudienceMode = 'all' | 'filters' | 'users';
type SubscriptionFilter = 'any' | 'subscribed' | 'unsubscribed';

type MessageActionDraft = {
  text: string;
  value: string;
  type: MessageActionType;
};

type ValidationErrors = {
  audience?: string;
  messageText?: string;
  lastVisitedAfter?: string;
  lastVisitedBefore?: string;
  amount?: string;
  actionTexts?: Record<number, string>;
  actionValues?: Record<number, string>;
  translations?: string;
};

// Telegram: a message text, a caption of a photo or video
const TEXT_LIMIT = 4096;
const CAPTION_LIMIT = 1024;

const USER_SEARCH_DEBOUNCE_MS = 300;

const audienceOptions = [
  { label: 'All users', value: 'all' },
  { label: 'Users by filters', value: 'filters' },
  { label: 'Specific users', value: 'users' },
];

const subscriptionOptions = [
  { label: 'Any', value: 'any' },
  { label: 'Subscribed only', value: 'subscribed' },
  { label: 'Not subscribed', value: 'unsubscribed' },
];

const actionTypeOptions = [
  { label: 'Callback', value: MessageActionType.Callback },
  { label: 'URL', value: MessageActionType.Url },
  { label: 'Open app', value: MessageActionType.App },
];
const VIDEO_UPLOAD_ACCEPT =
  'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v';

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function formatUserName(user: ITgUser) {
  const fullName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
  if (fullName) return fullName;
  const username = user.username?.trim();
  if (username) return `@${username}`;
  return 'Unknown user';
}

function formatUserMeta(user: ITgUser) {
  const username = user.username?.trim();
  if (username) {
    return `@${username} / ${user.id}`;
  }
  return user.id;
}

function parseDateValue(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function parseUserIds(value: string) {
  const ids = value
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(ids));
}

/** Positive integer, or null when empty; undefined when invalid. */
function parseAmount(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1) return undefined;
  return parsed;
}

const numberFormatter = new Intl.NumberFormat('en-US');

function isHttpUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function createEmptyMessageAction(): MessageActionDraft {
  return {
    text: '',
    value: '',
    type: MessageActionType.Callback,
  };
}

export function BroadcastPage() {
  const createMutation = useCreateBroadcast();
  const countMutation = useBroadcastCount();

  const [audienceMode, setAudienceMode] = useState<AudienceMode>('all');
  const [subscriptionFilter, setSubscriptionFilter] =
    useState<SubscriptionFilter>('any');
  const [lastVisitedAfter, setLastVisitedAfter] = useState('');
  const [lastVisitedBefore, setLastVisitedBefore] = useState('');
  const [isRvb, setIsRvb] = useState(false);
  const [amount, setAmount] = useState('');

  const [characterId, setCharacterId] = useState('');
  const [characterLabel, setCharacterLabel] = useState('');
  const [characterSearch, setCharacterSearch] = useState('');
  const [isLastChat, setIsLastChat] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [isUserPickerOpen, setIsUserPickerOpen] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUsersMeta, setSelectedUsersMeta] = useState<
    Record<string, { label: string; meta: string }>
  >({});
  const [bulkUserIds, setBulkUserIds] = useState('');

  const [messageText, setMessageText] = useState('');
  const [imageFile, setImageFile] = useState<IFile | null>(null);
  const [videoFile, setVideoFile] = useState<IFile | null>(null);

  const [messageActions, setMessageActions] = useState<MessageActionDraft[]>(
    [],
  );

  // translations of the English text and button labels, editable
  const translateMutation = useTranslateBroadcast();
  const [translations, setTranslations] = useState<BroadcastI18n | null>(null);
  const [translatedFrom, setTranslatedFrom] = useState<string | null>(null);
  const [failedLanguages, setFailedLanguages] = useState<BroadcastLanguage[]>(
    [],
  );
  const [translationLanguage, setTranslationLanguage] =
    useState<BroadcastLanguage>('ru');

  const [showErrors, setShowErrors] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [allUsersConfirmed, setAllUsersConfirmed] = useState(false);

  const debouncedUserSearch = useDebouncedValue(
    userSearch,
    USER_SEARCH_DEBOUNCE_MS,
  );
  const usersQueryParams = useMemo(
    () => ({
      search: debouncedUserSearch.trim() || undefined,
      order: 'DESC',
      skip: 0,
      take: 20,
    }),
    [debouncedUserSearch],
  );
  const { data: usersData, isLoading: isUsersLoading } = useUsers(
    usersQueryParams,
    audienceMode === 'users',
  );
  const userOptions = useMemo(() => usersData?.data ?? [], [usersData?.data]);

  const debouncedCharacterSearch = useDebouncedValue(
    characterSearch,
    USER_SEARCH_DEBOUNCE_MS,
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
    if (!value) {
      setIsLastChat(false);
      setIsFavorite(false);
    }
  };

  const selectedUserIdSet = useMemo(
    () => new Set(selectedUserIds),
    [selectedUserIds],
  );
  const availableUserOptions = useMemo(
    () => userOptions.filter((user) => !selectedUserIdSet.has(user.id)),
    [userOptions, selectedUserIdSet],
  );

  const parsedBulkUserIds = useMemo(
    () => parseUserIds(bulkUserIds),
    [bulkUserIds],
  );
  const selectedUsers = useMemo(
    () =>
      selectedUserIds.map((id) => ({
        id,
        label: selectedUsersMeta[id]?.label ?? id,
        meta: selectedUsersMeta[id]?.meta ?? 'Manual ID',
      })),
    [selectedUserIds, selectedUsersMeta],
  );

  const handleUserPickerOpenChange = (open: boolean) => {
    setIsUserPickerOpen(open);
    if (!open) {
      setUserSearch('');
    }
  };

  const validationErrors = useMemo<ValidationErrors>(() => {
    const errors: ValidationErrors = {};

    if (!messageText.trim()) {
      errors.messageText = 'Enter message text.';
    }

    if (audienceMode === 'users' && selectedUserIds.length === 0) {
      errors.audience = 'Select at least one user.';
    }

    if (audienceMode === 'filters') {
      const hasSubscriptionFilter = subscriptionFilter !== 'any';
      const hasAfterInput = Boolean(lastVisitedAfter.trim());
      const hasBeforeInput = Boolean(lastVisitedBefore.trim());

      const parsedAfter = parseDateValue(lastVisitedAfter);
      const parsedBefore = parseDateValue(lastVisitedBefore);

      if (hasAfterInput && !parsedAfter) {
        errors.lastVisitedAfter = 'Invalid date and time.';
      }
      if (hasBeforeInput && !parsedBefore) {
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
        !hasSubscriptionFilter &&
        !hasAfterInput &&
        !hasBeforeInput &&
        !characterId
      ) {
        errors.audience = 'Set at least one filter or choose all users.';
      }
    }

    // rvb and amount only apply to "all" and "filters" audiences
    const usesRvbOptions = isX && audienceMode !== 'users';
    if (usesRvbOptions && parseAmount(amount) === undefined) {
      errors.amount = 'Enter a whole number, 1 or more, or leave empty.';
    }

    messageActions.forEach((action, index) => {
      const nextActionText = action.text.trim();
      const nextActionValue = action.value.trim();

      if (!nextActionText) {
        errors.actionTexts = {
          ...errors.actionTexts,
          [index]: 'Enter action text.',
        };
      }
      if (!nextActionValue) {
        errors.actionValues = {
          ...errors.actionValues,
          [index]: 'Enter action value.',
        };
      } else if (
        action.type === MessageActionType.Url &&
        !isHttpUrl(nextActionValue)
      ) {
        errors.actionValues = {
          ...errors.actionValues,
          [index]: 'Enter a valid http/https URL.',
        };
      }
    });

    const limit = imageFile || videoFile ? CAPTION_LIMIT : TEXT_LIMIT;
    if (messageText.trim().length > limit) {
      errors.messageText = `Too long: ${messageText.trim().length}/${limit}.`;
    }

    for (const language of BROADCAST_I18N_LANGUAGES) {
      const translation = translations?.[language];
      if (!translation) continue;
      const name = BROADCAST_LANGUAGE_NAMES[language];

      if (!translation.text.trim()) {
        errors.translations = `${name}: enter the text or remove the language.`;
      } else if (translation.text.trim().length > limit) {
        errors.translations = `${name}: too long, ${translation.text.trim().length}/${limit}.`;
      } else if (
        translation.actions.length !== messageActions.length ||
        translation.actions.some((label) => !label.trim())
      ) {
        errors.translations = `${name}: a label for each button.`;
      }
    }

    return errors;
  }, [
    amount,
    audienceMode,
    characterId,
    imageFile,
    lastVisitedAfter,
    lastVisitedBefore,
    messageActions,
    messageText,
    selectedUserIds.length,
    subscriptionFilter,
    translations,
    videoFile,
  ]);

  const translationSource = JSON.stringify({
    text: messageText.trim(),
    actions: messageActions.map((action) => action.text.trim()),
  });
  const translationsOutdated = Boolean(
    translations && translatedFrom !== translationSource,
  );
  const translatedLanguages = BROADCAST_I18N_LANGUAGES.filter(
    (language) => translations?.[language],
  );
  const activeTranslation = translations?.[translationLanguage] ?? null;
  const textLimit = imageFile || videoFile ? CAPTION_LIMIT : TEXT_LIMIT;

  const handleTranslate = async () => {
    if (!messageText.trim()) {
      setShowErrors(true);
      return;
    }

    try {
      const result = await translateMutation.mutateAsync({
        text: messageText.trim(),
        actions: messageActions.map((action) => action.text.trim()),
      });
      setTranslations(result.translations);
      setFailedLanguages(result.failed);
      setTranslatedFrom(translationSource);
      const first = BROADCAST_I18N_LANGUAGES.find(
        (language) => result.translations[language],
      );
      if (first) setTranslationLanguage(first);
    } catch {
      // Errors are handled in mutation callbacks.
    }
  };

  const updateTranslation = (
    language: BroadcastLanguage,
    change: (translation: { text: string; actions: string[] }) => {
      text: string;
      actions: string[];
    },
  ) => {
    setTranslations((prev) => {
      const current = prev?.[language];
      if (!prev || !current) return prev;
      return { ...prev, [language]: change(current) };
    });
  };

  const removeTranslation = (language: BroadcastLanguage) => {
    if (!translations) return;
    const next = { ...translations };
    delete next[language];
    const rest = BROADCAST_I18N_LANGUAGES.find((lang) => next[lang]);
    setTranslations(rest ? next : null);
    if (rest) setTranslationLanguage(rest);
  };

  const clearTranslations = () => {
    setTranslations(null);
    setTranslatedFrom(null);
    setFailedLanguages([]);
  };

  const errors = showErrors ? validationErrors : {};
  const isValid = Object.keys(validationErrors).length === 0;

  const closeConfirmModal = () => {
    if (createMutation.isPending) return;
    setIsConfirmOpen(false);
  };

  const resetForm = () => {
    setAudienceMode('all');
    setSubscriptionFilter('any');
    setLastVisitedAfter('');
    setLastVisitedBefore('');
    setIsRvb(false);
    setAmount('');
    setUserSearch('');
    setIsUserPickerOpen(false);
    setSelectedUserIds([]);
    setSelectedUsersMeta({});
    setBulkUserIds('');
    setMessageText('');
    setImageFile(null);
    setVideoFile(null);
    setMessageActions([]);
    clearTranslations();
    setShowErrors(false);
    setIsConfirmOpen(false);
    setAllUsersConfirmed(false);
    countMutation.reset();
  };

  const addSelectedUser = (user: ITgUser) => {
    setSelectedUserIds((prev) =>
      prev.includes(user.id) ? prev : [...prev, user.id],
    );
    setSelectedUsersMeta((prev) => ({
      ...prev,
      [user.id]: {
        label: formatUserName(user),
        meta: formatUserMeta(user),
      },
    }));
    setUserSearch('');
    setIsUserPickerOpen(false);
  };

  const addBulkUsers = () => {
    if (parsedBulkUserIds.length === 0) return;
    setSelectedUserIds((prev) =>
      Array.from(new Set([...prev, ...parsedBulkUserIds])),
    );
    setSelectedUsersMeta((prev) => {
      const next = { ...prev };
      for (const userId of parsedBulkUserIds) {
        if (!next[userId]) {
          next[userId] = { label: userId, meta: 'Manual ID' };
        }
      }
      return next;
    });
    setBulkUserIds('');
  };

  const removeSelectedUser = (id: string) => {
    setSelectedUserIds((prev) => prev.filter((userId) => userId !== id));
  };

  const buildRvbOptions = (): BroadcastFilters => {
    if (!isX) return {};
    const options: BroadcastFilters = {};
    if (isRvb) options.rvb = true;
    const parsedAmount = parseAmount(amount);
    if (parsedAmount) options.amount = parsedAmount;
    return options;
  };

  const buildFilters = (): BroadcastFilters => {
    if (audienceMode === 'all') {
      return buildRvbOptions();
    }

    if (audienceMode === 'users') {
      return { userIds: selectedUserIds };
    }

    const filters: BroadcastFilters = buildRvbOptions();
    if (subscriptionFilter === 'subscribed') {
      filters.subscribed = true;
    } else if (subscriptionFilter === 'unsubscribed') {
      filters.subscribed = false;
    }

    const parsedAfter = parseDateValue(lastVisitedAfter);
    if (parsedAfter) {
      filters.lastVisitedAfter = parsedAfter;
    }

    const parsedBefore = parseDateValue(lastVisitedBefore);
    if (parsedBefore) {
      filters.lastVisitedBefore = parsedBefore;
    }

    if (characterId) {
      filters.characterId = characterId;
      if (isLastChat) filters.isLast = true;
      if (isFavorite) filters.isFavorite = true;
    }

    return filters;
  };

  const buildPayload = (): BroadcastDto => ({
    message: {
      text: messageText.trim(),
      imgId: imageFile?.id || undefined,
      videoId: videoFile?.id || undefined,
      actions: messageActions.length
        ? messageActions.map((item) => ({
            text: item.text.trim(),
            value: item.value.trim(),
            type: item.type,
          }))
        : undefined,
      i18n:
        translations && Object.keys(translations).length
          ? Object.fromEntries(
              Object.entries(translations).map(([language, translation]) => [
                language,
                {
                  text: translation.text.trim(),
                  actions: translation.actions.map((label) => label.trim()),
                },
              ]),
            )
          : undefined,
    },
    filters: buildFilters(),
  });

  const openConfirmModal = () => {
    setShowErrors(true);
    if (!isValid) return;

    setAllUsersConfirmed(false);
    countMutation.reset();
    setIsConfirmOpen(true);
    void countMutation.mutateAsync(buildPayload()).catch(() => {
      // Errors are surfaced by the mutation toast and modal alert.
    });
  };

  const amountLimit =
    isX && audienceMode !== 'users' ? (parseAmount(amount) ?? null) : null;
  // a capped broadcast never reaches all users
  const requiresAllUsersConfirm = audienceMode === 'all' && !amountLimit;
  const matchedCount = countMutation.data?.count ?? null;
  // /broadcast/count ignores `amount`; the backend caps the send by it
  const recipientCount =
    matchedCount === null
      ? null
      : amountLimit
        ? Math.min(matchedCount, amountLimit)
        : matchedCount;

  const sendBroadcast = async () => {
    if (requiresAllUsersConfirm && !allUsersConfirmed) return;
    if (
      countMutation.isPending ||
      countMutation.isError ||
      !countMutation.data
    ) {
      return;
    }

    try {
      await createMutation.mutateAsync(buildPayload());
      resetForm();
    } catch {
      // Errors are handled in mutation callbacks.
    }
  };

  const countErrorMessage =
    countMutation.error instanceof Error
      ? countMutation.error.message
      : 'Unable to count broadcast users.';
  const isSendDisabled =
    createMutation.isPending ||
    countMutation.isPending ||
    countMutation.isError ||
    !countMutation.data ||
    (requiresAllUsersConfirm && !allUsersConfirmed);

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <Typography variant="h2">Broadcast</Typography>
            <Typography variant="meta" tone="muted">
              Send one message to a specific audience segment.
            </Typography>
          </div>

          <div className={s.headerActions}>
            <Button
              iconLeft={<SendIcon />}
              onClick={openConfirmModal}
              loading={createMutation.isPending}
              disabled={createMutation.isPending}
            >
              Review and send
            </Button>
            <Button
              variant="secondary"
              onClick={resetForm}
              disabled={createMutation.isPending}
            >
              Reset
            </Button>
          </div>
        </div>

        <Stack gap="16px" className={s.form}>
          <div className={s.panel}>
            <div className={s.panelHeader}>
              <Typography variant="h3">Audience</Typography>
              <Typography variant="caption" tone="muted">
                Choose who should receive this broadcast.
              </Typography>
            </div>

            <Stack gap="12px">
              <Field label="Send to" error={errors.audience}>
                <Select
                  size="sm"
                  value={audienceMode}
                  options={audienceOptions}
                  onChange={(value) => setAudienceMode(value as AudienceMode)}
                  disabled={createMutation.isPending}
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
                      disabled={createMutation.isPending}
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
                      disabled={createMutation.isPending}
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
                      disabled={createMutation.isPending}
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
                    labelFor="broadcast-character"
                    hint="Optional. Only users who had a chat with this character, in any of its scenarios."
                  >
                    <SearchSelect
                      id="broadcast-character"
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
                      disabled={createMutation.isPending}
                    />
                  </Field>
                  <Stack gap="8px">
                    <Field
                      label="Last chat"
                      hint="Only users whose open chat (the last one) is with this character."
                    >
                      <Checkbox
                        checked={isLastChat}
                        onChange={(event) => setIsLastChat(event.target.checked)}
                        label="Their last chat is with this character"
                        disabled={!characterId || createMutation.isPending}
                      />
                    </Field>
                    <Field
                      label="Favorite"
                      hint="Only users who wrote to this character the most (all its scenarios). Updated every 15 minutes."
                    >
                      <Checkbox
                        checked={isFavorite}
                        onChange={(event) => setIsFavorite(event.target.checked)}
                        label="It is their favorite character"
                        disabled={!characterId || createMutation.isPending}
                      />
                    </Field>
                  </Stack>
                </FormRow>
              ) : null}

              {isX && audienceMode !== 'users' ? (
                <FormRow columns={2}>
                  <Field
                    label="RVB bot promo"
                    labelFor="broadcast-rvb"
                    hint="Only users not reached by earlier RVB broadcasts, in random order."
                  >
                    <Switch
                      id="broadcast-rvb"
                      checked={isRvb}
                      onChange={(event) => setIsRvb(event.target.checked)}
                      label={isRvb ? 'Enabled' : 'Disabled'}
                      disabled={createMutation.isPending}
                    />
                  </Field>
                  <Field
                    label="Max recipients"
                    labelFor="broadcast-amount"
                    hint="Optional. Leave empty to send to everyone matched."
                    error={errors.amount}
                  >
                    <Input
                      id="broadcast-amount"
                      type="number"
                      size="sm"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="No limit"
                      disabled={createMutation.isPending}
                      invalid={Boolean(errors.amount)}
                      fullWidth
                    />
                  </Field>
                </FormRow>
              ) : null}

              {audienceMode === 'users' ? (
                <Stack gap="12px">
                  <Field
                    label="Find users"
                    hint="Search by name, username, or ID."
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
                            placeholder="Start typing a user..."
                            disabled={createMutation.isPending}
                            fullWidth
                          />
                        </div>
                      }
                      content={
                        <div className={s.userPickerMenu}>
                          {isUsersLoading ? (
                            <Typography variant="caption" tone="muted">
                              Loading users...
                            </Typography>
                          ) : availableUserOptions.length === 0 ? (
                            <Typography variant="caption" tone="muted">
                              No users found.
                            </Typography>
                          ) : (
                            <div className={s.userPickerList}>
                              {availableUserOptions.map((user) => {
                                const userName = formatUserName(user);
                                const userMeta = formatUserMeta(user);
                                return (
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
                                        {userName}
                                      </Typography>
                                      <Typography
                                        as="span"
                                        variant="caption"
                                        tone="muted"
                                      >
                                        {userMeta}
                                      </Typography>
                                    </span>
                                  </Button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      }
                    />
                  </Field>

                  <Field
                    label="Paste user IDs"
                    hint="Use spaces, commas, or new lines as separators."
                  >
                    <Stack gap="8px">
                      <Textarea
                        size="sm"
                        rows={2}
                        value={bulkUserIds}
                        onChange={(event) => setBulkUserIds(event.target.value)}
                        placeholder="123456789&#10;987654321"
                        disabled={createMutation.isPending}
                        fullWidth
                      />
                      <div className={s.inlineActions}>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={addBulkUsers}
                          disabled={
                            createMutation.isPending ||
                            parsedBulkUserIds.length === 0
                          }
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

                  {selectedUsers.length > 0 ? (
                    <div className={s.selectedUsers}>
                      {selectedUsers.map((user) => (
                        <Tag
                          key={user.id}
                          onRemove={() => removeSelectedUser(user.id)}
                        >
                          {`${user.label} (${user.id})`}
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
              <Typography variant="h3">Message</Typography>
              <Typography variant="caption" tone="muted">
                Compose the broadcast message payload.
              </Typography>
            </div>

            <Stack gap="12px">
              <Field
                label="Text"
                error={errors.messageText}
                labelFor="broadcast-message-text"
              >
                <Textarea
                  id="broadcast-message-text"
                  size="sm"
                  rows={3}
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  invalid={Boolean(errors.messageText)}
                  disabled={createMutation.isPending}
                  fullWidth
                />
              </Field>

              <FileUpload
                label="Image file (optional)"
                folder={FileDir.Public}
                value={imageFile}
                disabled={createMutation.isPending}
                onChange={(file) => setImageFile(file)}
                onError={(message) =>
                  notifyError(new Error(message), 'Unable to upload image.')
                }
              />

              <FileUpload
                label="Video file (optional)"
                folder={FileDir.Public}
                accept={VIDEO_UPLOAD_ACCEPT}
                value={videoFile}
                disabled={createMutation.isPending}
                onChange={(file) => setVideoFile(file)}
                onError={(message) =>
                  notifyError(new Error(message), 'Unable to upload video.')
                }
              />

              <Field
                label="Actions"
                hint="Optional message buttons. Leave empty to send without actions."
              >
                <Stack gap="12px">
                  {messageActions.length ? (
                    messageActions.map((action, index) => (
                      <div
                        key={`broadcast-action-${index}`}
                        className={s.actionEditorItem}
                      >
                        <FormRow columns={3}>
                          <Field
                            label={`Text ${index + 1}`}
                            error={errors.actionTexts?.[index]}
                            labelFor={`broadcast-action-text-${index}`}
                          >
                            <Input
                              id={`broadcast-action-text-${index}`}
                              size="sm"
                              value={action.text}
                              onChange={(event) =>
                                setMessageActions((prev) =>
                                  prev.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, text: event.target.value }
                                      : item,
                                  ),
                                )
                              }
                              invalid={Boolean(errors.actionTexts?.[index])}
                              disabled={createMutation.isPending}
                              fullWidth
                            />
                          </Field>
                          <Field
                            label={`Type ${index + 1}`}
                            labelFor={`broadcast-action-type-${index}`}
                          >
                            <Select
                              id={`broadcast-action-type-${index}`}
                              value={action.type}
                              options={actionTypeOptions}
                              onChange={(value) =>
                                setMessageActions((prev) =>
                                  prev.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? {
                                          ...item,
                                          type: value as MessageActionType,
                                        }
                                      : item,
                                  ),
                                )
                              }
                              disabled={createMutation.isPending}
                              fullWidth
                            />
                          </Field>
                          <Field
                            label={`Value ${index + 1}`}
                            error={errors.actionValues?.[index]}
                            labelFor={`broadcast-action-value-${index}`}
                          >
                            <Input
                              id={`broadcast-action-value-${index}`}
                              size="sm"
                              value={action.value}
                              onChange={(event) =>
                                setMessageActions((prev) =>
                                  prev.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, value: event.target.value }
                                      : item,
                                  ),
                                )
                              }
                              invalid={Boolean(errors.actionValues?.[index])}
                              disabled={createMutation.isPending}
                              fullWidth
                            />
                          </Field>
                        </FormRow>
                        <div className={s.actionEditorActions}>
                          <Button
                            variant="ghost"
                            size="sm"
                            tone="danger"
                            onClick={() =>
                              setMessageActions((prev) =>
                                prev.filter(
                                  (_, itemIndex) => itemIndex !== index,
                                ),
                              )
                            }
                            disabled={createMutation.isPending}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <Typography variant="caption" tone="muted">
                      No actions added.
                    </Typography>
                  )}

                  <ButtonGroup>
                    <Button
                      variant="ghost"
                      size="sm"
                      iconLeft={<PlusIcon />}
                      onClick={() =>
                        setMessageActions((prev) => [
                          ...prev,
                          createEmptyMessageAction(),
                        ])
                      }
                      disabled={createMutation.isPending}
                    >
                      Add action
                    </Button>
                  </ButtonGroup>
                </Stack>
              </Field>

              <Field
                label="Translations"
                hint="The text above is English. Users of the other bot languages get its translation; check and edit before sending."
                error={errors.translations}
              >
                <Stack gap="12px">
                  <ButtonGroup>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleTranslate}
                      loading={translateMutation.isPending}
                      disabled={
                        createMutation.isPending ||
                        translateMutation.isPending ||
                        !messageText.trim()
                      }
                    >
                      {translations ? 'Translate again' : 'Add i18n'}
                    </Button>
                    {translations ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        tone="danger"
                        onClick={clearTranslations}
                        disabled={createMutation.isPending}
                      >
                        Remove translations
                      </Button>
                    ) : null}
                  </ButtonGroup>

                  {translateMutation.isPending ? (
                    <Typography variant="caption" tone="muted">
                      Translating into {BROADCAST_I18N_LANGUAGES.length}{' '}
                      languages, about half a minute...
                    </Typography>
                  ) : null}

                  {translationsOutdated ? (
                    <Alert
                      tone="warning"
                      title="Translations are outdated"
                      description="The English text or buttons changed after the translation. Translate again or edit them."
                    />
                  ) : null}

                  {failedLanguages.length ? (
                    <Alert
                      tone="warning"
                      title="Not translated"
                      description={`${failedLanguages
                        .map((language) => BROADCAST_LANGUAGE_NAMES[language])
                        .join(', ')}: these users get English. Translate again to retry.`}
                    />
                  ) : null}

                  {activeTranslation ? (
                    <Stack gap="12px">
                      <Tabs
                        items={translatedLanguages.map((language) => ({
                          value: language,
                          label: BROADCAST_LANGUAGE_NAMES[language],
                        }))}
                        value={translationLanguage}
                        onChange={(value) =>
                          setTranslationLanguage(value as BroadcastLanguage)
                        }
                      />
                      <Field
                        label={`Text (${BROADCAST_LANGUAGE_NAMES[translationLanguage]})`}
                        hint={`${activeTranslation.text.trim().length}/${textLimit}`}
                        labelFor="broadcast-translation-text"
                      >
                        <Textarea
                          id="broadcast-translation-text"
                          size="sm"
                          rows={4}
                          value={activeTranslation.text}
                          onChange={(event) =>
                            updateTranslation(translationLanguage, (prev) => ({
                              ...prev,
                              text: event.target.value,
                            }))
                          }
                          disabled={createMutation.isPending}
                          fullWidth
                        />
                      </Field>
                      {messageActions.map((action, index) => (
                        <Field
                          key={`broadcast-translation-action-${index}`}
                          label={`Button ${index + 1}: ${action.text || '—'}`}
                          labelFor={`broadcast-translation-action-${index}`}
                        >
                          <Input
                            id={`broadcast-translation-action-${index}`}
                            size="sm"
                            value={activeTranslation.actions[index] ?? ''}
                            onChange={(event) =>
                              updateTranslation(translationLanguage, (prev) => {
                                const actions = messageActions.map(
                                  (_, i) => prev.actions[i] ?? '',
                                );
                                actions[index] = event.target.value;
                                return { ...prev, actions };
                              })
                            }
                            disabled={createMutation.isPending}
                            fullWidth
                          />
                        </Field>
                      ))}
                      <div className={s.inlineActions}>
                        <Button
                          variant="ghost"
                          size="sm"
                          tone="danger"
                          onClick={() => removeTranslation(translationLanguage)}
                          disabled={createMutation.isPending}
                        >
                          Remove {BROADCAST_LANGUAGE_NAMES[translationLanguage]}
                        </Button>
                        <Typography variant="caption" tone="muted">
                          Its users get English then.
                        </Typography>
                      </div>
                    </Stack>
                  ) : null}
                </Stack>
              </Field>
            </Stack>
          </div>
        </Stack>
      </Container>

      <Modal
        open={isConfirmOpen}
        title="Confirm broadcast"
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
              Send broadcast
            </Button>
          </div>
        }
      >
        <Stack gap="12px">
          <Typography variant="body">
            This action sends the broadcast immediately and cannot be undone.
          </Typography>
          {countMutation.isPending ? (
            <Typography variant="body" tone="muted">
              Counting users...
            </Typography>
          ) : null}
          {recipientCount !== null && matchedCount !== null ? (
            <Typography variant="body">
              Will be sent to {numberFormatter.format(recipientCount)} users
              {recipientCount < matchedCount
                ? ` (limit; ${numberFormatter.format(matchedCount)} match)`
                : ''}
            </Typography>
          ) : null}
          {audienceMode === 'filters' && characterId ? (
            <Typography variant="body" tone="muted">
              Only users who had a chat with {characterLabel || 'this character'}
              {isLastChat ? ', and it is their last chat' : ''}
              {isFavorite ? ', and it is their favorite character' : ''}.
            </Typography>
          ) : null}
          {countMutation.data?.byLanguage ? (
            <Typography variant="body" tone="muted">
              By language:{' '}
              {Object.entries(countMutation.data.byLanguage)
                .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
                .map(([language, n]) => {
                  const english =
                    language !== 'en' &&
                    !translations?.[language as BroadcastLanguage];
                  return `${language} ${numberFormatter.format(n ?? 0)}${english ? ' (English)' : ''}`;
                })
                .join(' · ')}
            </Typography>
          ) : null}
          {isX && isRvb && audienceMode !== 'users' ? (
            <Typography variant="body" tone="muted">
              RVB bot promo: random users not reached by earlier RVB broadcasts.
              Recipients are marked and skipped next time.
            </Typography>
          ) : null}
          {countMutation.isError ? (
            <Alert
              tone="danger"
              title="Unable to count broadcast users."
              description={countErrorMessage}
            />
          ) : null}
          {requiresAllUsersConfirm ? (
            <Checkbox
              checked={allUsersConfirmed}
              onChange={(event) => setAllUsersConfirmed(event.target.checked)}
              label="I understand this message will be sent to all users."
              disabled={createMutation.isPending}
            />
          ) : null}
        </Stack>
      </Modal>
    </AppShell>
  );
}
