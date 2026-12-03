"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type NotificationDetail = {
  id: string;
  kerkesa_id: string;
  lloji: "pranuar" | "refuzuar";
  krijuar_ne: string;
  lexuar_ne: string | null;
  status: "nepritje" | "pranuar";
  udhetimi_id: string;
  nisja: string;
  destinacioni: string;
  ora: string;
  vendtakimi: string;
  vende: number;
};

type DetailResponse = {
  notification?: NotificationDetail;
  lexuar_ne?: string;
  error?: string;
};

export default function DetajiNjoftimit({
  notificationId,
}: {
  notificationId: string;
}) {
  const [notification, setNotification] = useState<NotificationDetail | null>(null);
  const [readState, setReadState] = useState<"loading" | "saving" | "saved" | "failed">("loading");
  const [error, setError] = useState("");

  async function markAsRead(id: string, signal?: AbortSignal) {
    setReadState("saving");
    setError("");
    try {
      const response = await fetch(`/api/njoftimet/${encodeURIComponent(id)}`, {
        method: "POST",
        signal,
      });
      const data = await response.json() as DetailResponse;
      if (!response.ok) throw new Error(data.error || "Njoftimi nuk u shënua si i lexuar.");
      setNotification((current) => current
        ? { ...current, lexuar_ne: data.lexuar_ne ?? current.lexuar_ne }
        : current);
      setReadState("saved");
    } catch (markError) {
      if (markError instanceof DOMException && markError.name === "AbortError") return;
      setError(markError instanceof Error ? markError.message : "Njoftimi nuk u shënua si i lexuar.");
      setReadState("failed");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function loadNotification() {
      try {
        const response = await fetch(
          `/api/njoftimet/${encodeURIComponent(notificationId)}`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json() as DetailResponse;
        if (!response.ok || !data.notification) {
          throw new Error(data.error || "Njoftimi nuk mund të hapet.");
        }
        if (controller.signal.aborted) return;

        setNotification(data.notification);
        if (data.notification.lexuar_ne) {
          setReadState("saved");
        } else {
          await markAsRead(notificationId, controller.signal);
        }
      } catch (loadError) {
        if (loadError instanceof DOMException && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Njoftimi nuk mund të hapet.");
        setReadState("failed");
      }
    }
    void loadNotification();
    return () => controller.abort();
  }, [notificationId]);

  if (!notification) {
    return error
      ? <p role="alert">{error} <Link href="/njoftimet">Kthehu te njoftimet</Link></p>
      : <p role="status">Po hapet njoftimi...</p>;
  }

  return (
    <article>
      <h1>Kërkesa #{notification.kerkesa_id} · udhëtimi {notification.udhetimi_id}</h1>
      <h2>{notification.nisja} – {notification.destinacioni}</h2>
      <p>Nisja: {notification.ora} · Vendtakimi: {notification.vendtakimi}</p>
      <p>
        Përgjigjja:{" "}
        <strong>
          {notification.lloji === "pranuar" ? "Shoferi e pranoi kërkesën" : "Shoferi e refuzoi kërkesën"}
        </strong>
      </p>
      <p>Statusi i kërkesës: <strong>{notification.status === "pranuar" ? "U pranua" : "Në pritje"}</strong></p>
      <p>Vende të lira: <strong>{notification.vende}</strong></p>
      {readState === "saved" ? (
        <p role="status">Njoftimi u shënua si i lexuar.</p>
      ) : readState === "saving" ? (
        <p role="status">Po ruhet leximi në server...</p>
      ) : (
        <div>
          <p role="alert">{error || "Njoftimi mbetet i palexuar."}</p>
          <button type="button" className="action" onClick={() => void markAsRead(notification.id)}>
            Provo përsëri shënimin si të lexuar
          </button>
        </div>
      )}
      <p><Link href="/njoftimet">Kthehu te lista e njoftimeve</Link></p>
      <p><Link href={`/udhetimi/${encodeURIComponent(notification.udhetimi_id)}`}>Hap udhëtimin</Link></p>
    </article>
  );
}
