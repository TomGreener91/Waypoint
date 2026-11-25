<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    v-html="ICONS[name]"
  ></svg>
</template>

<script setup lang="ts">
  import { ICONS, type IconName } from '@/utils/icons';

  withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 16 });
</script>
