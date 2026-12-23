"use client";

import { useMemo, useState } from "react";
import { sendMessage } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";
import type { Conversation, Message } from "@/types";

export function MessageInbox({
  conversations,
  messages,
  currentUserId,
}: {
  conversations: Conversation[];
  messages: Message[];
  currentUserId: string;
}) {
  const [activeId, setActiveId] = useState(conversations[0]?.id || "");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const thread = useMemo(
    () => messages.filter((message) => message.conversationId === activeId),
    [messages, activeId],
  );

  if (conversations.length === 0) {
    return <p className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">No demonstration conversations yet.</p>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
      <div className="space-y-2">
        {conversations.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            onClick={() => setActiveId(conversation.id)}
            className={`w-full rounded-xl border px-3 py-3 text-left text-sm ${activeId === conversation.id ? "border-[#087F78] bg-[#DDF3EE] text-[#102A36]" : "border-[#E5EAE9] bg-white text-[#64748B]"}`}
          >
            {conversation.subject}
          </button>
        ))}
      </div>
      <div className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
        <div className="space-y-3">
          {thread.map((message) => (
            <div key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${message.senderId === currentUserId ? "ml-auto bg-[#102A36] text-white" : "bg-[#F3F6F5] text-[#102A36]"}`}>
              <p>{message.body}</p>
              <p className={`mt-1 text-[11px] ${message.senderId === currentUserId ? "text-white/70" : "text-[#64748B]"}`}>
                {message.senderId === currentUserId ? "You" : "Other party"} · demonstration message
              </p>
            </div>
          ))}
        </div>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={async (event) => {
            event.preventDefault();
            setPending(true);
            setError("");
            const result = await sendMessage({ conversationId: activeId, body });
            setPending(false);
            if (!result.success) {
              setError(result.error || "The message could not be saved.");
              return;
            }
            setBody("");
          }}
        >
          <label className="sr-only" htmlFor="demo-message">Message</label>
          <input
            id="demo-message"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={1000}
            placeholder="Write a demonstration message"
            className="h-11 flex-1 rounded-xl border border-[#E5EAE9] px-3 text-sm"
          />
          <Button type="submit" disabled={pending || !activeId}>Send</Button>
        </form>
        {error ? <p className="mt-2 text-sm text-[#B45309]">{error}</p> : null}
        <p className="mt-3 text-xs text-[#64748B]">Messages stay in this demonstration session. They are not delivered to a real clinic or practitioner.</p>
      </div>
    </div>
  );
}
