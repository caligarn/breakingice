"use client";

import { QRCodeSVG } from "qrcode.react";

export default function QRJoin({ url, label }: { url: string; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-2xl bg-bone p-4">
        <QRCodeSVG value={url} size={208} bgColor="#f5f1ea" fgColor="#0a0a0a" />
      </div>
      {label ? <p className="text-sm text-bone/60">{label}</p> : null}
      <p className="break-all text-center text-xs text-bone/40">{url}</p>
    </div>
  );
}
