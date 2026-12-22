<template>
  <div class="relative">
    <button
      type="button"
      class="hover:bg-content/5 rounded-control flex items-center gap-2 p-1 text-sm motion-safe:transition-colors"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-label="`Account menu for ${profile?.name ?? 'user'}`"
      :title="profile?.email ? `Signed in as ${profile.email}` : 'Account menu'"
      @click="open = !open"
    >
      <UserAvatar :user="profile" size="sm" decorative />
    </button>

    <template v-if="open">
      <div class="fixed inset-0 z-40" aria-hidden="true" @click="open = false" />
      <div
        role="menu"
        aria-label="Account"
        class="border-rule bg-surface absolute end-0 z-50 mt-2 w-56 overflow-hidden rounded-md border py-1 shadow-xl"
      >
        <div class="border-rule border-b px-3.5 py-2.5 text-start">
          <div class="flex items-center justify-between gap-2">
            <p
              class="text-content-muted font-mono text-[0.6875rem] font-medium tracking-wider uppercase"
            >
              Account
            </p>
            <span
              class="rounded-tag px-1.5 py-0.5 font-mono text-[0.625rem] font-medium tracking-wide uppercase"
              :class="
                isAdmin
                  ? 'bg-primary-wash text-primary-ink'
                  : 'border-rule bg-background text-content-muted border'
              "
            >
              {{ isAdmin ? 'Admin' : 'Member' }}
            </span>
          </div>
          <p v-if="profile?.name" class="text-content mt-1 truncate text-sm font-medium">
            {{ profile.name }}
          </p>
          <p v-if="profile?.email" class="text-content-muted truncate text-xs">
            {{ profile.email }}
          </p>
        </div>

        <RouterLink
          to="/profile"
          role="menuitem"
          class="text-content hover:bg-content/5 flex w-full items-center gap-2 px-3.5 py-2 text-start text-sm motion-safe:transition-colors"
          @click="open = false"
        >
          <AppIcon name="user" :size="15" />
          <span>Your profile</span>
        </RouterLink>

        <RouterLink
          v-if="isAdmin"
          to="/admin"
          role="menuitem"
          class="text-primary-ink hover:bg-primary-wash/60 flex w-full items-center gap-2 px-3.5 py-2 text-start text-sm font-medium motion-safe:transition-colors"
          @click="open = false"
        >
          <AppIcon name="shield" :size="15" />
          <span>Admin panel</span>
        </RouterLink>

        <div class="border-rule my-1 border-t" />

        <button
          type="button"
          role="menuitem"
          class="text-danger hover:bg-danger/10 flex w-full items-center gap-2 px-3.5 py-2 text-start text-sm motion-safe:transition-colors"
          @click="onSignOut"
        >
          <AppIcon name="log-out" :size="15" />
          <span>Sign out</span>
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useRoute } from 'vue-router';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import type { UserProfile } from '@/types/goal';

  defineProps<{
    profile: UserProfile | null;
    isAdmin: boolean;
  }>();

  const emit = defineEmits<{ 'sign-out': [] }>();

  const open = ref(false);
  const route = useRoute();

  watch(
    () => route.fullPath,
    () => {
      open.value = false;
    },
  );

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && open.value) {
      open.value = false;
    }
  }

  function onSignOut(): void {
    open.value = false;
    emit('sign-out');
  }

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>
