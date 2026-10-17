<template>
  <section class="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
    <RouterLink :to="{ name: 'roadmaps' }" class="text-primary text-sm hover:underline">
      ← Back to roadmaps
    </RouterLink>

    <div v-if="!loaded" class="card mt-4" aria-busy="true">Loading…</div>
    <p v-else-if="problem" class="alert-error mt-4" role="alert">{{ problem }}</p>

    <template v-else>
      <h1 class="mt-4 text-2xl md:text-3xl">{{ existing ? 'Edit roadmap' : 'New roadmap' }}</h1>
      <p v-if="saveError" class="alert-error mt-4" role="alert">Couldn't save: {{ saveError }}</p>

      <form class="card mt-6 space-y-6" novalidate @submit.prevent="save">
        <div>
          <label for="roadmap-title" class="field-label">Title</label>
          <input
            id="roadmap-title"
            v-model="title"
            class="field-input"
            maxlength="200"
            placeholder="e.g. Starters and frameworks"
            :aria-invalid="!!errors['roadmap-title']"
          />
          <p v-if="errors['roadmap-title']" class="field-error">{{ errors['roadmap-title'] }}</p>
        </div>
        <div>
          <label for="roadmap-description" class="field-label">Description</label>
          <textarea
            id="roadmap-description"
            v-model="description"
            class="field-input"
            rows="2"
          ></textarea>
        </div>

        <fieldset>
          <legend class="field-label">Owners</legend>
          <div
            class="grid max-h-40 gap-1 overflow-y-auto rounded-lg border border-black/10 p-2 sm:grid-cols-2 dark:border-white/10"
          >
            <label v-for="(u, i) in users" :key="u.uid" class="flex items-center gap-2 text-sm">
              <input
                :id="i === 0 ? 'roadmap-owners' : undefined"
                v-model="ownerIds"
                type="checkbox"
                :value="u.uid"
                class="rounded"
              />
              {{ u.name }}
            </label>
          </div>
          <p v-if="errors['roadmap-owners']" class="field-error">{{ errors['roadmap-owners'] }}</p>
        </fieldset>

        <fieldset class="space-y-4">
          <legend class="field-label">Stages</legend>
          <p v-if="errors.stages" class="field-error">{{ errors.stages }}</p>
          <RoadmapStageEditor
            v-for="(stage, i) in stages"
            :key="stage.id"
            v-model="stages[i]!"
            :index="i"
            :error="errors[`stage-name-${i}`]"
            @remove="stages.splice(i, 1)"
          />
          <button type="button" class="btn-quiet" @click="addStage">
            <AppIcon name="plus" /> Add stage
          </button>
        </fieldset>

        <div class="flex flex-wrap gap-3 border-t border-black/10 pt-4 dark:border-white/10">
          <button type="submit" class="btn-action" :disabled="saving">
            {{ saving ? 'Saving…' : existing ? 'Save changes' : 'Create roadmap' }}
          </button>
          <RouterLink :to="{ name: 'roadmaps' }" class="btn-quiet">Cancel</RouterLink>
        </div>
      </form>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import RoadmapStageEditor from '@/components/RoadmapStageEditor.vue';
  import { useRoadmapEditor } from '@/composables/useRoadmapEditor';
  import { useUsersStore } from '@/stores/users.store';

  const { sorted: users } = storeToRefs(useUsersStore());
  const {
    loaded,
    existing,
    problem,
    title,
    description,
    ownerIds,
    stages,
    errors,
    saving,
    saveError,
    addStage,
    save,
  } = useRoadmapEditor();
</script>
