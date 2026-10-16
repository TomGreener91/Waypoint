import { ref } from 'vue';
import type { Cadence, GoalEditable, GoalKind, GoalLink, Quarter, Team } from '@/types/goal';
import { TEAMS } from '@/utils/goalKinds';

const isWebUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const toNumber = (value: string) => (value.trim() === '' ? NaN : Number(value));

/** Form state, validation and output for GoalForm (GOAL-2, GOAL-3, GOAL-5, GOAL-6). */
export function useGoalForm(kind: GoalKind, initial: GoalEditable) {
  const title = ref(initial.title);
  const description = ref(initial.description);
  const ownerIds = ref([...initial.ownerIds]);
  const contributorIds = ref([...initial.contributorIds]);
  const teams = ref<Team[]>([...initial.teams]);
  const cadence = ref<Cadence>(initial.cadence);
  const targetQuarter = ref<Quarter | ''>(initial.targetQuarter ?? '');
  const tagsText = ref(initial.tags.join(', '));
  const links = ref<GoalLink[]>(initial.links.map((l) => ({ ...l })));
  const metric = ref({
    unit: initial.metric?.unit ?? '',
    direction: initial.metric?.direction ?? 'increase',
    baseline: initial.metric ? String(initial.metric.baseline) : '',
    target: initial.metric ? String(initial.metric.target) : '',
    current: initial.metric ? String(initial.metric.current) : '',
  });
  const errors = ref<Record<string, string>>({});

  /** Checks required fields; errors are keyed by field id for inline messages. */
  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.value.trim()) e.title = 'Enter a title.';
    else if (title.value.trim().length > 200) e.title = 'Keep the title under 200 characters.';
    if (description.value.length > 5000)
      e.description = 'Keep the description under 5,000 characters.';
    if (!ownerIds.value.length) e.owners = 'Choose at least one owner.';
    else if (ownerIds.value.length > 5) e.owners = 'Choose at most five owners.';
    if (!teams.value.length) e.teams = 'Choose at least one team.';
    if (kind === 'key_result') {
      if (!metric.value.unit.trim()) e['metric-unit'] = 'Enter a unit, e.g. %, ms or score.';
      for (const field of ['baseline', 'target', 'current'] as const) {
        if (!Number.isFinite(toNumber(metric.value[field])))
          e[`metric-${field}`] = 'Enter a number.';
      }
    }
    if (links.value.length > 20) e.links = 'Add at most 20 links.';
    links.value.forEach((link, i) => {
      if (!link.label.trim()) e[`link-label-${i}`] = 'Enter a label.';
      if (!isWebUrl(link.url.trim())) e[`link-url-${i}`] = 'Enter a full http(s) URL.';
    });
    errors.value = e;
    return Object.keys(e).length === 0;
  }

  /** The validated values in the stored shape. */
  function toValue(): GoalEditable {
    return {
      title: title.value.trim(),
      description: description.value.trim(),
      ownerIds: ownerIds.value,
      contributorIds: contributorIds.value.filter((id) => !ownerIds.value.includes(id)),
      teams: TEAMS.filter((t) => teams.value.includes(t)),
      cadence: cadence.value,
      targetQuarter: targetQuarter.value || null,
      tags: [
        ...new Set(
          tagsText.value
            .split(',')
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        ),
      ],
      links: links.value.map((l) => ({ type: l.type, label: l.label.trim(), url: l.url.trim() })),
      metric:
        kind === 'key_result'
          ? {
              unit: metric.value.unit.trim(),
              direction: metric.value.direction,
              baseline: toNumber(metric.value.baseline),
              target: toNumber(metric.value.target),
              current: toNumber(metric.value.current),
            }
          : null,
    };
  }

  return {
    title,
    description,
    ownerIds,
    contributorIds,
    teams,
    cadence,
    targetQuarter,
    tagsText,
    links,
    metric,
    errors,
    validate,
    toValue,
  };
}
