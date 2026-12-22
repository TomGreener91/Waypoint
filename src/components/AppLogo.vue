<template>
  <img v-if="brand.icon" :src="brand.icon" :width="size" :height="size" alt="" aria-hidden="true" />
  <!-- A short route through three waypoints to a marker: the product in one glyph. -->
  <svg
    v-else
    xmlns="http://www.w3.org/2000/svg"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M3.5 19.5 9 13.5l5 2.5 5.5-9"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-dasharray="0.1 3.2"
    />
    <circle cx="3.5" cy="19.5" r="2" fill="currentColor" />
    <circle cx="9" cy="13.5" r="2" fill="currentColor" />
    <circle cx="14" cy="16" r="2" fill="currentColor" />
    <rect
      x="16.3"
      y="3.8"
      width="6.4"
      height="6.4"
      rx="0.8"
      transform="rotate(45 19.5 7)"
      class="fill-primary"
    />
  </svg>
</template>

<script setup lang="ts">
  import { brand } from '@/branding';
  withDefaults(defineProps<{ size?: number }>(), { size: 24 });
</script>
