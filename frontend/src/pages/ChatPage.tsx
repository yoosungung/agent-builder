import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAccessAgents } from "../lib/agents";
import { invokeAgentStream } from "../lib/agentsInvoke";
import {
  useChatThreadMessages,
  useChatThreads,
  useCreateChatThread,
  getChatThread,
  touchChatThread,
  type ChatMessage,
} from "../lib/chatThreads";
import { ChatComposer } from "../components/ChatComposer";

export function ChatPage() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const { data: agents } = useAccessAgents();
  const { data: threads } = useChatThreads();
  const createThread = useCreateChatThread();
  const messagesQuery = useChatThreadMessages(threadId ?? null);

  const [agentName, setAgentName] = useState("");
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agentVersion, setAgentVersion] = useState<string | undefined>();
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const draftHandled = useRef(false);

  useEffect(() => {
    if (!agentName && agents?.items?.[0]) setAgentName(agents.items[0].name);
  }, [agents, agentName]);

  useEffect(() => {
    setLocalMessages(messagesQuery.data?.messages ?? []);
  }, [messagesQuery.data, threadId]);

  useEffect(() => {
    let cancelled = false;
    async function loadThread() {
      if (!threadId) {
        setAgentVersion(undefined);
        return;
      }
      try {
        const detail = await getChatThread(threadId);
        if (cancelled) return;
        setAgentName(detail.agent_name);
        setAgentVersion(detail.agent_version);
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
      setAgentVersion(thread.agent_version);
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
          onError: (msg) => setError(msg),
          onDone: () => setStreaming(false),
        },
        abortRef.current.signal,
      );

      if (thread.id && text) {
        await touchChatThread(thread.id, text.slice(0, 40)).catch(() => undefined);
        void qc.invalidateQueries({ queryKey: ["chat", "threads"] });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "전송에 실패했습니다");
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="flex items-center gap-3 px-6 py-2">
        {!threadId && (
          <select
            value={agentName}
            onChange={(e) => setAgentName(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm"
          >
            {(agents?.items ?? []).map((a) => (
              <option key={a.name} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        )}
        {threadId && (
          <span className="text-sm text-slate-500">
            {agentName}
            {agentVersion ? ` · v${agentVersion}` : ""}
          </span>
        )}
        <button
          type="button"
          onClick={() => navigate("/chat")}
          className="ml-auto rounded-md border border-brand bg-white px-3 py-1.5 text-sm font-medium text-brand hover:bg-brand-soft"
        >
          + 새 채팅하기
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
        {localMessages.map((m, i) => (
          <div
            key={`${m.role}-${i}`}
            className={
              m.role === "user"
                ? "ml-auto max-w-2xl rounded-2xl bg-brand px-4 py-3 text-white"
                : "mr-auto max-w-2xl rounded-2xl bg-white px-4 py-3 text-slate-800 shadow-sm ring-1 ring-slate-200"
            }
          >
            <div className="whitespace-pre-wrap text-sm">
              {m.content ||
                (streaming && i === localMessages.length - 1 ? "..." : "")}
            </div>
          </div>
        ))}
        {!localMessages.length && (
          <div className="mx-auto mt-28 max-w-md text-center text-slate-400">
            {(threads?.items?.length ?? 0) === 0 && (
              <p className="text-sm">왼쪽에서 이전 대화를 이어가거나 메시지를 보내보세요.</p>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mx-6 mb-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="px-6 pb-3 pt-1">
        <div className="mx-auto max-w-3xl">
          <ChatComposer
            value={input}
            onChange={setInput}
            onSend={() => void send()}
            disabled={streaming}
          />
          <p className="mt-3 text-center text-[11px] leading-relaxed text-slate-400">
            생성형 AI는 사람에 대한 정보를 포함하여 부정확한 정보를 표시할 수 있으므로 응답을 다시
            확인하세요.
          </p>
        </div>
      </div>
    </div>
  );
}
