
import Link from "next/link";
import { notFound } from "next/navigation";
import { gjejUdhetimin } from "@/lib/udhetimet";

export const dynamic = "force-dynamic";

export default async function Kerkesa({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let udhetim;

  try {
    udhetim = await gjejUdhetimin(id);
  } catch {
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

  if (!udhetim) notFound();

  return (
    <main>
      <Link href={`/udhetimi/${id}`}>← Kthehu te detajet</Link>

      {udhetim.vende > 0 ? (
        <>
          <h1>Kërkesa ruhet në server</h1>
          <p>Kthehu te udhëtimi për të dërguar kërkesën dhe për të lexuar gjendjen live.</p>
          <Link className="action" href={`/udhetimi/${id}`}>Hap udhëtimin</Link>
        </>
      ) : (
        <h1>Nuk ka vende të lira.</h1>
      )}
    </main>
  );
}
