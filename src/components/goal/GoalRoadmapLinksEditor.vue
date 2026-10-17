<template>
  <fieldset>
    <legend class="field-label">Roadmap stages</legend>
    <p class="field-hint mt-0 mb-2">
      Link this to the roadmap stage it delivers, e.g. "complete stage 1 of the Unreal framework
      roadmap". Up to three.
    </p>
    <ul class="space-y-2">
      <li
        v-for="(link, i) in links"
        :key="i"
        class="grid items-start gap-2 sm:grid-cols-[1fr_1fr_auto]"
      >
        <div>
          <label :for="`roadmap-${i}`" class="sr-only">Roadmap {{ i + 1 }}</label>
          <select
            :id="`roadmap-${i}`"
            v-model="link.roadmapId"
            class="field-input"
            :aria-invalid="!!errors[`roadmap-${i}`]"
            @change="link.stageId = ''"
          >
            <option value="" disabled>Roadmap…</option>
            <option v-for="r in roadmaps" :key="r.id" :value="r.id">{{ r.title }}</option>
          </select>
          <p v-if="errors[`roadmap-${i}`]" class="field-error">{{ errors[`roadmap-${i}`] }}</p>
        </div>
        <div>
          <label :for="`roadmap-stage-${i}`" class="sr-only">Stage for roadmap {{ i + 1 }}</label>
          <select
            :id="`roadmap-stage-${i}`"
            v-model="link.stageId"
            class="field-input"
            :disabled="!link.roadmapId"
          >
            <option value="" disabled>Stage…</option>
            <option v-for="s in stagesOf(link.roadmapId)" :key="s.id" :value="s.id">
              {{ s.name }}
            </option>
          </select>
        </div>
        <button
          type="button"
          class="btn-quiet"
          :aria-label="`Remove roadmap link ${i + 1}`"
          @click="links.splice(i, 1)"
        >
          <AppIcon name="x" />
        </button>
      </li>
    </ul>
    <button
      v-if="roadmaps.length"
      type="button"
      class="btn-quiet mt-2"
      :disabled="links.length >= 3"
      @click="links.push({ roadmapId: '', stageId: '' })"
    >
      <AppIcon name="route" /> Link a roadmap stage
    </button>
    <p v-else class="field-hint">No roadmaps yet.</p>
  </fieldset>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import { useRoadmapsStore } from '@/stores/roadmaps.store';
  import type { RoadmapLink } from '@/types/goal';

  defineProps<{ errors: Record<string, string> }>();
  const links = defineModel<RoadmapLink[]>({ required: true });

  const roadmapsStore = useRoadmapsStore();
  const { sorted: roadmaps } = storeToRefs(roadmapsStore);
  const stagesOf = (id: string) => roadmapsStore.byId.get(id)?.stages ?? [];
</script>
