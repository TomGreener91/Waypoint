<template>
  <section class="page">
    <header class="page-head">
      <div class="flex items-start gap-3">
        <div
          class="border-primary/40 bg-primary-wash/60 text-primary-ink shrink-0 rounded-md border p-2.5"
        >
          <AppIcon name="shield" :size="22" />
        </div>
        <div>
          <h1 class="text-2xl md:text-3xl">Admin panel</h1>
          <p class="page-lede mt-1">
            Manage {{ brand.name }} users, admin access, and password resets.
          </p>
        </div>
      </div>

      <div v-if="isAdmin" class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="btn-quiet"
          :disabled="refreshing || loading"
          @click="loadUsers(false)"
        >
          <AppIcon name="refresh-cw" :size="15" :class="{ 'animate-spin': refreshing }" />
          <span>{{ refreshing ? 'Refreshing…' : 'Refresh' }}</span>
        </button>
        <button type="button" class="btn-action" @click="openAddModal">
          <AppIcon name="user-plus" :size="15" />
          <span>Add user</span>
        </button>
      </div>
    </header>

    <p v-if="!isAdmin" class="alert-error" role="alert">Only admins can manage users.</p>

    <template v-else>
      <div
        v-if="error"
        class="alert-error mb-5 flex items-center justify-between gap-3"
        role="alert"
      >
        <span>{{ error }}</span>
        <button
          type="button"
          class="btn-icon -me-1"
          aria-label="Dismiss error"
          @click="error = null"
        >
          <AppIcon name="x" :size="15" />
        </button>
      </div>

      <div
        v-if="notice"
        class="alert-success mb-5 flex items-center justify-between gap-3"
        role="status"
      >
        <span>{{ notice }}</span>
        <button
          type="button"
          class="btn-icon -me-1"
          aria-label="Dismiss notice"
          @click="notice = null"
        >
          <AppIcon name="x" :size="15" />
        </button>
      </div>

      <div class="mb-6 grid grid-cols-3 gap-3">
        <div class="card">
          <div class="text-content-muted mb-1 flex items-center justify-between">
            <span class="font-mono text-[0.6875rem] font-medium tracking-wider uppercase">
              Total
            </span>
            <AppIcon name="users" :size="16" />
          </div>
          <p class="font-display text-content text-2xl font-semibold tabular-nums">
            {{ stats.total }}
          </p>
        </div>

        <div class="card">
          <div class="text-primary-ink mb-1 flex items-center justify-between">
            <span class="font-mono text-[0.6875rem] font-medium tracking-wider uppercase">
              Admins
            </span>
            <AppIcon name="shield-check" :size="16" />
          </div>
          <p class="font-display text-content text-2xl font-semibold tabular-nums">
            {{ stats.admins }}
          </p>
        </div>

        <div class="card">
          <div class="text-content-muted mb-1 flex items-center justify-between">
            <span class="font-mono text-[0.6875rem] font-medium tracking-wider uppercase">
              Members
            </span>
            <AppIcon name="user" :size="16" />
          </div>
          <p class="font-display text-content text-2xl font-semibold tabular-nums">
            {{ stats.members }}
          </p>
        </div>
      </div>

      <div class="border-rule bg-surface overflow-hidden rounded-md border">
        <div
          class="border-rule flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between"
        >
          <div class="relative max-w-md flex-1">
            <AppIcon
              name="search"
              :size="15"
              class="text-content-muted pointer-events-none absolute start-3 top-1/2 -translate-y-1/2"
            />
            <input
              v-model="searchQuery"
              type="search"
              class="field-input ps-9"
              placeholder="Search by name or email…"
              aria-label="Search users by name or email"
            />
          </div>

          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by role">
            <button
              v-for="tab in filterTabs"
              :key="tab.value"
              type="button"
              class="rounded-control px-3 py-1.5 text-xs font-medium motion-safe:transition-colors"
              :class="
                filterTab === tab.value
                  ? 'bg-content text-background'
                  : 'border-rule bg-background text-content-muted hover:text-content border'
              "
              @click="filterTab = tab.value"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div v-if="loading" class="text-content-muted py-14 text-center text-sm">
          Loading users…
        </div>
        <div
          v-else-if="filteredUsers.length === 0"
          class="text-content-muted py-14 text-center text-sm"
        >
          No users match your current filter.
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full border-collapse text-start">
            <thead>
              <tr
                class="border-rule bg-background/70 text-content-muted border-b font-mono text-[0.6875rem] tracking-wider uppercase"
              >
                <th class="px-4 py-3 font-medium">User</th>
                <th class="px-4 py-3 font-medium">Role</th>
                <th class="px-4 py-3 font-medium">Status</th>
                <th class="px-4 py-3 font-medium">Last sign-in</th>
                <th class="px-4 py-3 text-end font-medium">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-rule divide-y text-sm">
              <tr
                v-for="u in filteredUsers"
                :key="u.uid"
                class="hover:bg-background/50 motion-safe:transition-colors"
              >
                <td class="px-4 py-3.5">
                  <div class="flex min-w-[14rem] items-center gap-3">
                    <span
                      class="border-rule-strong bg-background text-content-muted inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-medium"
                      aria-hidden="true"
                    >
                      {{ initialsFor(u) }}
                    </span>
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="text-content truncate font-medium">{{
                          u.name || u.email
                        }}</span>
                        <span v-if="u.uid === myUid" class="tag-route">You</span>
                      </div>
                      <p class="text-content-muted truncate text-xs">{{ u.email || 'No email' }}</p>
                    </div>
                  </div>
                </td>

                <td class="px-4 py-3.5">
                  <select
                    :value="u.admin ? 'admin' : 'member'"
                    class="field-input w-auto py-1 pe-8 text-xs font-medium"
                    :disabled="u.uid === myUid || busyUid === u.uid"
                    :aria-label="`Role for ${u.name}`"
                    :title="
                      u.uid === myUid ? 'You cannot change your own role' : 'Change user role'
                    "
                    @change="
                      updateAdminRole(u, ($event.target as HTMLSelectElement).value === 'admin')
                    "
                  >
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                  </select>
                </td>

                <td class="px-4 py-3.5">
                  <span
                    class="rounded-tag inline-flex items-center border px-2 py-0.5 font-mono text-[0.6875rem] font-medium uppercase"
                    :class="
                      u.disabled
                        ? 'border-danger/40 bg-danger/10 text-danger'
                        : 'border-success/40 bg-success/10 text-success'
                    "
                  >
                    {{ u.disabled ? 'Disabled' : 'Active' }}
                  </span>
                </td>

                <td class="text-content-muted px-4 py-3.5 text-xs whitespace-nowrap">
                  {{ formatLastSignIn(u.lastSignInAt) }}
                </td>

                <td class="px-4 py-3.5">
                  <div class="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      class="btn-icon"
                      :disabled="busyUid === u.uid"
                      aria-label="Reset password"
                      title="Reset password"
                      @click="openResetModal(u)"
                    >
                      <AppIcon name="key-round" :size="16" />
                    </button>
                    <button
                      type="button"
                      class="btn-icon hover:text-danger"
                      :disabled="u.uid === myUid || busyUid === u.uid"
                      aria-label="Delete user"
                      :title="
                        u.uid === myUid ? 'You cannot delete your own account' : 'Delete user'
                      "
                      @click="openDeleteModal(u)"
                    >
                      <AppIcon name="trash-2" :size="16" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="text-content-muted mt-6 grid gap-3 text-xs md:grid-cols-2">
        <div class="border-rule bg-surface rounded-md border p-3.5">
          <span class="text-primary-ink font-semibold">Admin:</span>
          Full access to {{ brand.name }} goals, roadmaps, disciplines, and user management in the
          admin panel.
        </div>
        <div class="border-rule bg-surface rounded-md border p-3.5">
          <span class="text-content font-semibold">Member:</span>
          Create, edit, and update goals, tasks, and roadmaps across disciplines; no access to user
          management.
        </div>
      </div>

      <AppModal
        :open="addModalOpen"
        title="Add user"
        :subtitle="`Create a new ${brand.name} account with an initial password.`"
        @close="closeAddModal"
      >
        <form class="space-y-4" @submit.prevent="submitAddUser">
          <div>
            <label for="new-user-name" class="field-label">Name</label>
            <input
              id="new-user-name"
              v-model="newName"
              type="text"
              class="field-input"
              placeholder="Alex Taylor"
              required
              autofocus
            />
          </div>
          <div>
            <label for="new-user-email" class="field-label">Email</label>
            <input
              id="new-user-email"
              v-model="newEmail"
              type="email"
              class="field-input"
              placeholder="alex@company.com"
              required
            />
          </div>
          <div>
            <label for="new-user-password" class="field-label">Initial password</label>
            <input
              id="new-user-password"
              v-model="newPassword"
              type="password"
              class="field-input"
              minlength="6"
              required
            />
            <p class="field-hint">At least 6 characters.</p>
          </div>
          <label class="checkbox-row">
            <input v-model="newAdmin" type="checkbox" />
            Admin access
          </label>
          <p v-if="addError" class="alert-error" role="alert">{{ addError }}</p>
          <div class="modal-actions">
            <button type="submit" class="btn-action" :disabled="creating">
              {{ creating ? 'Adding…' : 'Add user' }}
            </button>
            <button type="button" class="btn-quiet" :disabled="creating" @click="closeAddModal">
              Cancel
            </button>
          </div>
        </form>
      </AppModal>

      <AppModal
        :open="!!resetTarget"
        :title="`Reset password for ${resetTarget?.name ?? ''}`"
        @close="closeResetModal"
      >
        <form class="space-y-4" @submit.prevent="submitResetPassword">
          <div>
            <label for="admin-reset-pw" class="field-label">New password</label>
            <input
              id="admin-reset-pw"
              v-model="resetPwValue"
              type="password"
              class="field-input"
              minlength="6"
              required
              autofocus
            />
            <p class="field-hint">At least 6 characters.</p>
          </div>
          <p v-if="resetError" class="alert-error" role="alert">{{ resetError }}</p>
          <div class="modal-actions">
            <button type="submit" class="btn-action" :disabled="resetSaving">
              {{ resetSaving ? 'Saving…' : 'Set password' }}
            </button>
            <button
              type="button"
              class="btn-quiet"
              :disabled="resetSaving"
              @click="closeResetModal"
            >
              Cancel
            </button>
          </div>
        </form>
      </AppModal>

      <AppModal :open="!!deleteTarget" title="Delete user" @close="closeDeleteModal">
        <div class="space-y-4">
          <p class="text-content-muted text-sm">
            This permanently removes
            <strong class="text-content">{{ deleteTarget?.name }}</strong>
            ({{ deleteTarget?.email }}) from Firebase Auth. They will no longer be able to sign in.
          </p>
          <div class="modal-actions">
            <button
              type="button"
              class="btn-danger"
              :disabled="deleting"
              @click="confirmDeleteUser"
            >
              {{ deleting ? 'Deleting…' : 'Delete user' }}
            </button>
            <button type="button" class="btn-quiet" :disabled="deleting" @click="closeDeleteModal">
              Cancel
            </button>
          </div>
        </div>
      </AppModal>
    </template>
  </section>
