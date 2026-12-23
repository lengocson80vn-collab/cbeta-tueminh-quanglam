/**
 * N5: Quản lý Phạm vi tìm kiếm tự chọn & lưu trên máy người dùng (localStorage, không cần đăng nhập).
 */

export interface SearchScopeSelection {
  canon: string[];
  category: string[];
  work: string[];
  creator: string[];
  dynasty: string[];
}

export interface SavedSearchScope {
  id: string;
  name: string;
  selection: SearchScopeSelection;
  createdAt: number;
  updatedAt: number;
}

export const EMPTY_SCOPE_SELECTION: SearchScopeSelection = {
  canon: [],
  category: [],
  work: [],
  creator: [],
  dynasty: [],
};

const KEY_SAVED_SCOPES = "quanglam_saved_search_scopes_v1";

function uniqClean(arr?: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of arr) {
    const s = String(item || "").trim();
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

export function normalizeScopeSelection(raw?: Partial<SearchScopeSelection> | null): SearchScopeSelection {
  return {
    canon: uniqClean(raw?.canon),
    category: uniqClean(raw?.category),
    work: uniqClean(raw?.work).map((w) => w.toUpperCase()),
    creator: uniqClean(raw?.creator),
    dynasty: uniqClean(raw?.dynasty),
  };
}

export function countScopeSelection(sel: SearchScopeSelection): number {
  return sel.canon.length + sel.category.length + sel.work.length + sel.creator.length + sel.dynasty.length;
}

export function loadSavedScopes(): SavedSearchScope[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY_SAVED_SCOPES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === "string" && typeof x.name === "string")
      .map((x) => ({
        id: x.id,
        name: x.name.trim(),
        selection: normalizeScopeSelection(x.selection),
        createdAt: Number(x.createdAt) || Date.now(),
        updatedAt: Number(x.updatedAt) || Date.now(),
      }))
      .slice(0, 50);
  } catch {
    return [];
  }
}

export function persistSavedScopes(list: SavedSearchScope[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY_SAVED_SCOPES, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore storage quota errors
  }
}

export function upsertSavedScope(
  name: string,
  selection: SearchScopeSelection,
  existingId?: string
): { list: SavedSearchScope[]; saved: SavedSearchScope } {
  const cleanName = name.trim().slice(0, 60);
  const cleanSel = normalizeScopeSelection(selection);
  const current = loadSavedScopes();
  const now = Date.now();

  if (existingId) {
    let updatedItem: SavedSearchScope | null = null;
    const next = current.map((item) => {
      if (item.id !== existingId) return item;
      updatedItem = { ...item, name: cleanName, selection: cleanSel, updatedAt: now };
      return updatedItem;
    });
    if (updatedItem) {
      persistSavedScopes(next);
      return { list: next, saved: updatedItem };
    }
  }

  const created: SavedSearchScope = {
    id: `scope_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    selection: cleanSel,
    createdAt: now,
    updatedAt: now,
  };
  const next = [created, ...current].slice(0, 50);
  persistSavedScopes(next);
  return { list: next, saved: created };
}

export function removeSavedScope(id: string): SavedSearchScope[] {
  const next = loadSavedScopes().filter((x) => x.id !== id);
  persistSavedScopes(next);
  return next;
}
