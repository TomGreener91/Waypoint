<template>
  <div ref="root" class="relative">
    <div v-if="selectedUsers.length" class="mb-2 flex flex-wrap gap-1.5">
      <span
        v-for="u in selectedUsers"
        :key="u.uid"
        class="border-rule-strong bg-surface inline-flex items-center gap-1.5 rounded-full border py-0.5 ps-1 pe-2 text-xs"
      >
        <UserAvatar :user="u" size="sm" decorative />
        <span class="font-medium">{{ u.name }}</span>
        <button
          type="button"
          class="text-ink-3 hover:text-content rounded-full p-0.5"
          :aria-label="`Remove ${u.name}`"
          @click="remove(u.uid)"
        >
          <AppIcon name="x" :size="12" />
        </button>
      </span>
    </div>

    <div ref="inputWrap" class="relative">
      <AppIcon
        name="search"
        :size="15"
        class="text-ink-3 pointer-events-none absolute start-3 top-1/2 -translate-y-1/2"
      />
      <input
        :id="inputId"
        v-model="query"
        type="text"
        role="combobox"
        class="field-input ps-8"
        :placeholder="placeholderText"
        :aria-expanded="open"
        :aria-controls="listboxId"
        :aria-activedescendant="activeId"
        :aria-invalid="ariaInvalid"
        :aria-describedby="ariaDescribedby"
        autocomplete="off"
        @focus="openList"
        @input="onInput"
        @keydown="onKeydown"
      />
    </div>

    <ul
      v-if="open"
      :id="listboxId"
      role="listbox"
      :aria-multiselectable="multiple || undefined"
      :style="dropdownStyle"
      class="border-rule-strong bg-background fixed z-50 overflow-y-auto rounded-md border py-1 shadow-lg"
    >
      <li v-if="filtered.length === 0" class="text-ink-3 px-3 py-2 text-sm">No matching people.</li>
      <li
        v-for="(u, i) in filtered"
        :id="`${listboxId}-opt-${i}`"
        :key="u.uid"
        role="option"
        :aria-selected="isSelected(u.uid)"
        class="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-sm"
        :class="i === activeIndex ? 'bg-surface' : 'hover:bg-surface'"
        @mousedown.prevent="select(u.uid)"
      >
        <span class="flex min-w-0 items-center gap-2">
          <UserAvatar :user="u" size="sm" decorative />
          <span class="truncate font-medium">{{ u.name }}</span>
          <span v-if="u.email" class="text-ink-3 truncate text-xs">{{ u.email }}</span>
        </span>
        <AppIcon v-if="isSelected(u.uid)" name="check" :size="14" class="text-primary shrink-0" />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
  import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    useId,
    type CSSProperties,
  } from 'vue';
  import AppIcon from '@/components/AppIcon.vue';
  import UserAvatar from '@/components/UserAvatar.vue';
  import type { UserProfile } from '@/types/goal';

  const props = withDefaults(
    defineProps<{
      users: UserProfile[];
      modelValue: string[];
      multiple?: boolean;
      excludedIds?: string[];
      inputId?: string;
      placeholder?: string;
      ariaInvalid?: boolean;
      ariaDescribedby?: string;
    }>(),
    {
      multiple: false,
      excludedIds: () => [],
      inputId: undefined,
      placeholder: undefined,
      ariaInvalid: false,
      ariaDescribedby: undefined,
    },
  );

  const emit = defineEmits<{
    'update:modelValue': [ids: string[]];
  }>();

  const listboxId = useId();
  const root = ref<HTMLElement | null>(null);
  const inputWrap = ref<HTMLElement | null>(null);
  const query = ref('');
  const open = ref(false);
  const activeIndex = ref(0);
  const dropdownStyle = ref<CSSProperties>({});

  const placeholderText = computed(
    () =>
      props.placeholder ??
      (props.multiple ? 'Search to add contributors…' : 'Search to pick or change owner…'),
  );

  const usersById = computed(() => new Map(props.users.map((u) => [u.uid, u])));
  const selectedUsers = computed(
    () => props.modelValue.map((id) => usersById.value.get(id)).filter(Boolean) as UserProfile[],
  );

  const filtered = computed(() => {
    const q = query.value.trim().toLowerCase();
    const excluded = new Set(props.excludedIds);
    return props.users.filter((u) => {
      if (excluded.has(u.uid)) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || (u.email?.toLowerCase().includes(q) ?? false);
    });
  });

  const activeId = computed(() =>
    open.value && filtered.value[activeIndex.value]
      ? `${listboxId}-opt-${activeIndex.value}`
      : undefined,
  );

  const isSelected = (uid: string) => props.modelValue.includes(uid);

  function updatePosition(): void {
    const el = inputWrap.value;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = spaceBelow < 200 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(224, Math.max(120, openAbove ? spaceAbove : spaceBelow));

    dropdownStyle.value = {
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      maxHeight: `${maxHeight}px`,
      ...(openAbove
        ? { bottom: `${window.innerHeight - rect.top + 4}px`, top: 'auto' }
        : { top: `${rect.bottom + 4}px`, bottom: 'auto' }),
    };
  }

  function openList(): void {
    open.value = true;
    activeIndex.value = 0;
    void nextTick(updatePosition);
  }

  function onInput(): void {
    open.value = true;
    activeIndex.value = 0;
    void nextTick(updatePosition);
  }

  function select(uid: string): void {
    if (props.multiple) {
      const next = isSelected(uid)
        ? props.modelValue.filter((id) => id !== uid)
        : [...props.modelValue, uid];
      emit('update:modelValue', next);
      query.value = '';
      void nextTick(updatePosition);
    } else {
      emit('update:modelValue', [uid]);
      query.value = '';
      open.value = false;
    }
  }

  function remove(uid: string): void {
    emit(
      'update:modelValue',
      props.modelValue.filter((id) => id !== uid),
    );
    if (open.value) void nextTick(updatePosition);
  }

  function onKeydown(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open.value) openList();
      else if (filtered.value.length)
        activeIndex.value = (activeIndex.value + 1) % filtered.value.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open.value && filtered.value.length) {
        activeIndex.value = (activeIndex.value - 1 + filtered.value.length) % filtered.value.length;
      }
    } else if (e.key === 'Enter' && open.value) {
      const target = filtered.value[activeIndex.value];
      if (target) {
        e.preventDefault();
        select(target.uid);
      }
    } else if (e.key === 'Escape' && open.value) {
      e.preventDefault();
      open.value = false;
    }
  }

  function onDocMouseDown(e: MouseEvent): void {
    if (root.value && !root.value.contains(e.target as Node)) open.value = false;
  }

  function onViewportChange(): void {
    if (open.value) updatePosition();
  }

  onMounted(() => {
    document.addEventListener('mousedown', onDocMouseDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
  });

  onBeforeUnmount(() => {
    document.removeEventListener('mousedown', onDocMouseDown);
    window.removeEventListener('resize', onViewportChange);
    window.removeEventListener('scroll', onViewportChange, true);
  });
</script>
