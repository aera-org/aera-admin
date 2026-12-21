import {
  type GenerationPresetKind,
  useGenerateMissingExamples,
} from '@/app/generation-presets';
import { Alert, Button, Modal, Progress, Typography } from '@/atoms';

import s from './GenerateMissingExamplesModal.module.scss';

type GenerateMissingExamplesModalProps = {
  /** "scenes" or "outfits": also the word in the texts */
  kind: GenerationPresetKind;
  open: boolean;
  onClose: () => void;
};

/** An outfit gets a random pose: front, back or kneel. */
export function GenerateMissingExamplesModal({
  kind,
  open,
  onClose,
}: GenerateMissingExamplesModalProps) {
  const { run, isStopping, stop, restart } = useGenerateMissingExamples(
    kind,
    open,
  );
  const { phase, total, processed, failed, current, lastError } = run;

  const generated = processed - failed;
  const isFinished = phase === 'done' || phase === 'stopped';
  const hasProgress = total > 0 && phase !== 'searching' && phase !== 'error';
  // something is still without an example
  const canRestart =
    phase === 'error' || (isFinished && (processed < total || failed > 0));

  const status =
    phase === 'searching'
      ? `Looking for ${kind} without an example...`
      : phase === 'running'
        ? isStopping
          ? `Stopping after "${current}"...`
          : `Generating "${current}"...`
        : phase === 'stopped'
          ? `Stopped. ${generated} generated.`
          : phase === 'done'
            ? total === 0
              ? `All ${kind} have an example.`
              : `Done. ${generated} generated.`
            : null;

  return (
    <Modal
      open={open}
      title="Generate missing examples"
      onClose={onClose}
      actions={
        <div className={s.actions}>
          {phase === 'running' ? (
            <Button
              variant="secondary"
              onClick={stop}
              loading={isStopping}
              disabled={isStopping}
            >
              Stop
            </Button>
          ) : (
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          )}
          {canRestart ? <Button onClick={restart}>Start again</Button> : null}
        </div>
      }
    >
      <div className={s.body}>
        {phase === 'error' ? (
          <Alert
            title={`Unable to load ${kind}`}
            description={lastError ?? 'Please try again.'}
            tone="warning"
          />
        ) : null}

        {hasProgress ? (
          <div className={s.progressRow}>
            <Progress value={(processed / total) * 100} />
            <Typography variant="meta" className={s.counter}>
              {processed}/{total}
            </Typography>
          </div>
        ) : null}

        {status ? (
          <Typography variant="body" truncate>
            {status}
          </Typography>
        ) : null}

        {failed > 0 ? (
          <Typography variant="caption" tone="danger">
            {failed} failed{lastError ? `. Last error: ${lastError}` : '.'}
          </Typography>
        ) : null}

        {phase !== 'done' ? (
          <Typography variant="caption" tone="muted">
            One at a time. Closing this window or reloading the page stops the
            run; generated examples are kept, and a new run picks up the rest.
          </Typography>
        ) : null}
      </div>
    </Modal>
  );
}
