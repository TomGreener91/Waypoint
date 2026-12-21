import { computed, ref } from 'vue';
import {
  createManagedUser,
  deleteManagedUser,
  listManagedUsers,
  resetManagedUserPassword,
  setManagedUserAdmin,
  type AdminUserRecord,
} from '@/services/admin.service';
import { errorMessage } from '@/utils/errors';

export type AdminFilterTab = 'all' | 'admin' | 'member';

/** Manages user directory state, filtering, and admin actions for AdminView. */
export function useAdminUsers() {
  const users = ref<AdminUserRecord[]>([]);
  const loading = ref(true);
  const refreshing = ref(false);
  const busyUid = ref<string | null>(null);
  const error = ref<string | null>(null);
  const notice = ref<string | null>(null);
  const searchQuery = ref('');
  const filterTab = ref<AdminFilterTab>('all');

  const stats = computed(() => {
    const total = users.value.length;
    const admins = users.value.filter((u) => u.admin).length;
    return { total, admins, members: total - admins };
  });

  const filteredUsers = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    return users.value.filter((u) => {
      if (filterTab.value === 'admin' && !u.admin) return false;
      if (filterTab.value === 'member' && u.admin) return false;
      if (!query) return true;
      return u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query);
    });
  });

  /** Loads the managed user list from Cloud Functions. */
  async function loadUsers(initial = false): Promise<void> {
    if (initial) {
      loading.value = true;
    } else {
      refreshing.value = true;
    }
    error.value = null;
    try {
      users.value = await listManagedUsers();
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      loading.value = false;
      refreshing.value = false;
    }
  }

  /** Creates a new user and adds them to the directory list. */
  async function createUser(input: {
    name: string;
    email: string;
    password: string;
    admin: boolean;
  }): Promise<AdminUserRecord> {
    const created = await createManagedUser(input);
    users.value = [...users.value, created].sort((a, b) => a.name.localeCompare(b.name));
    error.value = null;
    notice.value = `Added ${created.name} (${created.admin ? 'Admin' : 'Member'}).`;
    return created;
  }

  /** Updates a user's admin custom claim status. */
  async function updateAdminRole(user: AdminUserRecord, admin: boolean): Promise<void> {
    if (user.admin === admin) return;
    busyUid.value = user.uid;
    error.value = null;
    notice.value = null;
    try {
      await setManagedUserAdmin(user.uid, admin);
      users.value = users.value.map((u) => (u.uid === user.uid ? { ...u, admin } : u));
      notice.value = `Updated ${user.name} to ${admin ? 'Admin' : 'Member'}.`;
    } catch (e) {
      error.value = errorMessage(e);
    } finally {
      busyUid.value = null;
    }
  }

  /** Resets a user's password via the admin Cloud Function. */
  async function resetPassword(uid: string, password: string): Promise<void> {
    await resetManagedUserPassword(uid, password);
    const target = users.value.find((u) => u.uid === uid);
    error.value = null;
    notice.value = target ? `Updated password for ${target.name}.` : 'Updated user password.';
  }

  /** Permanently deletes a user from Firebase Auth and Firestore. */
  async function deleteUser(user: AdminUserRecord): Promise<void> {
    busyUid.value = user.uid;
    error.value = null;
    notice.value = null;
    try {
      await deleteManagedUser(user.uid);
      users.value = users.value.filter((u) => u.uid !== user.uid);
      notice.value = `Deleted user ${user.name}.`;
    } catch (e) {
      error.value = errorMessage(e);
      throw e;
    } finally {
      busyUid.value = null;
    }
  }

  return {
    users,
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
  };
}
