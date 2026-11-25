<template>
  <fieldset :aria-describedby="error ? `${id}-error` : `${id}-hint`">
    <legend class="field-label">{{ label ?? 'Due' }}</legend>
    <div class="flex flex-wrap gap-2">
      <label v-for="p in PRECISIONS" :key="p.value" class="toggle-chip">
        <input
          :id="p.value === precision ? fieldId : undefined"
          type="radio"
          class="sr-only"
          :name="`${id}-precision`"
          :value="p.value"
          :checked="precision === p.value"
          @change="precision = p.value"
        />
        {{ p.label }}
      </label>
    </div>

    <div v-if="precision !== 'none'" class="mt-3 flex flex-wrap items-end gap-3">
      <div v-if="precision !== 'date'">
        <label :for="`${id}-year`" class="field-label">Year</label>
        <select :id="`${id}-year`" v-model="year" class="field-input w-28">
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
      <div v-if="precision === 'quarter'">
        <label :for="`${id}-quarter`" class="field-label">Quarter</label>
        <select :id="`${id}-quarter`" v-model="quarter" class="field-input w-24">
          <option v-for="q in 4" :key="q" :value="q">Q{{ q }}</option>
        </select>
      </div>
      <div v-if="precision === 'date'">
        <label :for="`${id}-date`" class="field-label">Day</label>
        <input
          :id="`${id}-date`"
          v-model="date"
          type="date"
          class="field-input w-44"
          :aria-invalid="!!error"
        />
      </div>
    </div>

    <p v-if="error" :id="`${id}-error`" class="field-error">{{ error }}</p>
    <p v-else :id="`${id}-hint`" class="field-hint">{{ hint }}</p>
  </fieldset>
</template>

<script setup lang="ts">
  import { computed, ref, useId, watch } from 'vue';
  import { storeToRefs } from 'pinia';
  import { useGoalsStore } from '@/stores/goals.store';
  import { dueLabel, parseDue, quarterDue, yearOptions, type DuePrecision } from '@/utils/due';

  defineProps<{
    label?: string;
    error?: string;
    /** Id for the selected precision option, so a form error can focus it. */
    fieldId?: string;
  }>();
  /** '2028', '2027-Q3', '2027-05-14' or null (YEAR-2). */
  const model = defineModel<string | null>({ required: true });

  const PRECISIONS: { value: DuePrecision | 'none'; label: string }[] = [
    { value: 'none', label: 'No due date' },
    { value: 'quarter', label: 'A quarter' },
    { value: 'date', label: 'A day' },
    { value: 'year', label: 'Some time in a year' },
  ];

  const id = useId();
  const { cycle } = storeToRefs(useGoalsStore());
  const initial = parseDue(model.value);
  const precision = ref<DuePrecision | 'none'>(initial?.precision ?? 'none');
  const year = ref(String(initial?.year ?? cycle.value));
  const quarter = ref(initial?.quarter ?? 1);
  const date = ref(initial?.precision === 'date' ? model.value! : '');
  const years = computed(() => yearOptions([year.value, cycle.value]));

  // Any change to the parts writes the stored value; an empty day means no date yet.
  watch([precision, year, quarter, date], () => {
    if (precision.value === 'none') model.value = null;
    else if (precision.value === 'year') model.value = year.value;
    else if (precision.value === 'quarter') model.value = quarterDue(year.value, quarter.value);
    else model.value = date.value || null;
  });

  const hint = computed(() => {
    if (!model.value) return 'On a roadmap, items with no due date get a column of their own.';
    if (precision.value === 'date') return `Due on ${dueLabel(model.value)}.`;
    return `Due by the end of ${dueLabel(model.value)}.`;
  });
</script>
