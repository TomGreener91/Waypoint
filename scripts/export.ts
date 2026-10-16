/**
 * Exports a cycle in the seed YAML format (NFR-6), so it round-trips with seed.ts:
 *   npm run export -- 2027 [out.yaml]
 * Writes to stdout without a file. Targets the emulators unless FIREBASE_PROJECT is set.
 * Status and history aren't part of the seed format; they stay in Firestore.
 */
import { writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
import type { Goal } from '../src/types/goal';
import { KIND_ORDER } from '../src/utils/goalKinds';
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
const emailByUid = new Map(
  (await db.collection('users').get()).docs.map((d) => [d.id, d.get('email') as string]),
);
const email = (uid: string) => emailByUid.get(uid) ?? `unknown-user-${uid}`;

const byParent = new Map<string | null, Goal[]>();
for (const g of goals) byParent.set(g.parentId, [...(byParent.get(g.parentId) ?? []), g]);

// Same field names and nesting as seed/strategy-2027.yaml; empty optional fields are left out.
function toSeed(g: Goal): Record<string, unknown> {
  const children = (byParent.get(g.id) ?? []).sort(
    (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title),
  );
  return {
    slug: g.slug,
    kind: g.kind,
    title: g.title,
    owners: g.ownerIds.map(email),
    ...(g.description && { description: g.description }),
    teams: g.teams,
    ...(g.targetQuarter && { targetQuarter: g.targetQuarter }),
    ...(g.tags.length && { tags: g.tags }),
    ...(g.contributorIds.length && { contributors: g.contributorIds.map(email) }),
    cadence: g.cadence,
    ...(g.metric && { metric: g.metric }),
    ...(g.links.length && { links: g.links }),
    ...(children.length && { children: children.map(toSeed) }),
  };
}

const roots = (byParent.get(null) ?? []).sort((a, b) => a.title.localeCompare(b.title));
const yaml =
  `# Exported from ${projectId} on ${new Date().toISOString()}. Re-import with npm run seed.\n` +
  stringify({ cycle, goals: roots.map(toSeed) }, { lineWidth: 0 });

if (outFile) {
  writeFileSync(outFile, yaml);
  logger.info(`export: ${goals.length} goals from ${cycle} written to ${outFile}`);
} else {
  process.stdout.write(yaml);
}
