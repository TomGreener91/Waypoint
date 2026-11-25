import { computed, ref, watch } from 'vue';
import type {
  Cadence,
  GoalEditable,
  GoalKind,
  GoalLink,
  GoalTask,
  GoalType,
  Team,
} from '@/types/goal';
import { parseDue } from '@/utils/due';
import { defaultCadence, LEVEL, TEAMS, TYPE } from '@/utils/hierarchy';

const isWebUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const toNumber = (value: string) => (value.trim() === '' ? NaN : Number(value));

/**
 * Form state, validation and output for editing a goal (the field modals and the new-item
 * modal); which fields apply comes from the level config.
 */
export function useGoalForm(kind: GoalKind, initial: GoalEditable) {
  const level = LEVEL[kind];
  const title = ref(initial.title);
  // Only pillars carry a discipline; everything below inherits it.
  const discipline = ref(kind === 'pillar' ? (initial.discipline ?? '') : '');
  const type = ref<GoalType | null>(initial.type);
  const description = ref(initial.description);
  const criteria = ref(initial.criteria);
  const ownerIds = ref([...initial.ownerIds]);
  const contributorIds = ref([...initial.contributorIds]);
  const teams = ref<Team[]>([...initial.teams]);
  const cadence = ref<Cadence>(initial.cadence);
  const due = ref<string | null>(initial.due);
  const effortDays = ref(initial.effortDays?.toString() ?? '');
  const tagsText = ref(initial.tags.join(', '));
  const links = ref<GoalLink[]>(initial.links.map((l) => ({ ...l })));
  const tasks = ref<GoalTask[]>(initial.tasks.map((t) => ({ ...t })));
  const roadmapId = ref(initial.roadmapId ?? '');
  const tracksMetric = ref(initial.metric !== null);
  const metric = ref({
    unit: initial.metric?.unit ?? '',
    direction: initial.metric?.direction ?? 'increase',
    baseline: initial.metric ? String(initial.metric.baseline) : '',
    target: initial.metric ? String(initial.metric.target) : '',
    current: initial.metric ? String(initial.metric.current) : '',
  });
  const errors = ref<Record<string, string>>({});

  // Switching a key result between project and quick wins moves it to that type's usual cadence.
  watch(type, (next, prev) => {
    if (cadence.value === defaultCadence(kind, prev)) cadence.value = defaultCadence(kind, next);
  });

  const showEffort = computed(() => (type.value ? TYPE[type.value].effort : false));

  /** Checks required fields; errors are keyed by field id for inline messages. */
  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!title.value.trim()) e.title = 'Enter a title.';
    if (kind === 'pillar' && !discipline.value)
      e.discipline = 'Choose the discipline it belongs to.';
    else if (title.value.trim().length > 200) e.title = 'Keep the title under 200 characters.';
    if (type.value && !level.types.includes(type.value)) {
      e.type = `That type isn't offered for a ${level.label.toLowerCase()}.`;
    } else if (level.typeRequired && !type.value) {
      e.type = `Choose what kind of ${level.label.toLowerCase()} this is.`;
    }
    if (criteria.value.length > 1000) e.criteria = 'Keep it under 1,000 characters.';
    if (description.value.length > 5000) e.description = 'Keep the notes under 5,000 characters.';
    if (!ownerIds.value.length) e.owners = 'Choose at least one owner.';
    else if (ownerIds.value.length > 5) e.owners = 'Choose at most five owners.';
    if (!teams.value.length) e.teams = 'Choose at least one team.';
    if (due.value && !parseDue(due.value)) e.due = 'Choose a year, a quarter or a real date.';
    if (showEffort.value && effortDays.value.trim() !== '') {
      const d = Number(effortDays.value);
      if (!Number.isFinite(d) || d < 0 || d > 1000) e.effort = 'Enter days between 0 and 1,000.';
    }
    if (level.metric && tracksMetric.value) {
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
    if (level.tasks && tasks.value.length === 0) e.tasks = 'Add at least one task.';
    if (tasks.value.length > 30) e.tasks = 'Add at most 30 tasks.';
    tasks.value.forEach((task, i) => {
      if (!task.title.trim()) e[`task-title-${i}`] = 'Enter the task.';
    });
    errors.value = e;
    return Object.keys(e).length === 0;
  }

  /** The validated values in the stored shape. */
  function toValue(): GoalEditable {
    return {
      title: title.value.trim(),
      discipline: kind === 'pillar' ? discipline.value : null,
      type: level.types.length ? type.value : null,
      description: description.value.trim(),
      criteria: criteria.value.trim(),
      ownerIds: ownerIds.value,
      contributorIds: contributorIds.value.filter((id) => !ownerIds.value.includes(id)),
      teams: TEAMS.filter((t) => teams.value.includes(t)),
      cadence: cadence.value,
      due: due.value || null,
      effortDays:
        showEffort.value && effortDays.value.trim() !== '' ? Number(effortDays.value) : null,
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
        level.metric && tracksMetric.value
          ? {
              unit: metric.value.unit.trim(),
              direction: metric.value.direction,
              baseline: toNumber(metric.value.baseline),
              target: toNumber(metric.value.target),
              current: toNumber(metric.value.current),
            }
          : null,
      tasks: level.tasks
        ? tasks.value.map((t) => ({ title: t.title.trim(), due: t.due || null, done: t.done }))
        : [],
      roadmapId: roadmapId.value || null,
    };
  }

  return {
    level,
    title,
    discipline,
    type,
    description,
    criteria,
    ownerIds,
    contributorIds,
    teams,
    cadence,
    due,
    effortDays,
    showEffort,
    tagsText,
    links,
    tasks,
    roadmapId,
    tracksMetric,
    metric,
    errors,
    validate,
    toValue,
  };
}
