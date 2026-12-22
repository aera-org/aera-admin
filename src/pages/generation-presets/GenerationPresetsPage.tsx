import { MagnifyingGlassIcon } from '@radix-ui/react-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import {
  OUTFIT_EXAMPLE_POSES,
  type OutfitExamplePose,
  useGenerateOutfitExample,
  useGenerateSceneExample,
  useGenerationPresets,
} from '@/app/generation-presets';
import { PlusIcon } from '@/assets/icons';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Field,
  Input,
  Pagination,
  Select,
  Skeleton,
  Stack,
  Typography,
} from '@/atoms';
import type { IGenerationPreset } from '@/common/types';
import { AppShell } from '@/components/templates';

import { GenerateMissingExamplesModal } from './GenerateMissingExamplesModal';
import {
  type GenerationPresetConfig,
  getTypeOptions,
} from './generationPresetConfig';
import { GenerationPresetDetailsDrawer } from './GenerationPresetDetailsDrawer';
import s from './GenerationPresetsPage.module.scss';

type StatusFilter = '' | 'active' | 'inactive';
type ContentFilter = '' | 'sfw' | 'nsfw';

type QueryUpdate = {
  search?: string;
  type?: string;
  status?: string;
  content?: string;
  /** '' closes the drawer */
  presetId?: string;
  page?: number;
  pageSize?: number;
};

const PAGE_SIZE_OPTIONS = [20, 40, 50, 100];
const DEFAULT_PAGE_SIZE = 40;
const SEARCH_DEBOUNCE_MS = 400;

const STATUS_OPTIONS = [
  { label: 'Any status', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

const CONTENT_OPTIONS = [
  { label: 'Any content', value: '' },
  { label: 'SFW', value: 'sfw' },
  { label: 'NSFW', value: 'nsfw' },
];

const GENERATE_EXAMPLE_HINT =
  'Generates a 3:4 image from the "Scene Example" prompt and sets it as the example.';

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
});

function useDebouncedValue<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function formatDate(value: string | null | undefined) {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';
  return dateFormatter.format(parsed);
}

function parsePositiveNumber(value: string | null, fallback: number) {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
}

function parsePageSize(value: string | null) {
  const parsed = parsePositiveNumber(value, DEFAULT_PAGE_SIZE);
  return PAGE_SIZE_OPTIONS.includes(parsed) ? parsed : DEFAULT_PAGE_SIZE;
}

function resolveStatusFilter(value: string | null): StatusFilter {
  return value === 'active' || value === 'inactive' ? value : '';
}

function resolveContentFilter(value: string | null): ContentFilter {
  return value === 'sfw' || value === 'nsfw' ? value : '';
}

function PresetFlags({ item }: { item: IGenerationPreset }) {
  return (
    <div className={s.flags}>
      {!item.isActive ? <Badge tone="warning">Inactive</Badge> : null}
      {item.isTop ? <Badge tone="accent">Top</Badge> : null}
      {item.nsfw ? <Badge tone="danger">NSFW</Badge> : null}
      {/* hidden on the web without an example */}
      {!item.example ? <Badge tone="warning">No example</Badge> : null}
    </div>
  );
}

type GenerationPresetsPageProps = {
  config: GenerationPresetConfig;
};

