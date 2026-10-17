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
    class="group focus-visible:ring-primary flex cursor-pointer items-center gap-2 rounded-lg py-2 pe-2 select-none focus-visible:ring-2 focus-visible:outline-none"
    :class="[
      active ? 'bg-primary/10' : 'hover:bg-black/5 dark:hover:bg-white/5',
      { italic: dimmed },
    ]"
    :style="{ paddingInlineStart: `${(level - 1) * 1.5 + 0.5}rem` }"
    @click="emit('select')"
    @dblclick="emit('open')"
  >
    <span
      class="text-text-muted flex h-5 w-5 shrink-0 items-center justify-center"
      aria-hidden="true"
      @click.stop="hasChildren && emit('toggle')"
      @dblclick.stop
    >
      <AppIcon
        v-if="hasChildren"
        name="chevron-right"
        class="motion-safe:transition-transform rtl:-scale-x-100"
        :class="{ 'rotate-90': expanded }"
      />
    </span>
    <span class="muted hidden w-24 shrink-0 sm:inline">{{ KIND_LABELS[goal.kind] }}</span>
    <span
      class="text-text-main flex min-w-0 flex-1 items-center gap-1.5"
      :class="{ 'font-semibold': level === 1 }"
    >
      <span class="truncate">{{ goal.title }}</span>
      <span
        v-if="goal.roadmapLinks.length"
        class="text-primary border-primary/40 bg-primary/10 inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] font-medium not-italic"
        title="Delivers a roadmap stage"
      >
        <AppIcon name="map" :size="12" /> Roadmap
      </span>
    </span>
    <!-- Fixed-width columns keep avatars, status and progress lined up on every row. -->
    <span class="flex w-16 shrink-0 justify-end -space-x-1.5">
      <UserAvatar
        v-for="(owner, i) in shownOwners"
        :key="i"
        :user="owner"
        decorative
        class="ring-bg-surface ring-2"
      />
      <span
        v-if="extraOwners"
        class="bg-primary/15 text-primary ring-bg-surface inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ring-2"
        aria-hidden="true"
        >+{{ extraOwners }}</span
      >
    </span>
    <span class="w-28 shrink-0">
      <StatusChip :status="goal.rolledUpStatus" />
    </span>
    <ProgressBar class="hidden md:flex" :value="goal.progress" :label="`${goal.title} progress`" />
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import ProgressBar from '@/components/goal/ProgressBar.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import type { Goal, UserProfile } from '@/types/goal';
  import { KIND_LABELS, STATUS_LABELS } from '@/utils/hierarchy';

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
  }>();
  const emit = defineEmits<{ select: []; toggle: []; open: [] }>();

  const MAX_AVATARS = 2;
  const shownOwners = computed(() =>
    props.owners.length > MAX_AVATARS + 1 ? props.owners.slice(0, MAX_AVATARS) : props.owners,
  );
  const extraOwners = computed(() => props.owners.length - shownOwners.value.length);

  // One concise spoken summary instead of reading every cell.
  const label = computed(() => {
    const g = props.goal;
    const progress = g.progress === null ? '' : `, ${Math.round(g.progress)}% progress`;
    const names = props.owners.map((o) => o?.name ?? 'unknown').join(' and ');
    const owners = names ? `, ${props.owners.length > 1 ? 'owners' : 'owner'} ${names}` : '';
    const context = `${g.roadmapLinks.length ? ', on a roadmap' : ''}${props.dimmed ? ', shown for context' : ''}`;
    return `${KIND_LABELS[g.kind]}: ${g.title}, ${STATUS_LABELS[g.rolledUpStatus]}${progress}${owners}${context}`;
  });
</script>
