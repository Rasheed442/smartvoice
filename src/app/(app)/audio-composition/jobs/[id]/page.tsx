import { Suspense } from "react";

import { MusicLoader } from "@/components/MusicLoader";
import JobDetailsClient from "./job-details-client";

export default async function JobDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[600px] items-center justify-center">
          <MusicLoader label="Loading composition" />
        </div>
      }
    >
      <JobDetailsClient jobId={id} />
    </Suspense>
  );
}
