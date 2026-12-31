import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * The site's link. It does not fetch pages just because a link scrolled into view, which used to
 * queue dozens of downloads on every page. FastNav loads the right page the moment someone
 * points at it instead.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} prefetch={false} />;
}
