import { Suspense } from "react";
import { MaterialDetail } from "@/components/passit/MaterialDetail";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MaterialDetail id={id} />;
}

export default function PassItDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="page-bg min-h-screen" />}>
      <Detail params={params} />
    </Suspense>
  );
}
