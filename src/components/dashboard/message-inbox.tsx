"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  attachDemoFileAction,
  blockConversationAction,
  markThreadRead,
  removeAttachmentAction,
  reportConversationAction,
  respondToOfferAction,
  sendOfferAction,
} from "@/lib/actions/deals";
import { sendMessage } from "@/lib/actions/marketplace";
import { isOffPlatformPaymentRequest, OFF_PLATFORM_GUIDANCE, offPlatformWarnings, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";
import { formatPkrFromPaisa, quoteSettlementFromPaisa } from "@/lib/money/settlement";
import { DEAL_STATUS_LABELS, DEMO_MONEY_NOTICE, type DealOffer, type DealRecord } from "@/lib/deals/types";
import { Button } from "@/components/ui/button";
import { DealActions } from "@/components/dashboard/deal-actions";
import type { Conversation, Message } from "@/types";

function CounterOfferForm({
  deal,
  offer,
  onError,
}: {
  deal: DealRecord;
  offer?: DealOffer;
  onError: (message: string) => void;
}) {
  const router = useRouter();
  const basePaisa = offer?.basePaisa ?? deal.quote?.basePaisa;
  const [amount, setAmount] = useState(basePaisa ? String(basePaisa / 100) : "");
  const [startAt, setStartAt] = useState(toKarachiInput(offer?.startAt || deal.sessionStartAt));
  const [endAt, setEndAt] = useState(toKarachiInput(offer?.endAt || deal.sessionEndAt));
  const [terms, setTerms] = useState(offer?.terms || "Fixed demonstration terms. No patient information.");
  const previewQuote = quoteSettlementFromPaisa(Math.round(Number(amount) * 100));

  return (
    <form
      className="mt-4 grid gap-2 rounded-xl border border-[#E5EAE9] p-3 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        void sendOfferAction({
          dealId: deal.id,
          amountRupees: Number(amount),
          startAt: fromKarachiInput(startAt),
          endAt: fromKarachiInput(endAt),
          terms,
        }).then((result) => {
          if (!result.success) onError(result.error || "The offer could not be sent.");
          else router.refresh();
        });
      }}
    >
      <label className="text-sm text-[#102A36]">
        Counter or send a fixed price (PKR)
        <input id="clinova-offer-amount" className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <label className="text-sm text-[#102A36]">
        Start, Pakistan time
        <input type="datetime-local" className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={startAt} onChange={(event) => setStartAt(event.target.value)} />
      </label>
      <label className="text-sm text-[#102A36]">
        End, Pakistan time
        <input type="datetime-local" className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={endAt} onChange={(event) => setEndAt(event.target.value)} />
      </label>
      <label className="text-sm text-[#102A36] sm:col-span-2">
        Terms
        <input className="mt-1 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={terms} onChange={(event) => setTerms(event.target.value)} />
      </label>
      {offer?.extras.length ? <p className="text-sm text-[#64748B] sm:col-span-2">Included extras stay on this offer: {offer.extras.join(", ")}</p> : null}
      {previewQuote ? (
        <p className="text-sm text-[#64748B] sm:col-span-2">
          Payer fee {formatPkrFromPaisa(previewQuote.payerFeePaisa)} · Deposit {formatPkrFromPaisa(previewQuote.depositPaisa)} · Recipient fee {formatPkrFromPaisa(previewQuote.recipientFeePaisa)} · Payout {formatPkrFromPaisa(previewQuote.payoutPaisa)}
        </p>
      ) : (
        <p className="text-sm text-[#B45309] sm:col-span-2">Enter a fixed price greater than zero to preview both fees.</p>
      )}
      <Button type="submit">Send offer</Button>
    </form>
  );
}

