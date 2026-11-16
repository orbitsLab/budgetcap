/** Replaces the current URL's query string without a navigation. */
export function replaceQuery(params: URLSearchParams) {
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    query ? `?${query}` : window.location.pathname,
  );
}
