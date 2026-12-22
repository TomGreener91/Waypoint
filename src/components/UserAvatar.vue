<template>
  <img
    v-if="user?.photoURL && !broken"
    :src="user.photoURL"
    :alt="decorative ? '' : user.name"
    :class="sizeClass"
    class="ring-background shrink-0 rounded-full object-cover"
    referrerpolicy="no-referrer"
    @error="broken = true"
  />
  <span
    v-else
    :class="[sizeClass, placeholder ? 'border-dashed' : 'bg-surface']"
    class="border-rule-strong text-content-muted inline-flex shrink-0 items-center justify-center rounded-full border font-mono text-[0.625rem] font-medium"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : (user?.name ?? 'Unknown user')"
    :aria-hidden="decorative ? 'true' : undefined"
    :title="decorative ? undefined : user?.name"
    >{{ placeholder ? '?' : initials }}</span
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
  const sizeClass = computed(() => (props.size === 'sm' ? 'h-6 w-6' : 'h-8 w-8 text-xs'));
  // The seed's placeholder owner reads as an empty seat rather than a person.
  const placeholder = computed(() => props.user?.email.startsWith('unassigned@') ?? false);
  const initials = computed(() =>
    (props.user?.name ?? '?')
      .split(/[\s.@]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join(''),
  );
</script>
