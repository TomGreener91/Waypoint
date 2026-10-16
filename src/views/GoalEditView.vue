<template>
  <section class="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
    <RouterLink :to="backTo" class="text-primary text-sm hover:underline">
      ← Back to strategy
    </RouterLink>

    <div v-if="!loaded" class="card mt-4" aria-busy="true">Loading…</div>

    <p v-else-if="problem" class="alert-error mt-4" role="alert">{{ problem }}</p>

    <template v-else-if="kind && initial">
      <h1 class="mt-4 text-2xl md:text-3xl">{{ heading }}</h1>
      <p v-if="parent" class="muted mt-1">
        Under {{ KIND_LABELS[parent.kind].toLowerCase() }} “{{ parent.title }}”
      </p>
      <p v-if="saveError" class="alert-error mt-4" role="alert">Couldn't save: {{ saveError }}</p>
      <div class="card mt-6">
        <GoalForm
          :kind="kind"
          :initial="initial"
          :users="users"
          :submit-label="goal ? 'Save changes' : `Create ${KIND_LABELS[kind].toLowerCase()}`"
          :saving="saving"
          @submit="save"
          @cancel="router.push(backTo)"
        />
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import { useRouter } from 'vue-router';
  import GoalForm from '@/components/goal/GoalForm.vue';
  import { useGoalEditor } from '@/composables/useGoalEditor';
  import { useUsersStore } from '@/stores/users.store';
  import { KIND_LABELS } from '@/utils/goalKinds';

  const router = useRouter();
  const { sorted: users } = storeToRefs(useUsersStore());
  const { loaded, goal, parent, kind, backTo, problem, heading, initial, saving, saveError, save } =
    useGoalEditor();
</script>
