import type { Stage } from './program';

/** Resolved, display-ready slide content for the coach panel. */
export type SlideContent = {
  title: string;
  instruction: string;
};

/**
 * Slide templates: the same few templates are reused for every ayah/range/
 * segment — labels and rep counts are the variables.
 */
export function slideContent(stage: Stage, ayahLabel: string): SlideContent {
  const times = `${stage.reps ?? 5} times`;

  // Within-ayah segment stages ("parts" of one long ayah).
  if (stage.segment) {
    const { from, to, count } = stage.segment;
    if (from === to) {
      return stage.kind === 'listen'
        ? {
            title: 'Listen closely',
            instruction: `Hear part ${from} of ${count} with full focus — ${times}.`,
          }
        : {
            title: 'Your turn',
            instruction: `Recite part ${from} on your own until it is memorized. When you are done, tap next.`,
          };
    }
    return stage.kind === 'listen'
      ? {
          title: 'Join the parts',
          instruction: `Hear parts ${from}–${to} together with full focus — ${times}.`,
        }
      : {
          title: 'Connect the parts',
          instruction: `Recite parts ${from}–${to} together from memory. When you are done, tap next.`,
        };
  }

  const single = stage.from === stage.to;

  if (stage.kind === 'listen') {
    return single
      ? {
          title: 'Listen closely',
          instruction: `Hear the ayah with full focus — ${times}.`,
        }
      : {
          title: 'Join them together',
          instruction: `Hear ayahs ${ayahLabel} together with full focus — ${times}.`,
        };
  }

  return single
    ? {
        title: 'Your turn',
        instruction:
          'Recite the ayah on your own until it is memorized. When you are done, tap next.',
      }
    : {
        title: 'Connect them',
        instruction: `Recite ayahs ${ayahLabel} together from memory. When you are done, tap next.`,
      };
}
