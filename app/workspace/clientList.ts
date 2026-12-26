export const clientSortOptions = [
  { value: "recent", label: "Recently updated" },
  { value: "oldest", label: "Oldest update first" },
  { value: "az", label: "Name A–Z" },
  { value: "za", label: "Name Z–A" },
] as const;

export const openProjectOptions = [
  { value: "any", label: "Any" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

export type ClientSort = (typeof clientSortOptions)[number]["value"];
export type OpenProjectFilter = (typeof openProjectOptions)[number]["value"];

type ClientRow = { id: string; name?: string | null; updated_at?: string | null };
type ProjectRow = { client_id?: string | null; status?: string | null };

const names = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export function filterClients<T extends ClientRow>(
  rows: readonly T[],
  projects: readonly ProjectRow[],
  sort: ClientSort,
  hasOpen: OpenProjectFilter,
): T[] {
  const active = new Set<string>();
  if (hasOpen !== "any") {
    for (const project of projects) {
      if (project.status === "active" && project.client_id != null) {
        active.add(project.client_id);
      }
    }
  }

  const visible = rows.filter(
    row => hasOpen === "any" || active.has(row.id) === (hasOpen === "yes"),
  );

  return visible.sort((a, b) => {
    if (sort === "recent" || sort === "oldest") {
      // Missing or invalid dates follow all dated clients in either direction.
      const left = Date.parse(a.updated_at ?? "");
      const right = Date.parse(b.updated_at ?? "");
      const missing = Number(Number.isNaN(left)) - Number(Number.isNaN(right));
      if (missing) return missing;
      const difference = sort === "recent" ? right - left : left - right;
      if (difference) return difference;
    }

    const byName = names.compare(a.name ?? "", b.name ?? "");
    if (byName) return sort === "za" ? -byName : byName;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
