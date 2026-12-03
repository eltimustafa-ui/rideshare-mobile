"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Notification = {
  id: string;
  kerkesa_id: string;
  lloji: "pranuar" | "refuzuar";
  krijuar_ne: string;
  lexuar_ne: string | null;
  udhetimi_id: string;
  status: "nepritje" | "pranuar";
  nisja: string;
  destinacioni: string;
  ora: string;
};

type InboxResponse = {
  notifications: Notification[];
  unreadCount: number;
  error?: string;
};

export default function ListaNjoftimeve() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    let reading = false;

    async function readInbox() {
      if (reading) return;
      reading = true;
      try {
        const response = await fetch("/api/njoftimet", { cache: "no-store" });
        const data = await response.json() as InboxResponse;
        if (!active) return;
        if (response.status === 401) {
          setSignedIn(false);
          setError("");
          return;
        }
        if (!response.ok) throw new Error(data.error || "Njoftimet nuk mund të lexohen.");

        setNotifications(data.notifications ?? []);
        setUnreadCount(Number(data.unreadCount));
        setSignedIn(true);
        setError("");
      } catch (readError) {
        if (active) {
          setError(readError instanceof Error ? readError.message : "Njoftimet nuk mund të lexohen.");
        }
      } finally {
        reading = false;
      }
    }

    void readInbox();
    const timer = window.setInterval(() => void readInbox(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  if (signedIn === false) {
    return (
      <p>
        Hyr me GitHub për të parë njoftimet.{" "}
        <Link href="/panel">Hyr në llogari</Link>
      </p>
    );
  }

  return (
    <section aria-label="Historia e njoftimeve">
      <p role="status">Të palexuara: <strong>{unreadCount}</strong></p>
      {error && <p role="alert">{error}</p>}
      {notifications.length === 0 ? (
        signedIn === null ? <p>Po lexohen njoftimet...</p> : <p>Nuk ke njoftime.</p>
      ) : (
        <>
          <ul className="notification-list">
            {notifications.map((notification) => (
              <li key={notification.id} className="trip-card">
                <p>
                  {notification.lloji === "pranuar"
                    ? "Shoferi e pranoi kërkesën"
                    : "Shoferi e refuzoi kërkesën"}
                  {!notification.lexuar_ne && <strong> · E palexuar</strong>}
                </p>
                <p>
                  Kërkesa #{notification.kerkesa_id} · Udhëtimi {notification.udhetimi_id}
                </p>
                <p>{notification.nisja} – {notification.destinacioni} · {notification.ora}</p>
                <Link
                  className="action"
                  href={`/njoftimet/${encodeURIComponent(notification.id)}`}
                >
                  Hap kërkesën e saktë
                </Link>
                <time dateTime={notification.krijuar_ne}>
                  {new Date(notification.krijuar_ne).toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
          {notifications.length === 100 && (
            <p>Shfaqen 100 njoftimet e fundit.</p>
          )}
        </>
      )}
    </section>
  );
}
