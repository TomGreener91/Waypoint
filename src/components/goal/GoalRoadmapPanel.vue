<template>
  <article class="border-accent/60 bg-sheet relative rounded-md border p-4 ps-5">
    <span class="bg-accent absolute inset-y-3 start-0 w-[3px] rounded-e" aria-hidden="true"></span>
    <p
      class="text-accent-ink flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-wide uppercase"
    >
      <AppIcon name="route" :size="12" />
      <RouterLink :to="{ name: 'roadmaps', hash: `#${roadmap.id}` }" class="hover:underline">
        {{ roadmap.title }}
      </RouterLink>
      <template v-if="stage.horizon"> · {{ HORIZON_LABELS[stage.horizon] }}</template>
    </p>
    <h3 class="font-display mt-1.5 text-lg">{{ stage.name }}</h3>
    <p v-if="stage.description" class="text-ink-2 mt-1 text-sm whitespace-pre-line">
      {{ stage.description }}
    </p>
    <ul v-if="stage.items.length" class="mt-3 space-y-1 text-sm">
      <li v-for="(item, i) in stage.items" :key="i" class="flex gap-2">
        <span class="bg-ink-3 mt-[0.55em] h-1 w-1 shrink-0 rotate-45" aria-hidden="true"></span>
        <span>
          <span class="text-ink">{{ item.title }}</span>
          <span v-if="item.notes" class="text-ink-2"> · {{ item.notes }}</span>
        </span>
      </li>
    </ul>
  </article>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import type { Roadmap, RoadmapStage } from '@/types/goal';
  import { HORIZON_LABELS } from '@/utils/hierarchy';

  defineProps<{ roadmap: Roadmap; stage: RoadmapStage }>();
</script>
