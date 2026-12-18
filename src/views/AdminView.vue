<template>
  <section class="page max-w-4xl">
    <header class="page-head">
      <div>
        <h1 class="text-2xl md:text-3xl">User management</h1>
        <p class="page-lede">Add or remove people, toggle admin access, and reset passwords.</p>
      </div>
    </header>

    <p v-if="!isAdmin" class="alert-error" role="alert">Only admins can manage users.</p>

    <template v-else>
      <section class="form-section mb-8" aria-labelledby="sec-add-user">
        <h2 id="sec-add-user" class="form-section-title">Add user</h2>
        <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="addUser">
          <div>
            <label for="new-user-name" class="field-label">Name</label>
            <input
              id="new-user-name"
              v-model="newName"
              type="text"
              class="field-input"
              placeholder="Alex Taylor"
              required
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
          <div class="flex items-end pb-1">
            <label class="checkbox-row">
              <input v-model="newAdmin" type="checkbox" />
              Admin access
            </label>
          </div>
          <div class="flex items-center gap-3 sm:col-span-2">
            <button type="submit" class="btn-action" :disabled="creating">
              {{ creating ? 'Adding…' : 'Add user' }}
            </button>
            <p v-if="createSuccess" class="muted" role="status">{{ createSuccess }}</p>
          </div>
          <p v-if="createError" class="alert-error sm:col-span-2" role="alert">{{ createError }}</p>
        </form>
      </section>

      <section aria-labelledby="sec-users">
        <div class="mb-3 flex items-center justify-between gap-3">
          <h2 id="sec-users" class="form-section-title m-0">Users ({{ users.length }})</h2>
          <button type="button" class="btn-quiet" :disabled="loading" @click="loadUsers">
            {{ loading ? 'Refreshing…' : 'Refresh' }}
          </button>
        </div>

        <p v-if="loadError" class="alert-error mb-4" role="alert">{{ loadError }}</p>
        <p v-if="actionError" class="alert-error mb-4" role="alert">{{ actionError }}</p>

        <div v-if="loading && !users.length" class="muted">Loading users…</div>
        <ul v-else class="border-rule divide-rule divide-y rounded-md border">
          <li
            v-for="u in users"
            :key="u.uid"
            class="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-medium">{{ u.name }}</span>
                <span
                  v-if="u.admin"
                  class="border-rule-strong bg-surface rounded px-1.5 py-0.5 text-xs font-medium"
                >
                  Admin
                </span>
              </div>
              <p class="text-ink-2 truncate text-xs">{{ u.email || 'No email' }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" class="btn-quiet text-xs" @click="openResetModal(u)">
                Reset password
              </button>
              <button
                type="button"
                class="btn-quiet text-xs"
                :disabled="busyUid === u.uid || (u.uid === myUid && u.admin)"
                @click="toggleAdmin(u)"
              >
                {{ u.admin ? 'Remove admin' : 'Make admin' }}
              </button>
              <button
                type="button"
                class="btn-quiet text-danger text-xs"
                :disabled="busyUid === u.uid || u.uid === myUid"
                @click="removeUser(u)"
              >
                Remove
              </button>
            </div>
          </li>
        </ul>
      </section>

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
    </template>
  </section>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import { storeToRefs } from 'pinia';
  import AppModal from '@/components/AppModal.vue';
  import {
    createManagedUser,
    deleteManagedUser,
    listManagedUsers,
    resetManagedUserPassword,
    setManagedUserAdmin,
    type AdminUserRecord,
  } from '@/services/admin.service';
  import { useAuthStore } from '@/stores/auth.store';
  import { errorMessage } from '@/utils/errors';

  const authStore = useAuthStore();
  const { isAdmin, uid: myUid } = storeToRefs(authStore);

  const users = ref<AdminUserRecord[]>([]);
  const loading = ref(false);
  const loadError = ref<string | null>(null);
  const actionError = ref<string | null>(null);
  const busyUid = ref<string | null>(null);

  const newName = ref('');
  const newEmail = ref('');
  const newPassword = ref('');
  const newAdmin = ref(false);
  const creating = ref(false);
  const createError = ref<string | null>(null);
  const createSuccess = ref<string | null>(null);

  const resetTarget = ref<AdminUserRecord | null>(null);
  const resetPwValue = ref('');
  const resetSaving = ref(false);
  const resetError = ref<string | null>(null);

  async function loadUsers(): Promise<void> {
    if (!isAdmin.value) return;
    loading.value = true;
    loadError.value = null;
    try {
      users.value = await listManagedUsers();
    } catch (e) {
      loadError.value = errorMessage(e);
    } finally {
      loading.value = false;
    }
  }

  async function addUser(): Promise<void> {
    creating.value = true;
    createError.value = null;
    createSuccess.value = null;
    try {
      const created = await createManagedUser({
        name: newName.value.trim(),
        email: newEmail.value.trim(),
        password: newPassword.value,
        admin: newAdmin.value,
      });
      users.value = [...users.value, created].sort((a, b) => a.name.localeCompare(b.name));
      createSuccess.value = `Added ${created.name}.`;
      newName.value = '';
      newEmail.value = '';
      newPassword.value = '';
      newAdmin.value = false;
    } catch (e) {
      createError.value = errorMessage(e);
    } finally {
      creating.value = false;
    }
  }

  async function toggleAdmin(u: AdminUserRecord): Promise<void> {
    busyUid.value = u.uid;
    actionError.value = null;
    try {
      const next = !u.admin;
      await setManagedUserAdmin(u.uid, next);
      users.value = users.value.map((x) => (x.uid === u.uid ? { ...x, admin: next } : x));
    } catch (e) {
      actionError.value = errorMessage(e);
    } finally {
      busyUid.value = null;
    }
  }

  async function removeUser(u: AdminUserRecord): Promise<void> {
    if (!window.confirm(`Remove ${u.name} (${u.email})? They will no longer be able to sign in.`)) {
      return;
    }
    busyUid.value = u.uid;
    actionError.value = null;
    try {
      await deleteManagedUser(u.uid);
      users.value = users.value.filter((x) => x.uid !== u.uid);
    } catch (e) {
      actionError.value = errorMessage(e);
    } finally {
      busyUid.value = null;
    }
  }

  function openResetModal(u: AdminUserRecord): void {
    resetTarget.value = u;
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
      await resetManagedUserPassword(resetTarget.value.uid, resetPwValue.value);
      closeResetModal();
    } catch (e) {
      resetError.value = errorMessage(e);
    } finally {
      resetSaving.value = false;
    }
  }

  onMounted(() => void loadUsers());
</script>
