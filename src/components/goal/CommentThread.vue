<template>
  <div class="border-rule mt-4 max-w-prose border-t pt-3">
    <ul v-if="comments.length" class="space-y-3" :aria-label="`${comments.length} comments`">
      <li v-for="c in comments" :key="c.id" class="text-sm">
        <div class="flex flex-wrap items-center gap-2">
          <UserAvatar :user="usersById.get(c.authorId)" decorative />
          <span class="text-content font-medium">{{
            usersById.get(c.authorId)?.name ?? 'Someone'
          }}</span>
          <span class="code text-xs">{{ formatDateTime(c.createdAt) }}</span>
          <button
            v-if="c.authorId === uid && within(c.createdAt, 24)"
            type="button"
            class="text-danger text-xs underline underline-offset-2"
            @click="remove(c.id)"
          >
            Delete<span class="sr-only"> your comment</span>
          </button>
        </div>
        <p class="text-content mt-1 ps-8 whitespace-pre-line">{{ c.body }}</p>
      </li>
    </ul>

    <form class="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start" @submit.prevent="send">
      <label :for="`comment-${updateId}`" class="sr-only">Add a comment</label>
      <textarea
        :id="`comment-${updateId}`"
        v-model="body"
        rows="1"
        maxlength="1000"
        class="field-input flex-1"
        placeholder="Add a comment…"
      ></textarea>
      <button type="submit" class="btn-quiet" :disabled="sending || !body.trim()">
        {{ sending ? 'Sending…' : 'Comment' }}
      </button>
    </form>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import UserAvatar from '@/components/UserAvatar.vue';
  import { addComment, deleteComment } from '@/services/updates.service';
  import { useAuthStore } from '@/stores/auth.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { UpdateComment } from '@/types/goal';
  import { formatDateTime, within } from '@/utils/dates';
  import { errorMessage } from '@/utils/errors';

  const props = defineProps<{ goalId: string; updateId: string; comments: UpdateComment[] }>();
  const { uid } = storeToRefs(useAuthStore());
  const { byId: usersById } = storeToRefs(useUsersStore());

  const body = ref('');
  const sending = ref(false);
  const error = ref<string | null>(null);

  async function send(): Promise<void> {
    if (!uid.value || !body.value.trim()) return;
    sending.value = true;
    error.value = null;
    try {
      await addComment(props.goalId, props.updateId, uid.value, body.value.trim());
      body.value = '';
    } catch (e) {
      error.value = `Couldn't post: ${errorMessage(e)}`;
    } finally {
      sending.value = false;
    }
  }

  async function remove(commentId: string): Promise<void> {
    try {
      await deleteComment(props.goalId, commentId);
    } catch (e) {
      error.value = `Couldn't delete: ${errorMessage(e)}`;
    }
  }
</script>
