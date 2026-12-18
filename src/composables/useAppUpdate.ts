import { computed, onMounted, ref } from 'vue';

interface ReleaseInfo {
  version: string;
  url: string;
}

interface CachedRelease extends ReleaseInfo {
  checkedAt: number;
}

const RELEASES_API = 'https://api.github.com/repos/TomGreener91/Waypoint/releases/latest';
const CACHE_KEY = 'waypoint:releaseCache';
const DISMISSED_KEY = 'waypoint:dismissedUpdate';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const stripV = (version: string) => version.trim().replace(/^v/i, '');

/** Compare two semver strings (major.minor.patch); returns >0 when a > b. */
export const compareSemver = (a: string, b: string): number => {
  const pa = stripV(a)
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  const pb = stripV(b)
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

const readStorage = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors (e.g. private browsing).
  }
};

/** Checks GitHub releases for newer Waypoint versions with 6h cache and per-version dismissal. */
export const useAppUpdate = () => {
  const currentVersion = stripV(__APP_VERSION__);
  const latestRelease = ref<ReleaseInfo | null>(null);
  const dismissedVersion = ref<string | null>(readStorage(DISMISSED_KEY));

  const updateAvailable = computed(() => {
    const latest = latestRelease.value;
    if (!latest) return false;
    return (
      compareSemver(latest.version, currentVersion) > 0 && dismissedVersion.value !== latest.version
    );
  });

  /** Dismiss the update notice for the currently advertised release version. */
  const dismissUpdate = () => {
    if (!latestRelease.value) return;
    dismissedVersion.value = latestRelease.value.version;
    writeStorage(DISMISSED_KEY, latestRelease.value.version);
  };

  const checkForUpdate = async () => {
    const rawCache = readStorage(CACHE_KEY);
    if (rawCache) {
      try {
        const cached = JSON.parse(rawCache) as CachedRelease;
        if (Date.now() - cached.checkedAt < CACHE_TTL_MS && cached.version && cached.url) {
          latestRelease.value = { version: cached.version, url: cached.url };
          return;
        }
      } catch {
        // Ignore corrupt cache and refetch.
      }
    }

    try {
      const res = await fetch(RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { tag_name?: string; html_url?: string };
      if (!data.tag_name || !data.html_url) return;
      const info: ReleaseInfo = {
        version: stripV(data.tag_name),
        url: data.html_url,
      };
      latestRelease.value = info;
      writeStorage(CACHE_KEY, JSON.stringify({ ...info, checkedAt: Date.now() }));
    } catch {
      // Silently ignore network/offline errors.
    }
  };

  onMounted(() => {
    void checkForUpdate();
  });

  return {
    currentVersion,
    latestRelease,
    updateAvailable,
    dismissUpdate,
  };
};
