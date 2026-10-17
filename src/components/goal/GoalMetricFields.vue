<template>
  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label for="metric-unit" class="field-label">Unit</label>
        <input
          id="metric-unit"
          v-model="metric.unit"
          class="field-input"
          placeholder="%, ms, count, score"
          :aria-invalid="!!errors['metric-unit']"
        />
        <p v-if="errors['metric-unit']" class="field-error">{{ errors['metric-unit'] }}</p>
      </div>
      <div>
        <label for="metric-direction" class="field-label">Better when it goes</label>
        <select id="metric-direction" v-model="metric.direction" class="field-input">
          <option value="increase">Up</option>
          <option value="decrease">Down</option>
        </select>
      </div>
    </div>
    <div class="grid gap-4 sm:grid-cols-3">
      <div v-for="field in FIELDS" :key="field.key">
        <label :for="`metric-${field.key}`" class="field-label">{{ field.label }}</label>
        <input
          :id="`metric-${field.key}`"
          v-model="metric[field.key]"
          class="field-input tabular-nums"
          inputmode="decimal"
          :aria-invalid="!!errors[`metric-${field.key}`]"
        />
        <p v-if="errors[`metric-${field.key}`]" class="field-error">
          {{ errors[`metric-${field.key}`] }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  defineProps<{ errors: Record<string, string> }>();
  const metric = defineModel<{
    unit: string;
    direction: 'increase' | 'decrease';
    baseline: string;
    target: string;
    current: string;
  }>({ required: true });

  const FIELDS = [
    { key: 'baseline', label: 'Baseline' },
    { key: 'target', label: 'Target' },
    { key: 'current', label: 'Current' },
  ] as const;
</script>
