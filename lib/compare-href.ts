/** Address of a comparison. Kept apart from the store so server pages can use it. */
export function compareHref(ids: string[]) {
  return `/compare/?m=${ids.map(encodeURIComponent).join(",")}`;
}
