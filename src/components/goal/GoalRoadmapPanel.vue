<template>
  <div class="card border-primary/40 bg-primary/5">
    <p class="muted flex items-center gap-1.5 text-sm"><AppIcon name="map" /> On a roadmap</p>
    <h2 class="mt-1 text-lg md:text-xl">
      <RouterLink
        :to="{ name: 'roadmaps', hash: `#${roadmap.id}` }"
        class="hover:text-primary hover:underline"
      >
        {{ roadmap.title }}
      </RouterLink>
    </h2>
    <p class="text-text-main mt-1 font-medium">
      {{ stage.name }}
      <span v-if="stage.horizon" class="muted font-normal"
        >· {{ HORIZON_LABELS[stage.horizon] }}</span
      >
    </p>
    <p v-if="stage.description" class="text-text-main mt-2 text-sm whitespace-pre-line">
      {{ stage.description }}
    </p>
    <ul v-if="stage.items.length" class="mt-3 space-y-1 text-sm">
      <li v-for="(item, i) in stage.items" :key="i">
        <span class="text-text-main">{{ item.title }}</span>
        <span v-if="item.notes" class="muted"> · {{ item.notes }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import type { Roadmap, RoadmapStage } from '@/types/goal';
  import { HORIZON_LABELS } from '@/utils/hierarchy';

  defineProps<{ roadmap: Roadmap; stage: RoadmapStage }>();
</script>
