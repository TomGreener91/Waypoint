/**
 * Exports a cycle in the seed YAML format (NFR-6), so it round-trips with seed.ts:
 *   npm run export -- 2027 [out.yaml]
 * Writes to stdout without a file. Targets the emulators unless FIREBASE_PROJECT is set.
 * Status and history aren't part of the seed format; they stay in Firestore.
 */
import { writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
import type { Goal, Roadmap } from '../src/types/goal';
import { compareGoals, compareTitles, defaultCadence } from '../src/utils/hierarchy';
import { logger } from '../src/utils/logger';
import { initAdmin } from './lib/admin';

const [cycle, outFile] = process.argv.slice(2);
if (!cycle) {
  logger.error('Usage: npm run export -- <cycle> [out.yaml]');
  process.exit(1);
}

const { db, projectId } = initAdmin();
const goals = (await db.collection('goals').where('cycle', '==', cycle).get()).docs.map((d) => ({
  ...(d.data() as Omit<Goal, 'id'>),
  id: d.id,
}));
// Roadmaps span years: those started this year, plus any this year's items sit on.
const onRoadmaps = new Set(goals.map((g) => g.roadmapId).filter(Boolean));
const roadmaps = (await db.collection('roadmaps').get()).docs
  .map((d) => ({ ...(d.data() as Omit<Roadmap, 'id'>), id: d.id }))
  .filter((r) => r.cycle === cycle || onRoadmaps.has(r.id));
const emailByUid = new Map(
  (await db.collection('users').get()).docs.map((d) => [d.id, d.get('email') as string]),
);
const email = (uid: string) => emailByUid.get(uid) ?? `unknown-user-${uid}`;
const roadmapSlug = new Map(roadmaps.map((r) => [r.id, r.slug]));
const slugById = new Map(goals.map((g) => [g.id, g.slug]));
const disciplines = (await db.collection('disciplines').get()).docs
  .map((d) => ({ id: d.id, ...(d.data() as { name: string; short: string; order: number }) }))
  .sort((a, b) => a.order - b.order)
  .map(({ id, name, short }) => ({ id, name, short }));

const byParent = new Map<string | null, Goal[]>();
for (const g of goals) byParent.set(g.parentId, [...(byParent.get(g.parentId) ?? []), g]);

// Same field names and nesting as seed/strategy-2027.yaml; empty optional fields are left out.
function toSeed(g: Goal): Record<string, unknown> {
  const children = (byParent.get(g.id) ?? []).sort(compareGoals);
  const roadmap = g.roadmapId ? roadmapSlug.get(g.roadmapId) : undefined;
  const related = (g.relatedIds ?? []).map((id) => slugById.get(id)).filter(Boolean);
  return {
    slug: g.slug,
    kind: g.kind,
    ...(g.kind === 'pillar' && g.discipline && { discipline: g.discipline }),
    ...(g.type && { type: g.type }),
    title: g.title,
    ...(g.criteria && { criteria: g.criteria }),
    ...(g.description && { description: g.description }),
    owners: g.ownerIds.map(email),
    ...(g.contributorIds.length && { contributors: g.contributorIds.map(email) }),
    teams: g.teams,
    ...(g.due && { due: g.due }),
    ...(g.effortDays !== null && { effortDays: g.effortDays }),
    ...(g.tags.length && { tags: g.tags }),
    ...(g.cadence !== defaultCadence(g.kind, g.type) && { cadence: g.cadence }),
    ...(g.metric && { metric: g.metric }),
    ...(g.links.length && { links: g.links }),
    ...(g.tasks.length && {
      tasks: g.tasks.map((t) => ({
        title: t.title,
        ...(t.due && { due: t.due }),
        ...(t.done && { done: true }),
      })),
    }),
    ...(roadmap && { roadmap }),
    ...(related.length && { related }),
    ...(children.length && { children: children.map(toSeed) }),
  };
}

const roots = (byParent.get(null) ?? []).sort(compareGoals);
const yaml =
  `# Exported from ${projectId} on ${new Date().toISOString()}. Re-import with npm run seed.\n` +
  stringify(
    {
      cycle,
      disciplines,
      roadmaps: roadmaps
        .sort((a, b) => compareTitles(a.title, b.title))
        .map((r) => ({
          slug: r.slug,
          discipline: r.discipline,
          title: r.title,
          ...(r.description && { description: r.description }),
          owners: r.ownerIds.map(email),
        })),
      goals: roots.map(toSeed),
    },
    { lineWidth: 0 },
  );

if (outFile) {
  writeFileSync(outFile, yaml);
  logger.info(
    `export: ${goals.length} goals and ${roadmaps.length} roadmaps from ${cycle} written to ${outFile}`,
  );
} else {
  process.stdout.write(yaml);
}
