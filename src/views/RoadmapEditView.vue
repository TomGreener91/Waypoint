<template>
  <section class="page max-w-4xl">
    <RouterLink :to="{ name: 'roadmaps' }" class="back-link">
      <AppIcon name="arrow-left" :size="14" /> Roadmaps
    </RouterLink>

    <div v-if="!loaded" class="text-ink-2 mt-6" aria-busy="true">Loading…</div>
    <p v-else-if="problem" class="alert-error mt-4" role="alert">{{ problem }}</p>

    <template v-else>
      <header class="page-head mt-4">
        <h1>{{ existing ? 'Edit roadmap' : 'New roadmap' }}</h1>
      </header>
      <p v-if="saveError" class="alert-error mb-4" role="alert">Couldn't save: {{ saveError }}</p>

      <form class="form-stack" novalidate @submit.prevent="save">
        <section class="form-section" aria-labelledby="sec-roadmap">
          <h2 id="sec-roadmap" class="form-section-title">The roadmap</h2>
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
            <p v-if="errors['roadmap-title']" class="field-error">
              {{ errors['roadmap-title'] }}
            </p>
          </div>
          <div>
            <label for="roadmap-description" class="field-label">Description</label>
            <textarea
              id="roadmap-description"
              v-model="description"
              class="field-input"
              rows="3"
            ></textarea>
          </div>
          <fieldset>
            <legend class="field-label">Owners</legend>
            <div class="checkbox-grid">
              <label v-for="(u, i) in users" :key="u.uid" class="checkbox-row">
                <input
                  :id="i === 0 ? 'roadmap-owners' : undefined"
                  v-model="ownerIds"
                  type="checkbox"
                  :value="u.uid"
                />
                {{ u.name }}
              </label>
            </div>
            <p v-if="errors['roadmap-owners']" class="field-error">
              {{ errors['roadmap-owners'] }}
            </p>
          </fieldset>
        </section>

        <section class="form-section" aria-labelledby="sec-stages">
          <div class="form-section-title">
            <h2 id="sec-stages" class="text-base">Stages</h2>
            <p class="field-hint font-sans font-normal">
              In order along the route. Strategy items link to a stage by its id, so ids never
              change once saved.
            </p>
          </div>
          <p v-if="errors.stages" class="field-error">{{ errors.stages }}</p>
          <RoadmapStageEditor
            v-for="(stage, i) in stages"
            :key="stage.id"
            v-model="stages[i]!"
            :index="i"
            :error="errors[`stage-name-${i}`]"
            @remove="stages.splice(i, 1)"
          />
          <div>
            <button type="button" class="btn-quiet" @click="addStage">
              <AppIcon name="plus" /> Add stage
            </button>
          </div>
        </section>

        <div class="form-actions">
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
