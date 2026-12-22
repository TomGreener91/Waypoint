<template>
  <section class="page">
    <header class="page-head">
      <div>
        <h1>User guide</h1>
        <p class="page-lede">
          How {{ brand.name }} organises strategy, tracks progress automatically, and keeps teams
          aligned across years and disciplines.
        </p>
      </div>
    </header>

    <div class="max-w-4xl space-y-10 text-sm leading-relaxed">
      <section aria-labelledby="guide-structure">
        <h2 id="guide-structure" class="section-title">1. Structure, years &amp; disciplines</h2>
        <ul class="text-content-muted list-disc space-y-2 ps-5">
          <li>
            <strong class="text-content">Hierarchy</strong>:
            <span class="font-mono text-xs">Pillar → Objective → Key result → Action</span>. Tasks
            live as a checklist inside an action (every action requires at least one task).
          </li>
          <li>
            <strong class="text-content">Outline numbers</strong>: Numbers like
            <code>2.3.1.4</code> are computed automatically per year and discipline. When items from
            different years or disciplines appear together, the year and discipline prefix show
            (e.g. <code>2026 DEV 1.1</code>).
          </li>
          <li>
            <strong class="text-content">Description &amp; success criteria</strong>: Every item has
            a plain-English <strong>Description</strong> (what it is and why it matters) followed by
            its <strong>Success criteria</strong>. Use <strong>Edit</strong> in the header to update
            title, description, success criteria, and (on key results) measure together.
          </li>
          <li>
            <strong class="text-content">Related items</strong>: Link any goal to up to 20 related
            items across disciplines or adjacent years. Search by title, year, discipline, or number
            (e.g. <code>2026 1.1</code>).
          </li>
        </ul>
      </section>

      <section aria-labelledby="guide-status">
        <h2 id="guide-status" class="section-title">2. Automatic status &amp; updates</h2>
        <ul class="text-content-muted list-disc space-y-2 ps-5">
          <li>
            <strong class="text-content">Automatic status</strong>: Active items calculate their own
            status from progress, tasks, and due dates — <strong>Done</strong> at 100%,
            <strong>Off track</strong> when past due, <strong>At risk</strong> within 14 days of the
            deadline with under 50% progress, otherwise <strong>On track</strong>.
          </li>
          <li>
            <strong class="text-content">Blocking &amp; pausing via updates</strong>: In
            <strong>Post update</strong>, leave status on <strong>Automatic</strong> for normal
            check-ins, or flag <strong>Blocked</strong> / <strong>On hold</strong> to override
            status until a future update returns it to Automatic.
          </li>
          <li>
            <strong class="text-content">Overdue updates (5-day grace)</strong>: Items with an
            update cadence (weekly, fortnightly, monthly, quarterly, or due) are flagged with
            <code>Update due</code> on the Strategy tree and listed under <strong>Attention</strong>
            once more than 5 days past their due date.
          </li>
          <li>
            <strong class="text-content">Cancel vs Delete</strong>: Use
            <strong>Cancel / Delete</strong>
            at the bottom of the Details sidebar to archive an item (keeping history) or permanently
            delete a mistake (only available before any children or updates exist).
          </li>
        </ul>
      </section>

      <section aria-labelledby="guide-roadmaps">
        <h2 id="guide-roadmaps" class="section-title">3. Roadmaps &amp; Progress</h2>
        <ul class="text-content-muted list-disc space-y-2 ps-5">
          <li>
            <strong class="text-content">Roadmaps</strong>: Focused boards (e.g.
            <em>Strategy framework</em> in 2026; <em>Web</em>, <em>Unity</em>, <em>Unreal</em>,
            <em>Research</em>, <em>Process</em>, <em>Upskilling</em>, and UX boards in 2027). Assign
            an item from its <strong>Details</strong> edit modal; its due date places it in the
            quarter column and expands the roadmap's span across years when needed.
          </li>
          <li>
            <strong class="text-content">Progress view</strong>: Shows the status breakdown
            (Blocked, Off track / Behind, At risk, On track, Done), quarterly burndown, Key result
            measures (baseline, current, target), owner assignment (including Unassigned), and
            behind-schedule work.
          </li>
        </ul>
      </section>

      <section aria-labelledby="guide-shortcuts">
        <h2 id="guide-shortcuts" class="section-title">4. Strategy tree shortcuts</h2>
        <div class="text-content-muted flex flex-wrap gap-x-6 gap-y-2">
          <span><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> move row</span>
          <span><kbd class="kbd">→</kbd> <kbd class="kbd">←</kbd> expand or collapse</span>
          <span><kbd class="kbd">Enter</kbd> open goal page</span>
          <span><kbd class="kbd">Home</kbd> <kbd class="kbd">End</kbd> jump to start / end</span>
          <span
            ><kbd class="kbd">Alt</kbd> + <kbd class="kbd">↑</kbd>
            <kbd class="kbd">↓</kbd> reorder</span
          >
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { brand } from '@/branding';
</script>
