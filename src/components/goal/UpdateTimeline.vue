<template>
  <p v-if="!updates.length" class="empty-state py-6 text-sm">
    No updates yet. Owners and contributors post one to move the status on.
  </p>
  <!-- A route down the page: one waypoint per update, newest first. -->
  <ol
    v-else
    class="before:bg-rule relative space-y-8 before:absolute before:inset-y-1 before:start-[5px] before:w-px"
  >
    <li v-for="u in updates" :key="u.id" class="relative ps-8">
      <span
        class="bg-background absolute start-0 top-1 h-[11px] w-[11px] rotate-45 border-2"
        :class="NODE[u.status]"
        aria-hidden="true"
      ></span>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusChip :status="u.status" />
        <span v-if="u.value !== null" class="text-content font-mono text-sm tabular-nums">
          {{ u.value }} {{ unit }}
          <span v-if="deltas.has(u.id)" class="text-content-muted">
            ({{ formatDelta(deltas.get(u.id)!) }})
          </span>
        </span>
        <span class="text-content-muted ms-auto flex items-center gap-2 text-sm">
          <UserAvatar :user="usersById.get(u.authorId)" decorative />
          {{ usersById.get(u.authorId)?.name ?? 'Someone' }}
          <span class="code text-xs">{{ formatDateTime(u.createdAt) }}</span>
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
        <p class="text-content mt-2 max-w-prose whitespace-pre-line">{{ u.summary }}</p>
        <dl
          v-if="u.risks || u.decisions || u.learnings"
          class="mt-3 grid max-w-prose gap-3 text-sm sm:grid-cols-[6rem_minmax(0,1fr)]"
        >
          <template v-for="section in SECTIONS" :key="section.key">
            <template v-if="u[section.key]">
              <dt
                class="text-content-muted font-mono text-[0.6875rem] tracking-wide uppercase sm:pt-0.5"
              >
                {{ section.label }}
              </dt>
              <dd class="text-content whitespace-pre-line">{{ u[section.key] }}</dd>
            </template>
          </template>
        </dl>
        <button
          v-if="u.authorId === uid && within(u.createdAt, 24)"
          type="button"
          class="text-content-muted hover:text-content mt-2 inline-flex items-center gap-1 text-sm underline underline-offset-[3px]"
          @click="editingId = u.id"
        >
          <AppIcon name="pencil" :size="13" /> Edit wording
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

  const NODE: Record<GoalUpdate['status'], string> = {
    on_track: 'border-success',
    at_risk: 'border-warning bg-warning',
    off_track: 'border-danger bg-danger',
    blocked: 'border-danger bg-danger',
    done: 'border-info bg-info',
    paused: 'border-status-idle',
    cancelled: 'border-status-idle',
  };

  const formatDelta = (d: number) => (d > 0 ? `+${d}` : d === 0 ? 'no change' : `${d}`);
</script>
