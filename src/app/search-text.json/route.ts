import { getSearchText } from '@/lib/search';

/**
 * Article text for the search boxes, written to out/search-text.json at build
 * time. A separate static file so only visitors who search download it.
 */
export const dynamic = 'force-static';

export function GET() {
  return Response.json(getSearchText());
}
