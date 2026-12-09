import { useState } from 'react';
import { Send, ShieldAlert } from 'lucide-react';
import { EmptyState, SectionHeader } from '../components/StatePrimitives';
import { ConversationItem } from '../types';

interface MessagesPageProps {
  conversations: ConversationItem[];
  onSelectConversation: (conversationId: string) => void;
  onSendMessage: (conversationId: string, text: string) => void;
  onReportConversation: (username: string) => void;
}

export function MessagesPage({
  conversations,
  onSelectConversation,
  onSendMessage,
  onReportConversation,
}: MessagesPageProps) {
  const [activeId, setActiveId] = useState(conversations[0]?.id ?? '');
  const [draft, setDraft] = useState('');

  const activeConv = conversations.find((c) => c.id === activeId) ?? conversations[0] ?? null;

  const handleOpenConversation = (id: string) => {
    setActiveId(id);
    onSelectConversation(id);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Messages"
        subtitle="Direct squad and tournament coordination. Realtime persistence activates with Supabase Realtime in Stage 6."
        isDemoNotice
      />

      {conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Connect with teammates in Squad Finder to start messaging."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden min-h-[460px]">
          {/* Conversation List */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#1C202E] divide-y divide-[#1A1E2B]">
            {conversations.map((conv) => {
              const selected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleOpenConversation(conv.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    selected ? 'bg-[#161926]' : 'hover:bg-[#141722]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#F4F5F8]">
                      @{conv.participantUsername}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#8A93A6]">
                      {conv.lastTimestamp}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="text-xs text-[#9BA3B4] truncate">{conv.participantStatus}</p>
                    {conv.unreadCount > 0 && (
                      <span className="font-mono text-xs tabular-nums font-semibold text-[#22D3EE]">
                        {conv.unreadCount} unread
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Thread */}
          {activeConv && (
            <div className="lg:col-span-8 flex flex-col justify-between">
              <div className="p-4 border-b border-[#1C202E] flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                    @{activeConv.participantUsername}
                  </h2>
                  <p className="text-xs text-[#8A93A6]">{activeConv.participantStatus}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onReportConversation(activeConv.participantUsername)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#262B3D] px-3 py-1.5 text-xs text-[#9BA3B4] hover:text-[#F87171] transition-colors"
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Report / Block
                </button>
              </div>

              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[320px]">
                {activeConv.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.fromMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-md rounded-xl px-3.5 py-2.5 text-sm ${
                        msg.fromMe
                          ? 'bg-[#7C3AED] text-white'
                          : 'bg-[#171A26] border border-[#262B3D] text-[#E5E7EB]'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-1 font-mono text-[11px] tabular-nums text-[#7F889B]">
                      {msg.sender} · {msg.timestamp}
                    </span>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  onSendMessage(activeConv.id, draft.trim());
                  setDraft('');
                }}
                className="p-4 border-t border-[#1C202E] flex gap-2"
              >
                <label htmlFor="message-draft" className="sr-only">
                  Write a message
                </label>
                <input
                  id="message-draft"
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message @${activeConv.participantUsername}...`}
                  className="flex-1 rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3.5 py-2 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
