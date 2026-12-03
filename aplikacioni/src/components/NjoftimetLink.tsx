"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Notification = {
  id: string;
  kerkesa_id: string;
};

type InboxResponse = {
  notifications: Notification[];
  unreadCount: number;
  error?: string;
};

export default function NjoftimetLink() {
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [newNotifications, setNewNotifications] = useState<Notification[]>([]);
  const knownIds = useRef<Set<string> | null>(null);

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

        const notifications = data.notifications ?? [];
        if (knownIds.current === null) {
          knownIds.current = new Set(notifications.map(({ id }) => id));
        } else {
          const unseen = notifications.filter(({ id }) => !knownIds.current?.has(id));
          if (unseen.length > 0) {
            setNewNotifications((current) => [...current, ...unseen]);
          }
          for (const notification of notifications) knownIds.current.add(notification.id);
        }
        setSignedIn(true);
        setUnreadCount(Number(data.unreadCount));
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

  return (
    <nav className="notification-nav" aria-label="Njoftimet">
      {signedIn === false ? (
        <Link href="/panel">Hyr për njoftime</Link>
      ) : (
        <Link href="/njoftimet">
          Njoftimet{unreadCount === null ? "" : ` · ${unreadCount} të palexuara`}
        </Link>
      )}
      {error && <span role="alert">{error}</span>}
      {newNotifications[0] && (
        <p className="notification-toast" role="status">
          Përgjigje e re për kërkesën #{newNotifications[0].kerkesa_id}.{" "}
          <Link
            href={`/njoftimet/${encodeURIComponent(newNotifications[0].id)}`}
            onClick={() => setNewNotifications((current) => current.slice(1))}
          >
            Hape
          </Link>{" "}
          <button type="button" onClick={() => setNewNotifications((current) => current.slice(1))}>
            Mbyll
          </button>
        </p>
      )}
    </nav>
  );
}
