/**
 * Search-friendly listing URLs. Property type and location are path segments, so every
 * combination is its own indexable page with its own title and canonical URL:
 *
 *   /properties                                   all properties
 *   /properties/apartment                         a property type
 *   /properties/in/ghaziabad                      a city
 *   /properties/in/ghaziabad/sauryapur            a locality
 *   /properties/apartment/in/ghaziabad            a type in a city
 *   /properties/apartment/in/ghaziabad/sauryapur  a type in a locality
 *
 * Other filters (budget, BHK, availability, keyword, sort, page) stay query parameters.
 * The older /properties?city=…&locality=… links keep working; their canonical URL is the path form.
 */
export function listingCommands(category?: string | null, city?: string | null, locality?: string | null): string[] {
  const commands = ['/properties'];
  if (category) commands.push(category);
  if (city) {
    commands.push('in', city);
    if (locality) commands.push(locality);
  }
  return commands;
}

/** Same as {@link listingCommands}, as a site-relative path. */
export function listingPath(category?: string | null, city?: string | null, locality?: string | null): string {
  return listingCommands(category, city, locality).join('/');
}
