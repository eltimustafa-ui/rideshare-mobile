import Link from "next/link";
import DetajiNjoftimit from "@/components/DetajiNjoftimit";

export const dynamic = "force-dynamic";

export default async function NjoftimiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main>
      <Link href="/njoftimet">← Kthehu te njoftimet</Link>
      <DetajiNjoftimit key={id} notificationId={id} />
    </main>
  );
}
