<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>
          Progress <span class="text-content-muted font-normal">{{ cycle }}</span>
        </h1>
        <p class="page-lede">
          Quarterly burndown, ownership across {{ current?.name ?? 'this discipline' }}, and open
          work needing focus.
        </p>
      </div>
    </header>

    <p v-if="error" class="alert-error mb-4" role="alert">Couldn't load goals: {{ error }}</p>
    <div v-if="!loaded" class="text-content-muted" aria-busy="true">Loading…</div>
    <p v-else-if="!live.length" class="empty-state">
      No active goals in {{ current?.name ?? 'this discipline' }} for {{ cycle }} yet.
    </p>

    <div v-else class="space-y-12">
      <!-- Summary strip -->
      <dl class="border-rule grid grid-cols-2 gap-4 border-y py-5 sm:grid-cols-4">
        <div>
          <dt class="text-content-muted font-mono text-[0.6875rem] tracking-wide uppercase">
            Overall progress
          </dt>
          <dd class="font-display mt-1 text-2xl">{{ overallPct }}%</dd>
        </div>
        <div>
          <dt class="text-content-muted font-mono text-[0.6875rem] tracking-wide uppercase">
            Actions &amp; KRs
          </dt>
          <dd class="font-display mt-1 text-2xl">
            {{ doneWork
            }}<span class="text-content-muted text-base font-normal"> / {{ work.length }}</span>
          </dd>
        </div>
        <div>
          <dt class="text-content-muted font-mono text-[0.6875rem] tracking-wide uppercase">
            Tasks done
          </dt>
          <dd class="font-display mt-1 text-2xl">
            {{ doneTasks
            }}<span class="text-content-muted text-base font-normal"> / {{ totalTasks }}</span>
          </dd>
        </div>
        <div>
          <dt class="text-content-muted font-mono text-[0.6875rem] tracking-wide uppercase">
            Effort remaining
          </dt>
          <dd class="font-display mt-1 text-2xl">
            {{ remainingEffort }}<span class="text-content-muted text-base font-normal">d</span>
          </dd>
        </div>
      </dl>

      <!-- Status breakdown -->
      <section aria-labelledby="status-breakdown-heading">
        <h2 id="status-breakdown-heading" class="section-title">Status breakdown</h2>
        <dl class="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div class="border-rule bg-surface rounded-control border px-3 py-2.5">
            <dt class="text-danger font-mono text-[0.6875rem] uppercase">Blocked</dt>
            <dd class="font-display mt-1 text-xl">{{ statusCounts.blocked }}</dd>
          </div>
          <div class="border-rule bg-surface rounded-control border px-3 py-2.5">
            <dt class="text-danger font-mono text-[0.6875rem] uppercase">Off track / Behind</dt>
            <dd class="font-display mt-1 text-xl">{{ statusCounts.off_track }}</dd>
          </div>
          <div class="border-rule bg-surface rounded-control border px-3 py-2.5">
            <dt class="text-warning font-mono text-[0.6875rem] uppercase">At risk</dt>
            <dd class="font-display mt-1 text-xl">{{ statusCounts.at_risk }}</dd>
          </div>
          <div class="border-rule bg-surface rounded-control border px-3 py-2.5">
            <dt class="text-success font-mono text-[0.6875rem] uppercase">On track</dt>
            <dd class="font-display mt-1 text-xl">{{ statusCounts.on_track }}</dd>
          </div>
          <div class="border-rule bg-surface rounded-control border px-3 py-2.5">
            <dt class="text-info font-mono text-[0.6875rem] uppercase">Done</dt>
            <dd class="font-display mt-1 text-xl">{{ statusCounts.done }}</dd>
          </div>
        </dl>
      </section>

      <!-- Quarterly burndown -->
      <section aria-labelledby="burndown-heading">
        <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="burndown-heading" class="section-title mb-0">Quarterly burndown</h2>
          <p class="text-content-muted font-mono text-xs">
            Dashed: ideal pace · Solid: remaining open items
          </p>
        </div>
        <div class="border-rule bg-surface rounded-control border p-4">
          <svg
            :viewBox="`0 0 ${CHART_W} ${CHART_H}`"
            class="h-44 w-full"
            role="img"
            :aria-label="`Quarterly burndown for ${cycle}: ${work.length - doneWork} of ${work.length} items remaining`"
          >
            <line
              v-for="tick in 4"
              :key="tick"
              :x1="PAD_X"
              :x2="CHART_W - PAD_X"
              :y1="PAD_Y + ((CHART_H - PAD_Y * 2) * (tick - 1)) / 3"
              :y2="PAD_Y + ((CHART_H - PAD_Y * 2) * (tick - 1)) / 3"
              class="stroke-rule"
              stroke-width="1"
            />
            <polyline
              :points="idealPoints"
              fill="none"
              class="stroke-content-muted"
              stroke-width="1.5"
              stroke-dasharray="4 4"
            />
            <polyline
              :points="actualPoints"
              fill="none"
              class="stroke-primary"
              stroke-width="2.5"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
            <g v-for="(pt, i) in chartPoints" :key="pt.label">
              <circle :cx="pt.x" :cy="pt.y" r="4" class="fill-primary" />
              <text
                :x="pt.x"
                :y="CHART_H - 6"
                text-anchor="middle"
                class="fill-content-muted font-mono text-[10px]"
              >
                {{ pt.label }}
              </text>
              <text
                v-if="i > 0"
                :x="pt.x"
                :y="pt.y - 9"
                text-anchor="middle"
                class="fill-content font-mono text-[10px]"
              >
                {{ pt.remaining }}
              </text>
            </g>
          </svg>

          <div class="border-rule mt-4 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
            <div v-for="q in quarters" :key="q.key" class="text-sm">
              <div class="font-mono text-xs font-medium">{{ q.label }}</div>
              <div class="text-content-muted mt-1 text-xs">
                {{ q.done }} / {{ q.total }} done · {{ q.effort }}d
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Key results & measures -->
      <section aria-labelledby="krs-heading">
        <h2 id="krs-heading" class="section-title">
          Key results <span class="code">{{ keyResults.length }}</span>
        </h2>
        <div class="border-rule overflow-x-auto border-y">
          <table class="w-full text-start text-sm">
            <thead>
              <tr
                class="border-rule text-content-muted border-b font-mono text-[0.6875rem] uppercase"
              >
                <th class="py-2.5 pe-3 text-start font-medium">Key result</th>
                <th class="px-3 py-2.5 text-start font-medium">Measure</th>
                <th class="px-3 py-2.5 text-start font-medium">Unit</th>
                <th class="px-3 py-2.5 text-end font-medium">Baseline</th>
                <th class="px-3 py-2.5 text-end font-medium">Current</th>
                <th class="py-2.5 ps-3 text-end font-medium">Target</th>
              </tr>
            </thead>
            <tbody class="divide-rule divide-y">
              <tr v-for="kr in keyResults" :key="kr.id">
                <td class="py-2.5 pe-3">
                  <RouterLink
                    :to="{ name: 'goal', params: { id: kr.id } }"
                    class="group flex items-baseline gap-2"
                  >
                    <span v-if="kr.code" class="code shrink-0 text-xs">{{ kr.code }}</span>
                    <span class="text-content group-hover:underline">{{ kr.title }}</span>
                  </RouterLink>
                </td>
                <td class="text-content-muted px-3 py-2.5 text-xs">
                  {{ kr.criteria || '—' }}
                </td>
                <td class="code text-content-muted px-3 py-2.5 text-xs">
                  {{ kr.metric ? kr.metric.unit : '—' }}
                </td>
                <td class="code px-3 py-2.5 text-end">
                  {{ kr.metric ? kr.metric.baseline : '—' }}
                </td>
                <td class="code px-3 py-2.5 text-end">
                  {{ kr.metric ? kr.metric.current : '—' }}
                </td>
                <td class="code py-2.5 ps-3 text-end">
                  {{ kr.metric ? kr.metric.target : '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Assignment & Unassigned -->
      <section aria-labelledby="assignment-heading">
        <h2 id="assignment-heading" class="section-title">
          Assignment <span class="code">{{ byOwner.length }}</span>
        </h2>
        <div class="border-rule overflow-x-auto border-y">
          <table class="w-full text-start text-sm">
            <thead>
              <tr
                class="border-rule text-content-muted border-b font-mono text-[0.6875rem] uppercase"
              >
                <th class="py-2.5 pe-4 text-start font-medium">Owner</th>
                <th class="px-3 py-2.5 text-end font-medium">Assigned</th>
                <th class="px-3 py-2.5 text-end font-medium">Done</th>
                <th class="px-3 py-2.5 text-end font-medium">Tasks</th>
                <th class="py-2.5 ps-3 text-end font-medium">Overdue updates</th>
              </tr>
            </thead>
            <tbody class="divide-rule divide-y">
              <tr v-for="row in byOwner" :key="row.key" :class="{ 'bg-warning/5': row.unassigned }">
                <td class="py-2.5 pe-4 font-medium">
                  <span v-if="row.unassigned" class="text-warning">Unassigned</span>
                  <span v-else>{{ row.name }}</span>
                </td>
                <td class="code px-3 py-2.5 text-end">{{ row.total }}</td>
                <td class="code px-3 py-2.5 text-end">{{ row.done }}</td>
                <td class="code px-3 py-2.5 text-end">
                  {{ row.tasksDone }} / {{ row.tasksTotal }}
                </td>
                <td class="code py-2.5 ps-3 text-end">
                  <span :class="{ 'text-warning': row.overdue > 0 }">{{ row.overdue }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Outstanding work -->
      <section aria-labelledby="outstanding-heading">
        <h2 id="outstanding-heading" class="section-title">
          Outstanding &amp; behind schedule <span class="code">{{ outstanding.length }}</span>
        </h2>
        <p v-if="!outstanding.length" class="empty-state">
          Nothing flagged as behind schedule right now.
        </p>
        <ul v-else class="border-rule border-t">
          <GoalListItem
            v-for="g in outstanding"
            :key="g.id"
            :goal="g"
            :owner-names="g.ownerIds.map((id) => usersById.get(id)?.name ?? 'Unknown').join(', ')"
          />
        </ul>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, onMounted } from 'vue';
  import { storeToRefs } from 'pinia';
  import GoalListItem from '@/components/goal/GoalListItem.vue';
  import { useDisciplinesStore } from '@/stores/disciplines.store';
  import { useGoalsStore } from '@/stores/goals.store';
  import { useUsersStore } from '@/stores/users.store';
  import type { Goal } from '@/types/goal';
  import { daysOverdue } from '@/utils/dates';
  import { compareDue, dueBucket } from '@/utils/due';
  import { scheduleHealth } from '@/utils/health';
  import { compareGoals } from '@/utils/hierarchy';

  const goalsStore = useGoalsStore();
  const { goals, cycle, loaded, error } = storeToRefs(goalsStore);
  const disciplinesStore = useDisciplinesStore();
  const { current } = storeToRefs(disciplinesStore);
  const { byId: usersById } = storeToRefs(useUsersStore());
  onMounted(() => goalsStore.start());

  const live = computed(() =>
    goals.value.filter((g) => disciplinesStore.shows(g) && g.status !== 'cancelled'),
  );
  const pillars = computed(() => live.value.filter((g) => g.kind === 'pillar'));
  const work = computed(() =>
    live.value.filter((g) => g.kind === 'key_result' || g.kind === 'action'),
  );
  const doneWork = computed(() => work.value.filter((g) => g.status === 'done').length);

  const keyResults = computed(() =>
    live.value.filter((g) => g.kind === 'key_result').sort(compareGoals),
  );

  const statusCounts = computed(() => {
    const counts = { blocked: 0, off_track: 0, at_risk: 0, on_track: 0, done: 0 };
    for (const g of work.value) {
      const effective =
        g.rolledUpStatus === 'on_track'
          ? (scheduleHealth(g)?.status ?? 'on_track')
          : g.rolledUpStatus;
      if (effective in counts) counts[effective as keyof typeof counts] += 1;
    }
    return counts;
  });

  const overallPct = computed(() => {
    const vals = pillars.value.map((p) => p.progress).filter((v): v is number => v !== null);
    if (!vals.length) return 0;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  });

  const totalTasks = computed(() => live.value.reduce((n, g) => n + g.tasks.length, 0));
  const doneTasks = computed(() =>
    live.value.reduce((n, g) => n + g.tasks.filter((t) => t.done).length, 0),
  );
  const remainingEffort = computed(() =>
    work.value.filter((g) => g.status !== 'done').reduce((n, g) => n + (g.effortDays ?? 0), 0),
  );

  const quarters = computed(() =>
    (['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => {
      const items = work.value.filter((g) => dueBucket(g.due, cycle.value) === q);
      const done = items.filter((g) => g.status === 'done').length;
      const effort = items.reduce((n, g) => n + (g.effortDays ?? 0), 0);
      return { key: q, label: `${q} ${cycle.value}`, total: items.length, done, effort };
    }),
  );

  const CHART_W = 560;
  const CHART_H = 160;
  const PAD_X = 36;
  const PAD_Y = 24;

  const chartPoints = computed(() => {
    const total = work.value.length || 1;
    const pts: { label: string; remaining: number; x: number; y: number }[] = [];
    let rem = work.value.length;
    const xAt = (i: number) => PAD_X + ((CHART_W - PAD_X * 2) * i) / 4;
    const yAt = (v: number) => PAD_Y + (CHART_H - PAD_Y * 2) * (1 - v / total);
    pts.push({ label: 'Start', remaining: rem, x: xAt(0), y: yAt(rem) });
    quarters.value.forEach((q, idx) => {
      rem = Math.max(0, rem - q.done);
      pts.push({ label: q.key, remaining: rem, x: xAt(idx + 1), y: yAt(rem) });
    });
    return pts;
  });

  const actualPoints = computed(() => chartPoints.value.map((p) => `${p.x},${p.y}`).join(' '));
  const idealPoints = computed(() => {
    const first = chartPoints.value[0];
    const last = chartPoints.value[chartPoints.value.length - 1];
    if (!first || !last) return '';
    return `${first.x},${first.y} ${last.x},${CHART_H - PAD_Y}`;
  });

  const isPlaceholder = (uid: string) => {
    const u = usersById.value.get(uid);
    return !u || u.email.startsWith('unassigned@');
  };

  const byOwner = computed(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        unassigned: boolean;
        total: number;
        done: number;
        tasksTotal: number;
        tasksDone: number;
        overdue: number;
      }
    >();
    const add = (key: string, name: string, unassigned: boolean, g: Goal) => {
      const cur = map.get(key) ?? {
        key,
        name,
        unassigned,
        total: 0,
        done: 0,
        tasksTotal: 0,
        tasksDone: 0,
        overdue: 0,
      };
      cur.total += 1;
      if (g.status === 'done') cur.done += 1;
      cur.tasksTotal += g.tasks.length;
      cur.tasksDone += g.tasks.filter((t) => t.done).length;
      if (daysOverdue(g) > 0) cur.overdue += 1;
      map.set(key, cur);
    };

    for (const g of work.value) {
      const real = g.ownerIds.filter((id) => !isPlaceholder(id));
      if (!real.length) {
        add('unassigned', 'Unassigned', true, g);
      } else {
        for (const id of real) {
          add(id, usersById.value.get(id)?.name ?? 'Unknown', false, g);
        }
      }
    }
    return [...map.values()].sort(
      (a, b) => Number(b.unassigned) - Number(a.unassigned) || b.total - a.total,
    );
  });

  const outstanding = computed(() =>
    work.value
      .filter((g) => g.status !== 'done' && (scheduleHealth(g) !== null || daysOverdue(g) > 0))
      .sort((a, b) => compareDue(a.due, b.due)),
  );
</script>
