<template>
  <p v-if="!updates.length" class="muted">No updates yet.</p>
  <ol v-else class="space-y-4">
    <li v-for="u in updates" :key="u.id" class="card">
      <div class="flex flex-wrap items-center gap-2">
        <StatusChip :status="u.status" />
        <span v-if="u.value !== null" class="text-text-main text-sm font-medium tabular-nums">
          {{ u.value }} {{ unit }}
          <span v-if="deltas.has(u.id)" class="muted">
            ({{ formatDelta(deltas.get(u.id)!) }})
          </span>
        </span>
        <span class="muted ms-auto flex items-center gap-2">
          <UserAvatar :user="usersById.get(u.authorId)" decorative />
          {{ usersById.get(u.authorId)?.name ?? 'Someone' }} · {{ formatDateTime(u.createdAt) }}
        </span>
      </div>

      <UpdateForm
        v-if="editingId === u.id"
        class="mt-4"
        :goal="goal"
        :editing="u"
        @saved="editingId = null"
        @cancel="editingId = null"
      />
      <template v-else>
        <p class="text-text-main mt-3 whitespace-pre-line">{{ u.summary }}</p>
        <dl v-if="u.risks || u.decisions || u.learnings" class="mt-3 space-y-2 text-sm">
          <template v-for="section in SECTIONS" :key="section.key">
            <div v-if="u[section.key]">
              <dt class="text-text-main font-medium">{{ section.label }}</dt>
              <dd class="text-text-main whitespace-pre-line">{{ u[section.key] }}</dd>
            </div>
          </template>
        </dl>
        <button
          v-if="u.authorId === uid && within(u.createdAt, 24)"
          type="button"
          class="btn-quiet mt-3"
          @click="editingId = u.id"
        >
          <AppIcon name="pencil" /> Edit wording
        </button>
      </template>

      <CommentThread
        :goal-id="goal.id"
        :update-id="u.id"
        :comments="commentsByUpdate.get(u.id) ?? []"
      />
    </li>
  </ol>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import CommentThread from '@/components/goal/CommentThread.vue';
  import StatusChip from '@/components/goal/StatusChip.vue';
  import UpdateForm from '@/components/goal/UpdateForm.vue';
  import { useAuthStore } from '@/stores/auth.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { Goal, GoalUpdate, UpdateComment } from '@/types/goal';
  import { formatDateTime, within } from '@/utils/dates';

  defineProps<{
    goal: Goal;
    updates: GoalUpdate[];
    commentsByUpdate: Map<string, UpdateComment[]>;
    deltas: Map<string, number>;
    unit?: string;
  }>();

  const { uid } = storeToRefs(useAuthStore());
  const { byId: usersById } = storeToRefs(useUsersStore());
  const editingId = ref<string | null>(null);

  const SECTIONS = [
    { key: 'risks', label: 'Risks' },
    { key: 'decisions', label: 'Decisions' },
    { key: 'learnings', label: 'Learnings' },
  ] as const;

  const formatDelta = (d: number) => (d > 0 ? `+${d}` : d === 0 ? 'no change' : `${d}`);
</script>
