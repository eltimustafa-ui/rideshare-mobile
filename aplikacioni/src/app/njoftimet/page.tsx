import Link from "next/link";
import ListaNjoftimeve from "@/components/ListaNjoftimeve";

export const dynamic = "force-dynamic";

export default function NjoftimetPage() {
  return (
    <main>
      <Link href="/">← Kthehu te udhëtimet</Link>
      <h1>Njoftimet e mia</h1>
      <ListaNjoftimeve />
    </main>
  );
}
