import { useEffect, useRef, useState, useMemo } from "react";
import { useLocation, useNavigate, useParams, Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ThumbsUp, ThumbsDown, Copy, MoreVertical, Plus, Check, MessageSquare } from "lucide-react";
import { useAccessAgents, useSourceMetaAgents } from "../lib/agents";
import { invokeAgentStream } from "../lib/agentsInvoke";
import {
  useChatThreadMessages,
  useCreateChatThread,
  getChatThread,
  touchChatThread,
  type ChatMessage,
} from "../lib/chatThreads";
import { ChatComposer } from "../components/ChatComposer";
import { cn } from "../lib/cn";
import { ICON_MAP } from "./AgentsPage";

export function ChatPage() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  
  const { data: agents } = useAccessAgents();
  const { data: ownedAgents } = useSourceMetaAgents();
  const createThread = useCreateChatThread();
  const messagesQuery = useChatThreadMessages(threadId ?? null);

  const [agentName, setAgentName] = useState("");
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const draftHandled = useRef(false);

  // Header Dropdown Menu State
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  // Feedback State per message index
  const [feedback, setFeedback] = useState<Record<number, "like" | "dislike" | null>>({});
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!agentName && agents?.items?.[0]) setAgentName(agents.items[0].name);
  }, [agents, agentName]);

  useEffect(() => {
    setLocalMessages(messagesQuery.data?.messages ?? []);
    setFeedback({});
  }, [messagesQuery.data, threadId]);

  useEffect(() => {
    let cancelled = false;
    async function loadThread() {
      if (!threadId) {
        return;
      }
      try {
        const detail = await getChatThread(threadId);
        if (cancelled) return;
        setAgentName(detail.agent_name);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "스레드를 열 수 없습니다");
      }
    }
    void loadThread();
    return () => {
      cancelled = true;
    };
  }, [threadId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, streaming]);

  useEffect(() => {
    const draft = (location.state as { draft?: string } | null)?.draft;
    if (!draft || draftHandled.current) return;
    draftHandled.current = true;
    setInput(draft);
  }, [location.state]);

  // Match metaId to navigate to settings
  const matchedMetaId = useMemo(() => {
    const matchedAccess = agents?.items?.find((a) => a.name === agentName);
    const matchedOwned = ownedAgents?.items?.find((o) => o.name === agentName);
    return matchedAccess?.source_meta_id || matchedOwned?.id || null;
  }, [agents, ownedAgents, agentName]);

  // Get current avatar icon
  const currentIconName = useMemo(() => {
    const matchedOwned = ownedAgents?.items?.find((o) => o.name === agentName);
    return (matchedOwned?.config?.general as Record<string, unknown> | undefined)?.icon as string || "message";
  }, [ownedAgents, agentName]);

  const AgentIconComponent = ICON_MAP[currentIconName] || MessageSquare;

  async function ensureThread(): Promise<{
    id: string;
    session_id: string;
    agent_version: string;
  }> {
    if (threadId) {
      const detail = await getChatThread(threadId);
      return {
        id: detail.id,
        session_id: detail.session_id,
        agent_version: detail.agent_version,
      };
    }
    if (!agentName) throw new Error("에이전트를 선택하세요");
    const created = await createThread.mutateAsync(agentName);
    navigate(`/chat/${created.id}`, { replace: true });
    return {
      id: created.id,
      session_id: created.session_id,
      agent_version: created.agent_version,
    };
  }

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setError(null);
    setInput("");
    setLocalMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: "" },
    ]);
    setStreaming(true);

    try {
      const thread = await ensureThread();
      abortRef.current = new AbortController();

      await invokeAgentStream(
        {
          agent: agentName,
          version: thread.agent_version,
          sessionId: thread.session_id,
          input: { message: text },
          stream: true,
        },
        {
          onText: (delta) => {
            setLocalMessages((prev) => {
              const copy = [...prev];
              const last = copy[copy.length - 1];
              if (last?.role === "assistant") {
                copy[copy.length - 1] = { ...last, content: last.content + delta };
              }
              return copy;
            });
          },
          onError: (_msg) => {
            setError("응답 생성 과정에서 문제가 발생했습니다. 다시 시도해주세요.");
          },
          onDone: () => setStreaming(false),
        },
        abortRef.current.signal,
      );

      if (thread.id && text) {
        await touchChatThread(thread.id, text.slice(0, 40)).catch(() => undefined);
        void qc.invalidateQueries({ queryKey: ["chat", "threads"] });
      }
    } catch (err: unknown) {
      setError("응답 생성 과정에서 문제가 발생했습니다. 다시 시도해주세요.");
      setStreaming(false);
    }
  }

  // Format timestamp like: "2026. 02. 25. 오후 02:16"
  const getFormattedTime = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "오후" : "오전";
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hh = String(hours).padStart(2, "0");
    return `${yyyy}. ${mm}. ${dd}. ${ampm} ${hh}:${minutes}`;
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    }).catch(() => undefined);
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col bg-[#F8F9FB]">
      {/* Top Navigation Bar */}
      <div className="flex h-14 items-center justify-between border-b border-slate-100 bg-white px-6">
        <div className="flex items-center gap-2">
          {!threadId ? (
            <div className="flex items-center gap-2">
              <select
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4A6CF7]/20"
              >
                {(agents?.items ?? []).map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <h2 className="text-sm font-bold text-slate-900">{agentName}</h2>
              {/* More Vert Menu Button */}
              {matchedMetaId && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setHeaderMenuOpen((v) => !v)}
                    className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {headerMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setHeaderMenuOpen(false)} />
                      <div className="absolute left-0 z-20 mt-1 w-28 rounded-lg border border-slate-250 bg-white py-1 text-xs shadow-lg animate-in fade-in-50 duration-150">
                        <Link
                          to={`/agents/${matchedMetaId}`}
                          className="block px-3. py-2 hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer text-center"
                          onClick={() => setHeaderMenuOpen(false)}
                        >
                          에이전트 설정
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Outline New Chat Button */}
        <button
          type="button"
          onClick={() => navigate("/chat")}
          className="rounded-lg border border-[#4A6CF7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A6CF7] hover:bg-[#E8EDFF] transition-colors cursor-pointer h-9 flex items-center gap-1 shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          새 채팅하기
        </button>
      </div>

      {/* Messages Scroll Panel */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {localMessages.map((m, i) => {
          const isUser = m.role === "user";
          return (
            <div key={`${m.role}-${i}`} className={cn("flex flex-col", isUser ? "items-end" : "items-start")}>
              {isUser ? (
                /* User message: light blue-gray bubble */
                <div className="max-w-2xl rounded-2xl rounded-tr-none bg-[#EBEFFB] px-4 py-3 text-xs font-semibold text-slate-800 shadow-sm border border-slate-150">
                  <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                </div>
              ) : (
                /* Assistant message: transparent background, flat icon + timestamp header */
                <div className="w-full max-w-3xl flex items-start gap-3">
                  {/* Left Avatar Icon */}
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200 text-[#4A6CF7]">
                    <AgentIconComponent className="h-5 w-5" />
                  </span>

                  {/* Right Content */}
                  <div className="flex-1 space-y-2">
                    {/* Flat Header: Icon name + timestamp */}
                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      <span>{agentName}</span>
                      <span>·</span>
                      <span>{getFormattedTime()}</span>
                    </div>

                    {/* Response body */}
                    <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-medium">
                      {m.content || (streaming && i === localMessages.length - 1 ? (
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce" />
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce delay-75" />
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400 animate-bounce delay-150" />
                        </span>
                      ) : "")}
                    </div>

                    {/* Bottom toolbar & Feedback box (AS-IS layout) */}
                    {(!streaming || i < localMessages.length - 1) && m.content && (
                      <div className="space-y-2.5">
                        {/* Action feedback status box */}
                        {feedback[i] === "like" && (
                          <div className="flex items-center gap-2 p-2.5 rounded-lg border border-green-200 bg-green-50/50 text-[10px] text-green-700 font-semibold max-w-sm animate-in fade-in-50 duration-150">
                            <span className="bg-green-100 text-green-700 px-1 py-0.5 rounded mr-1">좋은 답변으로 평가됨</span>
                            <span>AI 학습에 반영되었습니다.</span>
                            <button
                              type="button"
                              className="ml-auto underline font-bold hover:text-green-900 cursor-pointer"
                              onClick={() => setFeedback((f) => ({ ...f, [i]: null }))}
                            >
                              변경
                            </button>
                          </div>
                        )}
                        
                        {/* Buttons toolbar */}
                        <div className="flex items-center gap-1 text-slate-400">
                          <button
                            type="button"
                            onClick={() => setFeedback((f) => ({ ...f, [i]: "like" }))}
                            className={cn(
                              "p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer",
                              feedback[i] === "like" ? "text-green-500 bg-green-50" : ""
                            )}
                            title="추천"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFeedback((f) => ({ ...f, [i]: "dislike" }))}
                            className={cn(
                              "p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer",
                              feedback[i] === "dislike" ? "text-red-500 bg-red-50" : ""
                            )}
                            title="비추천"
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(m.content, i)}
                            className="p-1.5 rounded-md hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
                            title="복사"
                          >
                            {copiedIndex === i ? (
                              <Check className="h-3.5 w-3.5 text-green-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {/* Empty chat suggestion */}
        {!localMessages.length && (
          <div className="mx-auto mt-28 max-w-md text-center text-slate-400 py-8">
            <MessageSquare className="mx-auto mb-3 h-12 w-12 text-[#4A6CF7]/20" />
            <p className="text-xs font-semibold text-slate-500">메시지를 보내 대화를 시작해보세요.</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="mx-6 mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 font-semibold flex items-center justify-between shadow-sm animate-in fade-in-50 duration-150">
          <span>{error}</span>
          <button type="button" className="underline hover:text-red-900 cursor-pointer" onClick={() => void send()}>
            재시도
          </button>
        </div>
      )}

      {/* Message Composer Area */}
      <div className="px-6 pb-4 pt-1 bg-white border-t border-slate-100">
        <div className="mx-auto max-w-3xl">
          <ChatComposer
            value={input}
            onChange={setInput}
            onSend={() => void send()}
            disabled={streaming}
          />
          <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-400 font-medium">
            생성형 AI는 사람에 대한 정보를 포함하여 부정확한 정보를 표시할 수 있으므로 응답을 다시 확인하세요.
          </p>
        </div>
      </div>
    </div>
  );
}
