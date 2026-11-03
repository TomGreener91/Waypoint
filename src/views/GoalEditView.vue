<template>
  <section class="page max-w-5xl">
    <RouterLink :to="backTo" class="back-link">
      <AppIcon name="arrow-left" :size="14" /> Back
    </RouterLink>

    <div v-if="!loaded" class="text-ink-2 mt-6" aria-busy="true">Loading…</div>

    <p v-else-if="problem" class="alert-error mt-4" role="alert">{{ problem }}</p>

    <template v-else-if="kind && initial">
      <header class="page-head mt-4">
        <div>
          <h1>{{ heading }}</h1>
          <p v-if="parent" class="text-ink-2 mt-2 text-sm">
            Under {{ KIND_LABELS[parent.kind].toLowerCase() }}
            <span v-if="parent.code" class="code ms-1">{{ parent.code }}</span>
            <span class="text-ink ms-1">{{ parent.title }}</span>
          </p>
        </div>
      </header>
      <p v-if="saveError" class="alert-error mb-4" role="alert">Couldn't save: {{ saveError }}</p>
      <GoalForm
        :kind="kind"
        :initial="initial"
        :users="users"
        :submit-label="goal ? 'Save changes' : `Create ${KIND_LABELS[kind].toLowerCase()}`"
        :saving="saving"
        :outline-code="outlineCode"
        @submit="save"
        @cancel="router.push(backTo)"
      >
        <template #related>
          <GoalRelated v-if="goal" :goal="goal" embedded />
          <p v-else class="field-hint">You can link related items once it's created.</p>
        </template>
      </GoalForm>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { storeToRefs } from 'pinia';
  import { useRouter } from 'vue-router';
  import AppIcon from '@/components/AppIcon.vue';
  import GoalForm from '@/components/goal/GoalForm.vue';
  import GoalRelated from '@/components/goal/GoalRelated.vue';
  import { watch } from 'vue';
  import { useGoalEditor } from '@/composables/useGoalEditor';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useUsersStore } from '@/stores/users.store';
  import { KIND_LABELS } from '@/utils/hierarchy';

  const router = useRouter();
  const { sorted: users } = storeToRefs(useUsersStore());
  const {
    loaded,
    goal,
    parent,
    kind,
    backTo,
    problem,
    heading,
    initial,
    outlineCode,
    saving,
    saveError,
    save,
  } = useGoalEditor();
  const disciplinesStore = useDisciplinesStore();
  watch(
    () => goal.value?.discipline ?? parent.value?.discipline,
    (d) => {
      if (d) disciplinesStore.selected = d;
    },
    { immediate: true },
  );
</script>
