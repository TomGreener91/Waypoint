<template>
  <fieldset>
    <legend class="field-label">Links</legend>
    <p class="muted mb-2">Jira epics, GitHub repos or PRs, and docs.</p>
    <p v-if="errors.links" class="field-error mb-2">{{ errors.links }}</p>
    <ul class="space-y-3">
      <li
        v-for="(link, i) in links"
        :key="i"
        class="grid grid-cols-1 gap-2 rounded-lg border border-black/10 p-3 sm:grid-cols-[8rem_1fr_2fr_auto] dark:border-white/10"
      >
        <div>
          <label :for="`link-type-${i}`" class="sr-only">Link {{ i + 1 }} type</label>
          <select :id="`link-type-${i}`" v-model="link.type" class="field-input">
            <option value="jira">Jira</option>
            <option value="github">GitHub</option>
            <option value="doc">Doc</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label :for="`link-label-${i}`" class="sr-only">Link {{ i + 1 }} label</label>
          <input
            :id="`link-label-${i}`"
            v-model="link.label"
            class="field-input"
            placeholder="Label, e.g. DEV-123"
            :aria-invalid="!!errors[`link-label-${i}`]"
            :aria-describedby="errors[`link-label-${i}`] ? `link-label-${i}-error` : undefined"
          />
          <p v-if="errors[`link-label-${i}`]" :id="`link-label-${i}-error`" class="field-error">
            {{ errors[`link-label-${i}`] }}
          </p>
        </div>
        <div>
          <label :for="`link-url-${i}`" class="sr-only">Link {{ i + 1 }} URL</label>
          <input
            :id="`link-url-${i}`"
            v-model="link.url"
            type="url"
            class="field-input"
            placeholder="https://…"
            :aria-invalid="!!errors[`link-url-${i}`]"
            :aria-describedby="errors[`link-url-${i}`] ? `link-url-${i}-error` : undefined"
          />
          <p v-if="errors[`link-url-${i}`]" :id="`link-url-${i}-error`" class="field-error">
            {{ errors[`link-url-${i}`] }}
          </p>
        </div>
        <button
          type="button"
          class="btn-quiet self-start"
          :aria-label="`Remove link ${i + 1}`"
          @click="links.splice(i, 1)"
        >
          <AppIcon name="x" />
        </button>
      </li>
    </ul>
    <button
      type="button"
      class="btn-quiet mt-3"
      @click="links.push({ type: 'jira', label: '', url: '' })"
    >
      <AppIcon name="plus" /> Add link
    </button>
  </fieldset>
</template>

<script setup lang="ts">
  import AppIcon from '@/components/AppIcon.vue';
  import type { GoalLink } from '@/types/goal';

  defineProps<{ errors: Record<string, string> }>();
  const links = defineModel<GoalLink[]>({ required: true });
</script>
