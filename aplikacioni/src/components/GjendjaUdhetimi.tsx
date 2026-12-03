"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Hyrja from "@/components/Hyrja";

type Trip = {
  id: string;
  nisja: string;
  destinacioni: string;
  ora: string;
  vendtakimi: string;
  vende: number;
};

type Request = {
  id: string;
  udhetari_emri: string;
  status: "nepritje" | "pranuar";
} | null;

export default function GjendjaUdhetimi({
  initialTrip,
  authenticated,
}: {
  initialTrip: Trip;
  authenticated: boolean;
}) {
  const [trip, setTrip] = useState(initialTrip);
  const [owner, setOwner] = useState<boolean | null>(null);
  const [request, setRequest] = useState<Request>(null);
  const [offline, setOffline] = useState(false);
  const [action, setAction] = useState("");
  const [message, setMessage] = useState("");
  const reading = useRef(false);
  const mounted = useRef(true);

  const lex = useCallback(async () => {
    if (!authenticated) return;
    if (reading.current) return;
    reading.current = true;
    try {
      const response = await fetch(`/api/udhetimet/${encodeURIComponent(initialTrip.id)}/gjendja`, {
        cache: "no-store",
      });
      if (!response.ok) {
        if (response.status === 401) throw new Error("login");
        throw new Error("lexim");
      }
      const data = await response.json();
      if (!mounted.current) return;
      setTrip(data.trip);
      setOwner(data.owner);
      setRequest(data.request);
      setOffline(false);
    } catch {
      if (mounted.current) setOffline(true);
    } finally {
      reading.current = false;
    }
  }, [authenticated, initialTrip.id]);

  useEffect(() => {
    mounted.current = true;
    const initial = window.setTimeout(() => void lex(), 0);
    const timer = window.setInterval(() => void lex(), 5000);
    return () => {
      mounted.current = false;
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [lex]);

  async function vepro(veprim: "kerkese" | "prano", kerkesaId?: string) {
    if (offline) return;
    setAction(veprim);
    setMessage(veprim === "kerkese" ? "Po dërgohet kërkesa..." : "Po ruhet pranimi...");
    try {
      const response = await fetch(`/api/udhetimet/${encodeURIComponent(trip.id)}/gjendja`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ veprim, ...(kerkesaId ? { kerkesaId } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Veprimi dështoi.");
      setMessage(veprim === "kerkese" ? "Kërkesa u dërgua" : "Pranimi u ruajt");
      await lex();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Veprimi dështoi.");
    } finally {
      setAction("");
    }
  }

  const statusRequest = request?.status === "pranuar" ? "U pranua" : request?.status === "nepritje" ? "Në pritje" : "Pa kërkesë";

  return (
    <section>
      {offline && (
        <p role="alert" className="offline">
          Po rilidhemi · të dhënat mund të jenë të vjetra
          <br />Veprimet që kërkojnë rrjet janë të bllokuara
        </p>
      )}
      <p>Vende të lira: <strong>{trip.vende}</strong></p>
      <p>Statusi: <strong>{trip.vende > 0 ? "Aktiv" : "Plot"}</strong></p>

      {!authenticated ? (
        <section aria-label="Hyrja e udhëtarit">
          <h2>Dëshiron të kërkosh një vend?</h2>
          <p>Hyr me GitHub. Llogaria e re regjistrohet automatikisht si udhëtar.</p>
          <Hyrja
            brenda={false}
            callbackUrl={`/udhetimi/${encodeURIComponent(initialTrip.id)}`}
          />
        </section>
      ) : owner === null ? (
        <p role="status">Po lexohet roli dhe kërkesa nga serveri...</p>
      ) : owner ? (
        <section aria-label="Kërkesa e udhëtarit">
          <h2>KËRKESA E UDHËTARIT</h2>
          {request ? (
            <>
              <p>{request.udhetari_emri} · <strong>{statusRequest}</strong></p>
              {request.status === "nepritje" && (
                <button
                  className="action"
                  type="button"
                  disabled={Boolean(action) || offline || trip.vende <= 0}
                  onClick={() => void vepro("prano", request.id)}
                >
                  {action === "prano" ? "Po ruhet..." : "Prano kërkesën"}
                </button>
              )}
              {request.status === "pranuar" && <p>Pranimi u ruajt</p>}
            </>
          ) : (
            <p>Pa kërkesë</p>
          )}
        </section>
      ) : (
        <section aria-label="Kërkesa ime">
          <h2>KËRKESA IME</h2>
          {request ? (
            <>
              <p><strong>{statusRequest}</strong></p>
              <p>{request.status === "pranuar" ? "Vendi u konfirmua" : "Kërkesa u dërgua"}</p>
            </>
          ) : (
            <>
              <p><strong>Pa kërkesë</strong></p>
              <button
                className="action"
                type="button"
                disabled={Boolean(action) || offline || trip.vende <= 0}
                onClick={() => void vepro("kerkese")}
              >
                {action === "kerkese" ? "Po dërgohet..." : "Kërko një vend"}
              </button>
            </>
          )}
        </section>
      )}

      {message && <p role="status">{message}</p>}
      <p>Gjendja u lexua nga serveri</p>
      <p>Përditësim automatik çdo 5 sekonda</p>
      <Link href="/">← Kthehu te lista</Link>
    </section>
  );
}
