<template>
  <div
    role="treeitem"
    :data-node-id="goal.id"
    :aria-level="level"
    :aria-setsize="setSize"
    :aria-posinset="posInSet"
    :aria-expanded="hasChildren ? expanded : undefined"
    :aria-selected="active"
    :aria-label="label"
    :tabindex="active ? 0 : -1"
    class="group border-rule flex cursor-pointer items-stretch gap-3 border-b pe-2 select-none focus-visible:-outline-offset-2"
    :class="[ROW[goal.kind], rowState]"
    @click="emit('select')"
    @dblclick="emit('open')"
  >
    <!-- Indent guides: one ruled column per ancestor, so depth reads like an outline. -->
    <span class="flex shrink-0 items-stretch" aria-hidden="true">
      <span
        v-for="n in level - 1"
        :key="n"
        class="before:border-rule relative w-3 before:absolute before:inset-y-0 before:start-1.5 before:border-s sm:w-5 sm:before:start-2.5"
      ></span>
      <span
        class="text-content-muted hover:text-content flex w-5 items-center justify-center"
        @click.stop="hasChildren && emit('toggle')"
        @dblclick.stop
      >
        <AppIcon
          v-if="hasChildren"
          name="chevron-right"
          :size="14"
          class="motion-safe:transition-transform rtl:-scale-x-100"
          :class="{ 'rotate-90': expanded }"
        />
      </span>
    </span>

    <span class="flex min-w-0 flex-1 items-center gap-2.5">
      <span
        v-if="disciplineShort && goal.kind === 'pillar'"
        class="tag shrink-0"
        aria-hidden="true"
        >{{ disciplineShort }}</span
      >
      <span
        v-if="goal.kind === 'pillar'"
        class="bg-content text-background inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded px-1 font-mono text-xs font-medium"
        aria-hidden="true"
        >{{ goal.code || '·' }}</span
      >
      <template v-else>
        <!-- The level, as text (with a different frame per level), so a key result and an
             action under the same objective never look alike. -->
        <span
          class="rounded-tag inline-flex h-5 w-10 shrink-0 items-center justify-center border font-mono text-[0.625rem] font-medium tracking-wide uppercase"
          :class="LEVEL_TAG[goal.kind]"
          :title="KIND_LABELS[goal.kind]"
          aria-hidden="true"
          >{{ LEVEL[goal.kind].abbr }}</span
        >
        <span v-if="goal.code" class="code shrink-0" aria-hidden="true">{{ goal.code }}</span>
      </template>
      <span
        class="truncate"
        :class="[TITLE[goal.kind], dimmed ? 'text-content-muted' : 'text-content']"
      >
        {{ goal.title }}
      </span>
      <span
        v-if="goal.type"
        class="tag hidden items-center gap-1 lg:inline-flex"
        aria-hidden="true"
        :title="TYPE[goal.type].hint"
      >
        <AppIcon :name="TYPE[goal.type].icon" :size="11" />
        {{ TYPE_LABELS[goal.type]
        }}<span v-if="goal.effortDays !== null" class="normal-case">· {{ goal.effortDays }}d</span>
      </span>
      <span
        v-if="goal.tasks.length"
        class="code hover:text-content hover:border-rule-strong rounded-tag hidden items-center gap-1 border border-transparent px-1 text-xs lg:inline-flex"
        aria-hidden="true"
        :title="`${doneTasks} of ${goal.tasks.length} tasks done — click to show tasks`"
        @click.stop="emit('tasks')"
        @dblclick.stop
        ><AppIcon :name="TASK_ICON" :size="12" />{{ doneTasks }}/{{ goal.tasks.length }}</span
      >
      <!-- Mouse shortcut to the toolbar's Related list (keyboard users reach it from there). -->
      <span
        v-if="relatedCount"
        class="code hover:text-content hover:border-rule-strong rounded-tag hidden items-center gap-1 border border-transparent px-1 text-xs sm:inline-flex"
        aria-hidden="true"
        :title="`Show the ${relatedCount} related item${relatedCount === 1 ? '' : 's'}`"
        @click.stop="emit('related')"
        @dblclick.stop
        ><AppIcon name="link" :size="12" />{{ relatedCount }}</span
      >
      <span v-if="goal.roadmapId" class="tag-route" aria-hidden="true">
        <AppIcon name="route" :size="11" /><span class="hidden sm:inline">Roadmap</span>
      </span>
      <span
        v-if="overdueDays > 0"
        class="tag border-warning/40 text-warning hidden items-center gap-1 sm:inline-flex"
        aria-hidden="true"
        :title="`Update overdue by ${overdueDays} day${overdueDays === 1 ? '' : 's'}`"
      >
        <AppIcon name="clock" :size="11" />Update due
      </span>
    </span>

    <!-- Fixed-width columns keep owners, status and progress lined up on every row. -->
    <span class="hidden w-16 shrink-0 items-center justify-end -space-x-1.5 sm:flex">
      <UserAvatar
        v-for="(owner, i) in shownOwners"
        :key="i"
        :user="owner"
        decorative
        class="ring-background ring-2"
      />
      <span
        v-if="extraOwners"
        class="bg-surface border-rule-strong text-content-muted ring-background inline-flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[0.625rem] ring-2"
        aria-hidden="true"
        >+{{ extraOwners }}</span
      >
    </span>
    <span class="flex w-5 shrink-0 items-center sm:w-28">
      <StatusChip :status="goal.rolledUpStatus" compact />
    </span>
    <span class="hidden shrink-0 items-center md:flex">
      <ProgressBar :value="goal.progress" :label="`${goal.title} progress`" />
    </span>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import ProgressBar from '@/components/goal/ProgressBar.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import type { Goal, GoalKind, UserProfile } from '@/types/goal';
  import { daysOverdue } from '@/utils/dates';
  import {
    KIND_LABELS,
    LEVEL,
    sizeOf,
    STATUS_LABELS,
    TASK_ICON,
    TYPE,
    TYPE_LABELS,
  } from '@/utils/hierarchy';

  const props = defineProps<{
    goal: Goal;
    owners: (UserProfile | undefined)[];
    level: number;
    setSize: number;
    posInSet: number;
    hasChildren: boolean;
    expanded: boolean;
    active: boolean;
    /** Shown only as context for a filter match below it. */
    dimmed?: boolean;
    /** Roadmap focus is on: rows on a roadmap are marked along the route. */
    routeFocus?: boolean;
    /** Shown before pillars when several disciplines are listed together. */
    disciplineShort?: string;
    /** How many related items it has, in any discipline. */
    relatedCount?: number;
  }>();
  const emit = defineEmits<{ select: []; toggle: []; open: []; related: []; tasks: [] }>();

  // Row rhythm by level: pillars open a new band, actions sit tight under their key result.
  const ROW: Record<GoalKind, string> = {
    pillar: 'min-h-14 border-t-2 border-t-content first:border-t-0',
    objective: 'min-h-11',
    key_result: 'min-h-10',
    action: 'min-h-9',
  };
  const LEVEL_TAG: Record<GoalKind, string> = {
    pillar: '',
    objective: 'border-content text-content',
    key_result: 'border-transparent bg-content text-background',
    action: 'border-control border-dashed text-content-muted',
  };
  const TITLE: Record<GoalKind, string> = {
    pillar: 'font-display text-[1.0625rem] font-semibold tracking-tight',
    objective: 'font-semibold',
    key_result: '',
    action: 'text-[0.875rem]',
  };

  const onRoute = computed(() => props.routeFocus && props.goal.roadmapId !== null);
  const rowState = computed(() => {
    if (props.active) return 'bg-surface shadow-[inset_3px_0_0_var(--color-content)]';
    if (onRoute.value) return 'bg-primary-wash/50 shadow-[inset_3px_0_0_var(--color-primary)]';
    return 'hover:bg-content/[0.03]';
  });

  const doneTasks = computed(() => props.goal.tasks.filter((t) => t.done).length);
  const overdueDays = computed(() => daysOverdue(props.goal));

  const MAX_AVATARS = 2;
  const shownOwners = computed(() =>
    props.owners.length > MAX_AVATARS + 1 ? props.owners.slice(0, MAX_AVATARS) : props.owners,
  );
  const extraOwners = computed(() => props.owners.length - shownOwners.value.length);

  // One concise spoken summary instead of reading every cell.
  const label = computed(() => {
    const g = props.goal;
    const code = g.code ? `${g.code} ` : '';
    const type = g.type
      ? `, ${TYPE_LABELS[g.type].toLowerCase()}${g.effortDays !== null ? `, ${sizeOf(g.effortDays)?.toLowerCase()} (${g.effortDays} days)` : ''}`
      : '';
    const progress = g.progress === null ? '' : `, ${Math.round(g.progress)}% progress`;
    const tasks = g.tasks.length ? `, ${doneTasks.value} of ${g.tasks.length} tasks done` : '';
    const names = props.owners.map((o) => o?.name ?? 'unknown').join(' and ');
    const owners = names ? `, ${props.owners.length > 1 ? 'owners' : 'owner'} ${names}` : '';
    const context = `${props.disciplineShort ? `, ${props.disciplineShort}` : ''}${props.relatedCount ? `, ${props.relatedCount} related` : ''}${g.roadmapId ? ', on a roadmap' : ''}${overdueDays.value ? `, update overdue by ${overdueDays.value} days` : ''}${props.dimmed ? ', shown for context' : ''}`;
    return `${KIND_LABELS[g.kind]} ${code}${g.title}${type}, ${STATUS_LABELS[g.rolledUpStatus]}${progress}${tasks}${owners}${context}`;
  });
</script>
