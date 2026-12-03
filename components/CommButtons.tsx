"use client";
import { MessageCircle, MessageSquareText, Phone, PhoneCall } from "lucide-react";
import { smsLink, telLink, waLink } from "@/lib/helpers";

type Kind = "wa" | "call" | "wacall" | "sms";

/** Opens WhatsApp / the dialer / the messages app. Nothing is sent automatically. */
export default function CommButtons({
  phone,
  message,
  only,
  waLabel = "WhatsApp",
}: {
  phone: string;
  message?: string;
  only?: Kind[];
  waLabel?: string;
}) {
  const show = (k: Kind) => !only || only.includes(k);
  const base = "inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition";
  return (
    <div className="flex flex-wrap gap-2">
      {show("wa") && (
        <a className={`${base} bg-sage-100 text-sage-700 hover:bg-sage-200`} href={waLink(phone, message)} target="_blank" rel="noreferrer">
          <MessageCircle size={16} /> {waLabel}
        </a>
      )}
      {show("call") && (
        <a className={`${base} bg-sky-100 text-sky-700 hover:bg-sky-200`} href={telLink(phone)}>
          <Phone size={16} /> Call
        </a>
      )}
      {show("wacall") && (
        <a className={`${base} bg-brand-100 text-brand-700 hover:bg-brand-200`} href={waLink(phone)} target="_blank" rel="noreferrer">
          <PhoneCall size={16} /> WhatsApp call
        </a>
      )}
      {show("sms") && (
        <a className={`${base} bg-stone-100 text-stone-700 hover:bg-stone-200`} href={smsLink(phone, message)}>
          <MessageSquareText size={16} /> SMS
        </a>
      )}
    </div>
  );
}
