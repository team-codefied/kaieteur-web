import { createApiClient } from '@kaieteur/shared';
import { site } from './config.ts';

/** Browser-side client (islands). */
export const api = createApiClient({ baseUrl: site.apiUrl });

/** Server-side client (Astro pages). Uses the internal URL when the API is on a private network. */
export const serverApi = createApiClient({
  baseUrl: (import.meta.env.API_URL as string | undefined) || site.apiUrl,
  timeoutMs: 5000,
});
