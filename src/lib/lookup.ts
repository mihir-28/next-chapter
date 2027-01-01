export interface FoundBook {
  key: string;
  title: string;
  author: string;
  coverUrl?: string;
}

/** Finds books by title in Open Library, a free public catalogue. Only the typed words are sent. */
export async function findInCatalogue(text: string, signal: AbortSignal): Promise<FoundBook[]> {
  const query = new URLSearchParams({ q: text, fields: "key,title,author_name,cover_i", limit: "4" });
  const response = await fetch(`https://openlibrary.org/search.json?${query}`, { signal });
  if (!response.ok) return [];
  const { docs } = (await response.json()) as { docs?: { key: string; title: string; author_name?: string[]; cover_i?: number }[] };
  return (docs ?? []).filter((item) => item.title).map((item) => ({
    key: item.key,
    title: item.title,
    author: item.author_name?.[0] ?? "",
    coverUrl: item.cover_i ? `https://covers.openlibrary.org/b/id/${item.cover_i}-L.jpg` : undefined,
  }));
}
