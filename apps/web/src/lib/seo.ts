import { useEffect } from 'react';

/**
 * Keeps the tab title and meta description right while people navigate inside the app.
 * The first load already has correct tags: the API injects them into the HTML for every URL.
 */
export function useSeo(title: string, description?: string): void {
  useEffect(() => {
    document.title = title;
    if (description === undefined) return;
    let tag = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'description';
      document.head.append(tag);
    }
    tag.content = description;
  }, [title, description]);
}
