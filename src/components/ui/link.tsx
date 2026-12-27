import NextLink from "next/link";
import type { ComponentProps } from "react";

/** Client navigation without automatic prefetching, which multiplied requests on every page. */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
