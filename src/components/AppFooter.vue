<template>
  <footer
    class="border-rule bg-background/95 text-content-muted sticky bottom-0 z-30 border-t text-xs backdrop-blur-sm"
  >
    <div
      class="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-[14px] py-2.5 sm:px-6"
    >
      <span class="font-mono">{{ brand.name }} v{{ currentVersion }}</span>

      <button
        v-if="updateAvailable && latestRelease"
        type="button"
        class="text-primary hover:bg-primary/10 rounded-control inline-flex items-center gap-1.5 px-2 py-1 font-medium transition-colors"
        @click="modalOpen = true"
      >
        <AppIcon name="arrow-up-circle" :size="14" />
        <span>Update available: v{{ latestRelease.version }}</span>
      </button>
    </div>

    <AppModal
      v-if="latestRelease"
      :open="modalOpen"
      title="New version available"
      :subtitle="`v${latestRelease.version} is out (running v${currentVersion})`"
      @close="modalOpen = false"
    >
      <div class="space-y-4 text-sm">
        <p class="text-content-muted">
          A newer release of Waypoint is available. Contact your repository owner or administrator
          if you would like this instance updated.
        </p>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
          <a
            :href="latestRelease.url"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-secondary inline-flex items-center gap-1.5"
          >
            <AppIcon name="external-link" :size="14" />
            <span>View release notes</span>
          </a>

          <button type="button" class="btn-primary" @click="onDismiss">
            Dismiss for v{{ latestRelease.version }}
          </button>
        </div>
      </div>
    </AppModal>
  </footer>
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  import { brand } from '@/branding';
  import AppIcon from '@/components/AppIcon.vue';
  import AppModal from '@/components/AppModal.vue';
  import { useAppUpdate } from '@/composables/useAppUpdate';

  const { currentVersion, latestRelease, updateAvailable, dismissUpdate } = useAppUpdate();
  const modalOpen = ref(false);

  const onDismiss = () => {
    dismissUpdate();
    modalOpen.value = false;
  };
</script>