function karachiTime(iso: string): string {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function toKarachiInput(iso: string): string {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value || "";
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}`;
}

function fromKarachiInput(value: string): string {
  return new Date(`${value}:00+05:00`).toISOString();
}

export function MessageInbox({
  conversations,
  messages,
  currentUserId,
  deals,
  offers,
  initialConversationId,
  paymentsBase,
  partyNames,
}: {
  conversations: Conversation[];
  messages: Message[];
  currentUserId: string;
  deals: DealRecord[];
  offers: DealOffer[];
  initialConversationId?: string;
  paymentsBase: string;
  partyNames?: Record<string, { clinic: string; practitioner: string }>;
}) {
  const router = useRouter();
  const [activeId, setActiveId] = useState(initialConversationId || conversations[0]?.id || "");
  const [query, setQuery] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [warning, setWarning] = useState<string[]>([]);
  const [mobileThread, setMobileThread] = useState(Boolean(initialConversationId));

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return conversations.filter((conversation) => !needle || conversation.subject.toLowerCase().includes(needle));
  }, [conversations, query]);

  const thread = useMemo(
    () => messages.filter((message) => message.conversationId === activeId),
    [messages, activeId],
  );
  const deal = deals.find((item) => item.conversationId === activeId);
  const activeOffer = offers.find((item) => item.id === deal?.activeOfferId);
  const draftKey = `clinova-draft:${activeId}`;
  const paymentBlocked = isOffPlatformPaymentRequest(body);
  const visibleWarnings = paymentBlocked ? [PAYMENT_REQUEST_BLOCKED] : warning;

  useEffect(() => {
    if (!activeId) return;
    void markThreadRead(activeId);
  }, [activeId]);

  useEffect(() => {
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("clinova-demo-messages");
    const onStorage = () => router.refresh();
    channel?.addEventListener("message", onStorage);
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 15000);
    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
      window.clearInterval(timer);
    };
  }, [router]);

  if (conversations.length === 0) {
    return <p className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">No demonstration conversations yet.</p>;
  }

  async function submit(force = false) {
    if (isOffPlatformPaymentRequest(body)) {
      setWarning([PAYMENT_REQUEST_BLOCKED]);
      setError(PAYMENT_REQUEST_BLOCKED);
      return;
    }
    const warnings = offPlatformWarnings(body);
    if (warnings.length && !force) {
      setWarning(warnings);
      return;
    }
    setPending(true);
    setError("");
    const result = await sendMessage({ conversationId: activeId, body });
    setPending(false);
    if (!result.success) {
      setError(result.error || "The message could not be saved. You can retry.");
      return;
    }
    localStorage.removeItem(draftKey);
    setBody("");
    setWarning([]);
    new BroadcastChannel("clinova-demo-messages").postMessage("updated");
    router.refresh();
  }

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[18rem_1fr]">
      <div className={`min-w-0 space-y-2 ${mobileThread ? "hidden lg:block" : ""}`}>
        <label className="sr-only" htmlFor="conversation-search">Search conversations</label>
        <input
          id="conversation-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search conversations"
          className="h-11 w-full rounded-xl border border-[#E5EAE9] px-3 text-sm"
        />
        {visible.map((conversation) => {
          const last = [...messages].reverse().find((message) => message.conversationId === conversation.id);
          const unread = messages.filter((message) => message.conversationId === conversation.id && !message.readBy.includes(currentUserId)).length;
          return (
            <button
              key={conversation.id}
              type="button"
              onClick={() => {
                setActiveId(conversation.id);
                setBody(localStorage.getItem(`clinova-draft:${conversation.id}`) || "");
                setMobileThread(true);
              }}
              className={`w-full rounded-xl border px-3 py-3 text-left text-sm ${activeId === conversation.id ? "border-[#087F78] bg-[#DDF3EE] text-[#102A36]" : "border-[#E5EAE9] bg-white text-[#64748B]"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#102A36]">{conversation.subject}</span>
                {unread ? <span className="rounded-full bg-[#087F78] px-2 py-0.5 text-xs text-white">{unread}</span> : null}
              </span>
              <span className="mt-1 block truncate">{last?.body || "No messages yet"}</span>
              <span className="mt-1 block text-xs">{karachiTime(conversation.updatedAt)} PKT</span>
            </button>
          );
        })}
      </div>
      <div className={`min-w-0 rounded-2xl border border-[#E5EAE9] bg-white p-4 ${mobileThread ? "" : "hidden lg:block"}`}>
        <button type="button" className="mb-3 text-sm text-[#087F78] lg:hidden" onClick={() => setMobileThread(false)}>
          Back to conversations
        </button>
        <p className="text-xs text-[#64748B]">{DEMO_MONEY_NOTICE}</p>
        {deal ? (
          <div className="mt-3 space-y-3">
            <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm">
              <p className="font-medium text-[#102A36]">{DEAL_STATUS_LABELS[deal.status]}</p>
              {["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
                <p className="mt-1 text-[#64748B]">
                  {deal.payerUserId === currentUserId
                    ? "Agreement accepted. Fund the demonstration deposit to confirm this booking."
                    : "Waiting for the payer to fund the demonstration deposit. This is not confirmed yet."}
                </p>
              ) : null}
              <a className="text-[#087F78] hover:underline" href={`${paymentsBase}/${deal.id}`}>
                Open transaction
              </a>
            </div>
            {["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
              <DealActions deal={deal} userId={currentUserId} />
            ) : null}
          </div>
        ) : null}
        <div className="mt-4 space-y-3">
          {thread.length === 0 ? <p className="text-sm text-[#64748B]">No messages in this demonstration thread yet.</p> : null}
          {thread.map((message) => {
            const offer = message.offerId ? offers.find((item) => item.id === message.offerId) : undefined;
            const quote = offer ? quoteSettlementFromPaisa(offer.basePaisa) : null;
            const mine = message.senderId === currentUserId;
            return (
              <div key={message.id} className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${message.kind === "system" ? "mx-auto bg-[#F3F6F5] text-[#64748B]" : mine ? "ml-auto bg-[#102A36] text-white" : "bg-[#F3F6F5] text-[#102A36]"}`}>
                {offer && quote ? (
                  <div className="space-y-1">
                    <p className="font-medium">Offer version {offer.version} · {offer.status}</p>
                    {deal && partyNames?.[deal.id] ? (
                      <p>{partyNames[deal.id].clinic} · {partyNames[deal.id].practitioner}</p>
                    ) : null}
                    <p>{offer.serviceOrResource}</p>
                    <p>{offer.location}</p>
                    <p>{karachiTime(offer.startAt)} – {karachiTime(offer.endAt)} PKT</p>
                    <p>Base {formatPkrFromPaisa(offer.basePaisa)}</p>
                    <p>Payer fee {formatPkrFromPaisa(quote.payerFeePaisa)} · Deposit {formatPkrFromPaisa(quote.depositPaisa)}</p>
                    <p>Recipient fee {formatPkrFromPaisa(quote.recipientFeePaisa)} · Payout {formatPkrFromPaisa(quote.payoutPaisa)}</p>
                    <p>Extras: {offer.extras.join(", ") || "No extras"}</p>
                    <p>{offer.terms}</p>
                    {offer.status === "active" && offer.id === activeOffer?.id ? (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {offer.senderUserId !== currentUserId ? (
                          <>
                            <Button size="sm" type="button" onClick={() => respondToOfferAction(offer.id, "accepted").then((result) => { if (!result.success) setError(result.error || "The offer could not be accepted."); router.refresh(); })}>Accept offer</Button>
                            <Button size="sm" variant="outline" type="button" onClick={() => respondToOfferAction(offer.id, "declined").then((result) => { if (!result.success) setError(result.error || "The offer could not be declined."); router.refresh(); })}>Decline</Button>
                          </>
                        ) : (
                          <Button size="sm" variant="outline" type="button" onClick={() => respondToOfferAction(offer.id, "withdrawn").then(() => router.refresh())}>Withdraw offer</Button>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p>{message.body}</p>
                )}
                {message.attachment ? (
                  <span className="mt-1 block">
                    <a className="underline" href={message.attachment.href}>{message.attachment.fileName}</a>
                    {mine ? (
                      <button type="button" className="ml-2 underline" onClick={() => removeAttachmentAction(message.id).then(() => router.refresh())}>Remove</button>
                    ) : null}
                  </span>
                ) : null}
                <p className={`mt-1 text-[11px] ${mine && message.kind !== "system" ? "text-white/70" : "text-[#64748B]"}`}>
                  {message.kind === "system" ? "Clinova demo" : mine ? "You" : "Other party"} · {karachiTime(message.createdAt)} PKT
                  {message.readBy.length > 1 ? " · Read" : " · Sent"}
                </p>
              </div>
            );
          })}
        </div>
        {deal && ["proposed", "agreed", "awaiting_deposit", "funding_pending"].includes(deal.status) ? (
          <CounterOfferForm
            key={`${deal.id}:${activeOffer?.id || "none"}:${activeOffer?.version || 0}`}
            deal={deal}
            offer={activeOffer}
            onError={setError}
          />
        ) : null}
        {visibleWarnings.length ? (
          <div className="mt-4 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-3 text-sm text-[#102A36]">
            {visibleWarnings.map((item) => <p key={item}>{item}</p>)}
            <p className="mt-2">{OFF_PLATFORM_GUIDANCE}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => { setWarning([]); setBody(""); }}>Edit message</Button>
              {paymentBlocked || warning.includes(PAYMENT_REQUEST_BLOCKED) ? (
                <Button type="button" onClick={() => { setWarning([]); setBody(""); document.getElementById("clinova-offer-amount")?.focus(); }}>Use in-platform offer</Button>
              ) : (
                <Button type="button" onClick={() => void submit(true)}>Send anyway</Button>
              )}
            </div>
          </div>
        ) : null}
        <form
          className="mt-4 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="sr-only" htmlFor="demo-message">Message</label>
          <textarea
            id="demo-message"
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              localStorage.setItem(draftKey, event.target.value);
            }}
            maxLength={2000}
            placeholder="Write a demonstration message"
            className="min-h-24 rounded-xl border border-[#E5EAE9] px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending || !activeId || paymentBlocked}>{pending ? "Sending…" : "Send"}</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                attachDemoFileAction({
                  conversationId: activeId,
                  fileName: "sample-room.png",
                  mimeType: "image/png",
                  sizeBytes: 1200,
                }).then(() => router.refresh())
              }
            >
              Attach demo image
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                attachDemoFileAction({
                  conversationId: activeId,
                  fileName: "sample-note.pdf",
                  mimeType: "application/pdf",
                  sizeBytes: 800,
                }).then(() => router.refresh())
              }
            >
              Attach demo PDF
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                const conversation = conversations.find((item) => item.id === activeId);
                const other = conversation?.participantIds.find((item) => item !== currentUserId);
                if (other) void blockConversationAction(activeId, other, true).then(() => router.refresh());
              }}
            >
              Block
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => reportConversationAction(activeId, "Reported from the demonstration inbox.").then(() => router.refresh())}
            >
              Report
            </Button>
          </div>
        </form>
        {error ? <p className="mt-2 text-sm text-[#B45309]">{error}</p> : null}
      </div>
    </div>
  );
}
