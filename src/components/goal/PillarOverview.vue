<template>
  <section aria-labelledby="pillars-heading" class="mb-8">
    <h2 id="pillars-heading" class="sr-only">Pillars at a glance</h2>
    <ol
      class="grid grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-6 sm:gap-y-6 lg:grid-cols-3 xl:grid-cols-6"
    >
      <li v-for="p in pillars" :key="p.id" class="flex">
        <button
          type="button"
          class="group border-ink hover:bg-ink/[0.03] flex w-full flex-col gap-2 border-t-2 pt-3 pb-1 text-start"
          :aria-label="`${p.code} ${p.title}: ${STATUS_LABELS[p.rolledUpStatus]}, ${p.progress === null ? 'no progress yet' : `${Math.round(p.progress)}% progress`}. Show in the tree.`"
          @click="emit('focus', p.id)"
        >
          <span
            class="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-2"
            aria-hidden="true"
          >
            <span
              class="font-display text-ink text-2xl leading-none font-semibold tabular-nums sm:text-3xl"
            >
              {{ p.code || '·' }}
            </span>
            <span v-if="showDiscipline" class="tag self-start sm:self-auto">{{
              byId.get(p.discipline ?? '')?.short
            }}</span>
            <span class="text-ink text-sm leading-snug font-semibold group-hover:underline">
              {{ p.title }}
            </span>
          </span>
          <span
            v-if="p.criteria"
            class="text-ink-2 line-clamp-3 hidden text-xs leading-relaxed sm:block"
          >
            {{ p.criteria }}
          </span>
          <span class="mt-auto flex flex-col gap-1.5 pt-1" aria-hidden="true">
            <ProgressBar :value="p.progress" wide />
            <StatusChip :status="p.rolledUpStatus" />
          </span>
        </button>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import ProgressBar from '@/components/goal/ProgressBar.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import type { Goal } from '@/types/goal';
  import { STATUS_LABELS } from '@/utils/hierarchy';

  defineProps<{ pillars: Goal[]; showDiscipline?: boolean }>();
  const emit = defineEmits<{ focus: [id: string] }>();
  const { byId } = storeToRefs(useDisciplinesStore());
</script>
