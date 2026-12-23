import { Suspense } from "react";
import { MaterialDetail } from "@/components/passit/MaterialDetail";

export default function PassItDetailPage() {
  return (
    <Suspense fallback={<div className="page-bg min-h-screen" />}>
      <MaterialDetail />
    </Suspense>
  );
}
