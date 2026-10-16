import { computed, nextTick, ref, watch, type Ref } from 'vue';
import type { GoalTreeNode } from '@/composables/useGoalTree';

export interface VisibleNode {
  node: GoalTreeNode;
  level: number;
  setSize: number;
  posInSet: number;
  parentId: string | null;
}

/** WAI-ARIA tree keyboard model (NFR-3): roving focus, arrows, Home/End, expand/collapse. */
export function useTreeNavigation(
  roots: Ref<GoalTreeNode[]>,
  treeEl: Ref<HTMLElement | null>,
  onActivate?: (id: string) => void,
) {
  const expanded = ref(new Set<string>());
  const activeId = ref<string | null>(null);
  let initialised = false;

  // Start fully expanded the first time data arrives; the tree is small.
  watch(
    roots,
    (next) => {
      if (initialised || next.length === 0) return;
      initialised = true;
      const all = new Set<string>();
      const walk = (nodes: GoalTreeNode[]) =>
        nodes.forEach((n) => {
          if (n.children.length) all.add(n.goal.id);
          walk(n.children);
        });
      walk(next);
      expanded.value = all;
    },
    { immediate: true },
  );

  const visible = computed<VisibleNode[]>(() => {
    const out: VisibleNode[] = [];
    const walk = (nodes: GoalTreeNode[], level: number, parentId: string | null) =>
      nodes.forEach((node, i) => {
        out.push({ node, level, setSize: nodes.length, posInSet: i + 1, parentId });
        if (expanded.value.has(node.goal.id)) walk(node.children, level + 1, node.goal.id);
      });
    walk(roots.value, 1, null);
    return out;
  });

  // Keep exactly one item tabbable, even after the focused node is collapsed away.
  const tabbableId = computed(() => {
    const ids = visible.value.map((v) => v.node.goal.id);
    return activeId.value && ids.includes(activeId.value) ? activeId.value : (ids[0] ?? null);
  });

  /** Moves focus to a node, expanding its ancestors if needed. */
  async function focusNode(id: string, ancestorIds: string[] = []): Promise<void> {
    if (ancestorIds.some((a) => !expanded.value.has(a))) {
      expanded.value = new Set([...expanded.value, ...ancestorIds]);
    }
    activeId.value = id;
    await nextTick();
    treeEl.value?.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"]`)?.focus();
  }

  /** Expands or collapses a node. */
  function toggle(id: string): void {
    const next = new Set(expanded.value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    expanded.value = next;
  }

  /** Keydown handler for the tree container. */
  function onKeydown(event: KeyboardEvent): void {
    const items = visible.value;
    const index = items.findIndex((v) => v.node.goal.id === tabbableId.value);
    const current = items[index];
    if (!current) return;
    const id = current.node.goal.id;
    const hasChildren = current.node.children.length > 0;
    const isOpen = expanded.value.has(id);
    const go = (target: VisibleNode | undefined) => target && void focusNode(target.node.goal.id);

    switch (event.key) {
      case 'ArrowDown':
        go(items[index + 1]);
        break;
      case 'ArrowUp':
        go(items[index - 1]);
        break;
      case 'Home':
        go(items[0]);
        break;
      case 'End':
        go(items[items.length - 1]);
        break;
      case 'ArrowRight':
        if (hasChildren && !isOpen) toggle(id);
        else if (hasChildren) go(items[index + 1]);
        break;
      case 'ArrowLeft':
        if (hasChildren && isOpen) toggle(id);
        else go(items.find((v) => v.node.goal.id === current.parentId));
        break;
      case 'Enter':
        if (onActivate) onActivate(id);
        else if (hasChildren) toggle(id);
        break;
      case ' ':
        if (hasChildren) toggle(id);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return { expanded, activeId, tabbableId, visible, toggle, focusNode, onKeydown };
}
