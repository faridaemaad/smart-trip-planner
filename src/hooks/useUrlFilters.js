import { useCallback, useEffect, useState } from 'react';

// Read ?q=museum&tag=Food&tag=Hotel from the address bar.
function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return { q: params.get('q') ?? '', tags: params.getAll('tag') };
}

// Keeps the search text and the selected tags in sync with the URL.
// The filters are NOT part of the saved trip, so refreshing or sharing the URL keeps the view.
export function useUrlFilters() {
  const [filters, setFilters] = useState(readFiltersFromUrl);

  // State -> URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    filters.tags.forEach((tag) => params.append('tag', tag));
    const search = params.toString();
    const newUrl = window.location.pathname + (search ? `?${search}` : '');
    if (newUrl !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, '', newUrl);
    }
  }, [filters]);

  // URL -> state (for example when the user presses the browser back button)
  useEffect(() => {
    const handlePopState = () => setFilters(readFiltersFromUrl());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setQuery = useCallback((q) => setFilters((old) => ({ ...old, q })), []);

  const toggleTag = useCallback((tag) => {
    setFilters((old) => ({
      ...old,
      tags: old.tags.includes(tag) ? old.tags.filter((t) => t !== tag) : [...old.tags, tag],
    }));
  }, []);

  const clearFilters = useCallback(() => setFilters({ q: '', tags: [] }), []);

  return { filters, setQuery, toggleTag, clearFilters };
}
