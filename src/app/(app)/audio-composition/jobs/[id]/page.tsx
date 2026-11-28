import { Suspense } from "react";
import { Loader2 } from "lucide-react";

import JobDetailsClient from "./job-details-client";

export default async function JobDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[600px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
        </div>
      }
    >
      <JobDetailsClient jobId={id} />
    </Suspense>
  );
}