</template>

<script setup lang="ts">
  import { brand } from '@/branding';
  import { onMounted, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppIcon from '@/components/AppIcon.vue';
  import AppModal from '@/components/AppModal.vue';
  import { useAdminUsers, type AdminFilterTab } from '@/composables/useAdminUsers';
  import type { AdminUserRecord } from '@/services/admin.service';
  import { useAuthStore } from '@/stores/auth.store';
  import { errorMessage } from '@/utils/errors';

  const authStore = useAuthStore();
  const { isAdmin, uid: myUid } = storeToRefs(authStore);

  const {
    loading,
    refreshing,
    busyUid,
    error,
    notice,
    searchQuery,
    filterTab,
    stats,
    filteredUsers,
    loadUsers,
    createUser,
    updateAdminRole,
    resetPassword,
    deleteUser,
  } = useAdminUsers();

  const filterTabs: { value: AdminFilterTab; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'admin', label: 'Admin' },
    { value: 'member', label: 'Member' },
  ];

  const addModalOpen = ref(false);
  const newName = ref('');
  const newEmail = ref('');
  const newPassword = ref('');
  const newAdmin = ref(false);
  const creating = ref(false);
  const addError = ref<string | null>(null);

  const resetTarget = ref<AdminUserRecord | null>(null);
  const resetPwValue = ref('');
  const resetSaving = ref(false);
  const resetError = ref<string | null>(null);

  const deleteTarget = ref<AdminUserRecord | null>(null);
  const deleting = ref(false);

  function initialsFor(user: AdminUserRecord): string {
    const source = user.name || user.email || '?';
    return source
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  function formatLastSignIn(iso?: string | null): string {
    if (!iso) return 'Never';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Never';
    return d.toLocaleDateString('en-GB', {
      timeZone: 'Europe/London',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function openAddModal(): void {
    addError.value = null;
    addModalOpen.value = true;
  }

  function closeAddModal(): void {
    addModalOpen.value = false;
    newName.value = '';
    newEmail.value = '';
    newPassword.value = '';
    newAdmin.value = false;
    addError.value = null;
  }

  async function submitAddUser(): Promise<void> {
    creating.value = true;
    addError.value = null;
    try {
      await createUser({
        name: newName.value.trim(),
        email: newEmail.value.trim(),
        password: newPassword.value,
        admin: newAdmin.value,
      });
      closeAddModal();
    } catch (e) {
      addError.value = errorMessage(e);
    } finally {
      creating.value = false;
    }
  }

  function openResetModal(user: AdminUserRecord): void {
    resetTarget.value = user;
    resetPwValue.value = '';
    resetError.value = null;
  }

  function closeResetModal(): void {
    resetTarget.value = null;
    resetPwValue.value = '';
    resetError.value = null;
  }

  async function submitResetPassword(): Promise<void> {
    if (!resetTarget.value) return;
    resetSaving.value = true;
    resetError.value = null;
    try {
      await resetPassword(resetTarget.value.uid, resetPwValue.value);
      closeResetModal();
    } catch (e) {
      resetError.value = errorMessage(e);
    } finally {
      resetSaving.value = false;
    }
  }

  function openDeleteModal(user: AdminUserRecord): void {
    deleteTarget.value = user;
  }

  function closeDeleteModal(): void {
    deleteTarget.value = null;
  }

  async function confirmDeleteUser(): Promise<void> {
    if (!deleteTarget.value) return;
    deleting.value = true;
    try {
      await deleteUser(deleteTarget.value);
      closeDeleteModal();
    } catch {
      closeDeleteModal();
    } finally {
      deleting.value = false;
    }
  }

  onMounted(() => {
    if (isAdmin.value) void loadUsers(true);
  });
</script>
