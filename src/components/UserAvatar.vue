<template>
  <img
    v-if="user?.photoURL && !broken"
    :src="user.photoURL"
    :alt="decorative ? '' : user.name"
    :class="sizeClass"
    class="shrink-0 rounded-full object-cover"
    referrerpolicy="no-referrer"
    @error="broken = true"
  />
  <span
    v-else
    :class="sizeClass"
    class="bg-primary/15 text-primary inline-flex shrink-0 items-center justify-center rounded-full text-xs font-semibold"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : (user?.name ?? 'Unknown user')"
    :aria-hidden="decorative ? 'true' : undefined"
    >{{ initials }}</span
  >
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import type { UserProfile } from '@/types/goal';

  const props = withDefaults(
    defineProps<{
      user: UserProfile | undefined | null;
      size?: 'sm' | 'md';
      decorative?: boolean;
    }>(),
    { size: 'sm', decorative: false },
  );

  const broken = ref(false);
  const sizeClass = computed(() => (props.size === 'sm' ? 'h-6 w-6' : 'h-8 w-8'));
  const initials = computed(() =>
    (props.user?.name ?? '?')
      .split(/[\s.@]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join(''),
  );
</script>
