import { Suspense } from "react";
import { AthleteDetail } from "@/app/athlete-detail";

export default function AthletePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="detail-shell detail-loading" role="status">Carregando atleta…</main>}>
      <AthleteRoute params={params} />
    </Suspense>
  );
}

async function AthleteRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AthleteDetail athleteId={id} />;
}
