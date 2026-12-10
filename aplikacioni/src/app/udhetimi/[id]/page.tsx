import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { gjejUdhetimin } from "@/lib/udhetimet";
import Vendtakimi from "@/components/Vendtakimi";
import RuajUdhëtimin from "@/components/RuajUdhëtimin";
import GjendjaUdhetimi from "@/components/GjendjaUdhetimi";

export const dynamic = "force-dynamic";

export default async function Detajet({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const udhetimResult = gjejUdhetimin(id).then(
    (udhetim) => ({ ok: true as const, udhetim }),
    () => ({ ok: false as const })
  );
  const [result, session] = await Promise.all([
    udhetimResult,
    getServerSession(authOptions),
  ]);

  if (!result.ok) {
    return (
      <main>
        <h1>RideShare</h1>
        <p role="alert">
          Nuk u lidhëm me databazën. Provo përsëri.
        </p>
        <Link href="/">← Kthehu te lista</Link>
      </main>
    );
  }

  const udhetim = result.udhetim;
  if (!udhetim) notFound();

  return (
    <main>
      <Link href="/">← Kthehu te lista</Link>
      <h1>{udhetim.nisja} – {udhetim.destinacioni}</h1>
      <p>ID {udhetim.id} · Ora: {udhetim.ora}</p>
      <p>Vendtakimi: {udhetim.vendtakimi}</p>
      <p>Vende të lira: {udhetim.vende}</p>

      <GjendjaUdhetimi
        initialTrip={udhetim}
        authenticated={Boolean(session?.user?.id)}
      />
      <RuajUdhëtimin udhetimId={udhetim.id} />
      <Vendtakimi />
    </main>
  );
}
