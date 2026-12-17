"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const base64Safe = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64Safe);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function PushSubscribe() {
  const [status, setStatus] = useState<"idle" | "loading" | "on" | "unsupported" | "error">(
    "idle",
  );
  const [detail, setDetail] = useState<string | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
    }
  }, []);

  async function enable() {
    setStatus("loading");
    setDetail(null);
    try {
      const vapidRes = await fetch("/api/push/vapid");
      if (!vapidRes.ok) {
        setStatus("error");
        setDetail("Push is not configured on the server yet (VAPID keys).");
        return;
      }
      const { publicKey } = (await vapidRes.json()) as { publicKey: string };

      const reg = await navigator.serviceWorker.register("/sw.js");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("error");
        setDetail("Notification permission was denied.");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const json = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      if (!res.ok) throw new Error("Subscribe failed");
      setStatus("on");
      setDetail("Browser notifications enabled for this device.");
    } catch (e) {
      setStatus("error");
      setDetail(e instanceof Error ? e.message : "Could not enable push.");
    }
  }

  if (status === "unsupported") {
    return (
      <p className="text-sm text-stone-500">
        Browser push is not supported in this browser.
      </p>
    );
  }

  return (
    <div className="card card-pad">
      <h2 className="font-display font-semibold text-village-navy">Browser notifications</h2>
      <p className="mt-1 text-sm text-village-navy/65">
        Get alerts when your registration is approved or when managers need your attention.
      </p>
      {status === "on" ? (
        <p className="mt-3 text-sm text-green-800">{detail ?? "Enabled."}</p>
      ) : (
        <button
          type="button"
          onClick={enable}
          disabled={status === "loading"}
          className="btn-primary mt-3 disabled:opacity-60"
        >
          {status === "loading" ? "Enabling…" : "Enable push notifications"}
        </button>
      )}
      {detail && status === "error" ? (
        <p className="mt-2 text-sm text-red-700">{detail}</p>
      ) : null}
    </div>
  );
}