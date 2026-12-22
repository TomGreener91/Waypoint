<template>
  <dialog
    ref="dialog"
    class="modal"
    :class="{ 'is-wide': wide }"
    :aria-labelledby="titleId"
    @cancel.prevent="emit('close')"
    @click="onClick"
  >
    <header class="modal-head">
      <div class="min-w-0">
        <h2 :id="titleId" class="modal-title">{{ title }}</h2>
        <p v-if="subtitle" class="text-content-muted mt-0.5 text-sm">{{ subtitle }}</p>
      </div>
      <button type="button" class="btn-icon -me-2 -mt-1" aria-label="Close" @click="emit('close')">
        <AppIcon name="x" />
      </button>
    </header>
    <div class="modal-body">
      <slot v-if="open" />
    </div>
  </dialog>
</template>

<script setup lang="ts">
  import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    subtitle?: string;
    /** Room for longer editors (tasks, links, update form). */
    wide?: boolean;
  }>();
  const emit = defineEmits<{ close: [] }>();

  const dialog = ref<HTMLDialogElement | null>(null);
  const titleId = useId();

  // A native modal <dialog>: focus moves in and is trapped, Esc closes, and focus returns to
  // the button that opened it when it closes.
  watch(
    () => props.open,
    async (open) => {
      await nextTick();
      const el = dialog.value;
      if (!el) return;
      if (open && !el.open) {
        el.showModal();
        // Start in the first field rather than on the close button.
        el.querySelector<HTMLElement>(
          '.modal-body [autofocus], .modal-body :is(input, select, textarea)',
        )?.focus();
      } else if (!open && el.open) {
        el.close();
      }
    },
    { immediate: true },
  );

  /** A click on the backdrop (the dialog itself, outside the panel) closes it. */
  function onClick(event: MouseEvent): void {
    if (event.target === dialog.value) emit('close');
  }

  onBeforeUnmount(() => dialog.value?.open && dialog.value.close());
</script>
