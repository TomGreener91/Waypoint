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
    class="group focus-visible:ring-primary flex cursor-pointer items-center gap-2 rounded-lg py-2 pe-2 focus-visible:ring-2 focus-visible:outline-none"
    :class="[
      active ? 'bg-primary/10' : 'hover:bg-black/5 dark:hover:bg-white/5',
      { italic: dimmed },
    ]"
    :style="{ paddingInlineStart: `${(level - 1) * 1.5 + 0.5}rem` }"
    @click="emit('select')"
  >
    <span
      class="text-text-muted flex h-5 w-5 shrink-0 items-center justify-center"
      aria-hidden="true"
      @click.stop="hasChildren && emit('toggle')"
    >
      <AppIcon
        v-if="hasChildren"
        name="chevron-right"
        class="motion-safe:transition-transform rtl:-scale-x-100"
        :class="{ 'rotate-90': expanded }"
      />
    </span>
    <span class="muted hidden w-24 shrink-0 sm:inline">{{ KIND_LABELS[goal.kind] }}</span>
    <span class="text-text-main min-w-0 flex-1 truncate" :class="{ 'font-semibold': level === 1 }">
      {{ goal.title }}
    </span>
    <UserAvatar :user="owner" decorative />
    <StatusChip :status="goal.rolledUpStatus" />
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
  import { KIND_LABELS, STATUS_LABELS } from '@/utils/goalKinds';

  const props = defineProps<{
    goal: Goal;
    owner: UserProfile | undefined;
    level: number;
    setSize: number;
    posInSet: number;
    hasChildren: boolean;
    expanded: boolean;
    active: boolean;
    /** Shown only as context for a filter match below it. */
    dimmed?: boolean;
  }>();
  const emit = defineEmits<{ select: []; toggle: [] }>();

  // One concise spoken summary instead of reading every cell.
  const label = computed(() => {
    const g = props.goal;
    const progress = g.progress === null ? '' : `, ${Math.round(g.progress)}% progress`;
    const owner = props.owner ? `, owner ${props.owner.name}` : '';
    const context = props.dimmed ? ', shown for context' : '';
    return `${KIND_LABELS[g.kind]}: ${g.title}, ${STATUS_LABELS[g.rolledUpStatus]}${progress}${owner}${context}`;
  });
</script>