export function GenerationPresetsPage({ config }: GenerationPresetsPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSearch = searchParams.get('search') ?? '';
  const rawType = searchParams.get('type');
  const rawStatus = searchParams.get('status');
  const rawContent = searchParams.get('content');
  const rawPage = searchParams.get('page');
  const rawPageSize = searchParams.get('pageSize');
  // the preset open in the drawer
  const presetId = searchParams.get('presetId') || null;

  const [searchInput, setSearchInput] = useState(rawSearch);
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);
  const normalizedSearch = debouncedSearch.trim();

  const page = parsePositiveNumber(rawPage, 1);
  const pageSize = parsePageSize(rawPageSize);
  const typeFilter = rawType && rawType in config.typeLabels ? rawType : '';
  const statusFilter = resolveStatusFilter(rawStatus);
  const contentFilter = resolveContentFilter(rawContent);

  const typeOptions = useMemo(() => getTypeOptions(config), [config]);

  const updateSearchParams = useCallback(
    (update: QueryUpdate, replace = false) => {
      const next = new URLSearchParams(searchParams);

      const setOrDelete = (key: string, value: string | undefined) => {
        if (value === undefined) return;
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
      };

      setOrDelete('search', update.search?.trim());
      setOrDelete('type', update.type);
      setOrDelete('status', update.status);
      setOrDelete('content', update.content);
      setOrDelete('presetId', update.presetId);

      if (update.page !== undefined) {
        setOrDelete('page', update.page > 1 ? String(update.page) : '');
      }
      if (update.pageSize !== undefined) {
        setOrDelete(
          'pageSize',
          update.pageSize !== DEFAULT_PAGE_SIZE ? String(update.pageSize) : '',
        );
      }

      setSearchParams(next, { replace });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    setSearchInput(rawSearch);
  }, [rawSearch]);

  useEffect(() => {
    if (normalizedSearch === rawSearch) return;
    updateSearchParams({ search: normalizedSearch, page: 1 }, true);
  }, [normalizedSearch, rawSearch, updateSearchParams]);

  useEffect(() => {
    const invalidType = rawType && !typeFilter;
    const invalidStatus = rawStatus && !statusFilter;
    const invalidContent = rawContent && !contentFilter;
    if (!invalidType && !invalidStatus && !invalidContent) return;
    updateSearchParams(
      {
        type: invalidType ? '' : undefined,
        status: invalidStatus ? '' : undefined,
        content: invalidContent ? '' : undefined,
      },
      true,
    );
  }, [
    contentFilter,
    rawContent,
    rawStatus,
    rawType,
    statusFilter,
    typeFilter,
    updateSearchParams,
  ]);

  const queryParams = useMemo(
    () => ({
      search: normalizedSearch || undefined,
      types: typeFilter ? [typeFilter] : undefined,
      isActive: statusFilter ? statusFilter === 'active' : undefined,
      nsfw: contentFilter ? contentFilter === 'nsfw' : undefined,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    [contentFilter, normalizedSearch, page, pageSize, statusFilter, typeFilter],
  );

  const { data, error, isLoading, refetch } = useGenerationPresets(
    config.kind,
    queryParams,
  );

  const items = useMemo<IGenerationPreset[]>(() => data?.data ?? [], [data]);
  const total = data?.total ?? 0;
  const effectiveTake = data?.take ?? pageSize;
  const effectiveSkip = data?.skip ?? (page - 1) * pageSize;
  const totalPages = total > 0 ? Math.ceil(total / effectiveTake) : 1;

  useEffect(() => {
    if (!data || total === 0) return;
    if (page > totalPages) {
      updateSearchParams({ page: totalPages }, true);
    }
  }, [data, page, total, totalPages, updateSearchParams]);

  const generateMutation = useGenerateSceneExample();
  const [isGenerateMissingOpen, setIsGenerateMissingOpen] = useState(false);
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(
    () => new Set(),
  );

  const generateOutfitMutation = useGenerateOutfitExample();
  // outfit id -> the pose being generated for it
  const [generatingPoses, setGeneratingPoses] = useState<
    Record<string, OutfitExamplePose>
  >({});

  const handleGenerateOutfit = async (id: string, pose: OutfitExamplePose) => {
    setGeneratingPoses((prev) => ({ ...prev, [id]: pose }));
    try {
      await generateOutfitMutation.mutateAsync({ id, pose });
    } catch {
      // useGenerateOutfitExample handles error notification.
    } finally {
      setGeneratingPoses((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  // takes a while; several cards can be in progress at once
  const handleGenerate = async (id: string) => {
    setGeneratingIds((prev) => new Set(prev).add(id));
    try {
      await generateMutation.mutateAsync(id);
    } catch {
      // useGenerateSceneExample handles error notification.
    } finally {
      setGeneratingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const skeletonCards = useMemo(
    () =>
      Array.from({ length: 8 }, (_, index) => (
        <Card key={`preset-skel-${index}`} padding="md" className={s.card}>
          <div className={s.cardTitleBlock}>
            <Skeleton width={140} height={12} />
            <Skeleton width={180} height={10} />
          </div>
          <div className={s.previewFrame}>
            <Skeleton width="100%" height="100%" />
          </div>
          <div className={s.cardMeta}>
            <Skeleton width={96} height={20} />
            <Skeleton width={120} height={10} />
          </div>
        </Card>
      )),
    [],
  );

  const showSkeleton = isLoading && !data;
  const showEmpty = !showSkeleton && !error && items.length === 0;
  const showGallery = !showEmpty && !error;
  const showFooter = showGallery && !showSkeleton;

  const rangeStart = total === 0 ? 0 : effectiveSkip + 1;
  const rangeEnd =
    total === 0 ? 0 : Math.min(effectiveSkip + effectiveTake, total);

  const openEditPage = (item: IGenerationPreset) => {
    updateSearchParams({ presetId: item.id });
  };

  const createLabel = `Create ${config.name}`;

  return (
    <AppShell>
      <Container size="wide" className={s.page}>
        <div className={s.header}>
          <div className={s.titleBlock}>
            <Typography variant="h2">{config.title}</Typography>
          </div>
          <div className={s.headerActions}>
            {config.canGenerateMissing ? (
              <Button
                variant="secondary"
                onClick={() => setIsGenerateMissingOpen(true)}
              >
                Generate missing
              </Button>
            ) : null}
            <Button
              iconLeft={<PlusIcon />}
              onClick={() => navigate(`${config.path}/new`)}
            >
              {createLabel}
            </Button>
          </div>
        </div>

        <div className={s.filterRow}>
          <Field
            className={s.filterField}
            label="Search"
            labelFor={`${config.kind}-search`}
          >
            <Input
              id={`${config.kind}-search`}
              placeholder="Search by name"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              iconLeft={<MagnifyingGlassIcon />}
              fullWidth
            />
          </Field>
          <Field label="Type" labelFor={`${config.kind}-type`}>
            <Select
              id={`${config.kind}-type`}
              options={[{ label: 'Any type', value: '' }, ...typeOptions]}
              value={typeFilter}
              size="sm"
              variant="ghost"
              onChange={(value) => updateSearchParams({ type: value, page: 1 })}
            />
          </Field>
          <Field label="Content" labelFor={`${config.kind}-content`}>
            <Select
              id={`${config.kind}-content`}
              options={CONTENT_OPTIONS}
              value={contentFilter}
              size="sm"
              variant="ghost"
              onChange={(value) =>
                updateSearchParams({ content: value, page: 1 })
              }
            />
          </Field>
          <Field label="Status" labelFor={`${config.kind}-status`}>
            <Select
              id={`${config.kind}-status`}
              options={STATUS_OPTIONS}
              value={statusFilter}
              size="sm"
              variant="ghost"
              onChange={(value) =>
                updateSearchParams({ status: value, page: 1 })
              }
            />
          </Field>
        </div>

        {error ? (
          <Stack className={s.state} gap="12px">
            <Alert
              title={`Unable to load ${config.kind}`}
              description={
                error instanceof Error ? error.message : 'Please try again.'
              }
              tone="warning"
            />
            <Button variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          </Stack>
        ) : null}

        {showEmpty ? (
          <EmptyState
            title={`No ${config.kind} found`}
            description={`Create a ${config.name} to get started.`}
            action={
              <Button onClick={() => navigate(`${config.path}/new`)}>
                {createLabel}
              </Button>
            }
          />
        ) : null}

        {showGallery ? (
          <div className={s.galleryWrap}>
            <div className={s.galleryGrid}>
              {showSkeleton
                ? skeletonCards
                : items.map((item) => {
                    const isGenerating = generatingIds.has(item.id);
                    const generatingPose = generatingPoses[item.id];

                    return (
                      <Card
                        key={item.id}
                        padding="md"
                        className={s.card}
                        role="link"
                        tabIndex={0}
                        onClick={() => openEditPage(item)}
                        onKeyDown={(event) => {
                          // not from the buttons inside
                          if (event.target !== event.currentTarget) return;
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openEditPage(item);
                          }
                        }}
                      >
                        <div className={s.cardTitleBlock}>
                          <Typography variant="body" truncate>
                            {item.name}
                          </Typography>
                          <Typography variant="caption" tone="muted" truncate>
                            {item.types.length
                              ? item.types
                                  .map((type) => config.typeLabels[type] ?? type)
                                  .join(' · ')
                              : '-'}
                          </Typography>
                        </div>

                        <div className={s.previewFrame}>
                          {item.example?.url ? (
                            <img
                              key={item.example.id}
                              className={s.previewImage}
                              src={item.example.url}
                              alt={item.name}
                              loading="lazy"
                            />
                          ) : (
                            <Typography variant="caption" tone="muted">
                              No example
                            </Typography>
                          )}
                        </div>

                        <div className={s.cardMeta}>
                          <PresetFlags item={item} />
                          <div className={s.cardFooter}>
                            <Typography variant="caption" tone="muted">
                              {formatDate(item.updatedAt)}
                            </Typography>
                            {config.canGenerateExample ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                loading={isGenerating}
                                title={GENERATE_EXAMPLE_HINT}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleGenerate(item.id);
                                }}
                              >
                                {item.example ? 'Regenerate' : 'Generate'}
                              </Button>
                            ) : null}
                            {config.kind === 'outfits' ? (
                              <div className={s.poseButtons}>
                                {OUTFIT_EXAMPLE_POSES.map((pose) => (
                                  <Button
                                    key={pose.value}
                                    variant="secondary"
                                    size="sm"
                                    loading={generatingPose === pose.value}
                                    disabled={Boolean(generatingPose)}
                                    title={`Generates a 3:4 image of the outfit in the "${pose.label}" pose and sets it as the example.`}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      void handleGenerateOutfit(
                                        item.id,
                                        pose.value,
                                      );
                                    }}
                                  >
                                    {pose.label}
                                  </Button>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
            </div>

            {showFooter ? (
              <div className={s.footer}>
                <Typography variant="meta" tone="muted">
                  {total === 0
                    ? 'No results'
                    : `Showing ${rangeStart}-${rangeEnd} of ${total.toLocaleString()}`}
                </Typography>
                <div className={s.paginationRow}>
                  <Select
                    options={PAGE_SIZE_OPTIONS.map((size) => ({
                      label: `${size} / page`,
                      value: String(size),
                    }))}
                    size="sm"
                    variant="ghost"
                    value={String(pageSize)}
                    onChange={(value) =>
                      updateSearchParams({
                        pageSize: Number(value),
                        page: 1,
                      })
                    }
                    fitContent
                  />
                  {totalPages > 1 ? (
                    <Pagination
                      page={page}
                      totalPages={totalPages}
                      onChange={(nextPage) =>
                        updateSearchParams({ page: nextPage })
                      }
                    />
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Container>

      <GenerationPresetDetailsDrawer
        config={config}
        presetId={presetId}
        onClose={() => updateSearchParams({ presetId: '' })}
      />

      {config.canGenerateMissing ? (
        <GenerateMissingExamplesModal
          kind={config.kind}
          open={isGenerateMissingOpen}
          onClose={() => setIsGenerateMissingOpen(false)}
        />
      ) : null}
    </AppShell>
  );
}
