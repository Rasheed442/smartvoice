import type { ReactNode } from "react";

// This route renders entirely on the client (useParams + React Query), so it
// can't produce an instant static shell. Opt out of instant-navigation
// validation for this segment.
export const instant = false;

export default function CompositionJobLayout({ children }: { children: ReactNode }) {
  return children;
}
