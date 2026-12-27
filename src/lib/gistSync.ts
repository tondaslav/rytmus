import { mergeStates, toSnapshot } from './storage';
import type { AppState, GistSyncConfig, RytmusSnapshot } from './types';

const GIST_CONFIG_KEY = 'rytmus_gist_sync_config';
const GIST_FILENAME = 'rytmus-sync-data.json';

export function loadGistConfig(): GistSyncConfig | null {
  try {
    const raw = localStorage.getItem(GIST_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GistSyncConfig>;
    if (!parsed.token) return null;
    return {
      token: String(parsed.token),
      gistId: parsed.gistId ? String(parsed.gistId) : null,
      lastSyncedAt: parsed.lastSyncedAt ? String(parsed.lastSyncedAt) : null,
      autoSync: Boolean(parsed.autoSync ?? true),
    };
  } catch {
    return null;
  }
}

export function saveGistConfig(config: GistSyncConfig | null): void {
  try {
    if (!config) {
      localStorage.removeItem(GIST_CONFIG_KEY);
      return;
    }
    localStorage.setItem(GIST_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

function headers(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'Content-Type': 'application/json',
  };
}

interface GistApiResponse {
  id: string;
  description?: string;
  files?: Record<string, { content?: string; raw_url?: string }>;
}

async function findExistingGist(token: string): Promise<string | null> {
  const res = await fetch('https://api.github.com/gists?per_page=50', {
    headers: headers(token),
  });
  if (!res.ok) {
    throw new Error(`GitHub API vrátilo chybu ${res.status}. Zkontroluj oprávnění tokenu (scope: gist).`);
  }
  const list = (await res.json()) as GistApiResponse[];
  const found = list.find((g) => g.files && Object.prototype.hasOwnProperty.call(g.files, GIST_FILENAME));
  return found ? found.id : null;
}

async function createSecretGist(token: string, snapshot: RytmusSnapshot): Promise<string> {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({
      description: 'Rytmus — soukromá záloha a synchronizace dat',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(snapshot, null, 2),
        },
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Nepodařilo se vytvořit soukromý Gist (${res.status}).`);
  }
  const created = (await res.json()) as GistApiResponse;
  return created.id;
}

export async function syncWithGitHubGist(
  localState: AppState,
  config: GistSyncConfig
): Promise<{ mergedState: AppState; config: GistSyncConfig }> {
  const token = config.token.trim();
  if (!token) throw new Error('Chybí GitHub token.');

  let gistId = config.gistId;
  if (!gistId) {
    gistId = await findExistingGist(token);
  }

  let mergedState = localState;

  if (gistId) {
    const getRes = await fetch(`https://api.github.com/gists/${gistId}`, {
      headers: headers(token),
    });
    if (getRes.status === 404) {
      gistId = await createSecretGist(token, toSnapshot(localState));
    } else if (!getRes.ok) {
      throw new Error(`Chyba čtení zálohy (${getRes.status}).`);
    } else {
      const data = (await getRes.json()) as GistApiResponse;
      const content = data.files?.[GIST_FILENAME]?.content;
      if (content) {
        try {
          const remote = JSON.parse(content) as RytmusSnapshot;
          if (remote && remote.profile) {
            mergedState = mergeStates(localState, remote);
          }
        } catch {
          // Malformed remote JSON — overwrite with valid local snapshot
        }
      }
      const patchRes = await fetch(`https://api.github.com/gists/${gistId}`, {
        method: 'PATCH',
        headers: headers(token),
        body: JSON.stringify({
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(toSnapshot(mergedState), null, 2),
            },
          },
        }),
      });
      if (!patchRes.ok) {
        throw new Error(`Chyba uložení synchronizace (${patchRes.status}).`);
      }
    }
  } else {
    gistId = await createSecretGist(token, toSnapshot(localState));
  }

  const nextConfig: GistSyncConfig = {
    ...config,
    gistId,
    lastSyncedAt: new Date().toISOString(),
  };
  saveGistConfig(nextConfig);
  return { mergedState, config: nextConfig };
}
