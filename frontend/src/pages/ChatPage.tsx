import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { useQueryClient } from "@tanstack/react-query";

export function ChatPage() {
  const { threadId } = useParams();
  const navigate = useNavigate();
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

  useEffect(() => {
    if (!agentName && agents?.items?.[0]) {
      setAgentName(agents.items[0].name);
    }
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

  async function ensureThread(): Promise<{ id: string; session_id: string; agent_version: string }> {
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
    setLocalMessages((prev) => [...prev, { role: "user", content: text }, { role: "assistant", content: "" }]);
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
        const title = text.slice(0, 40);
        await touchChatThread(thread.id, title).catch(() => undefined);
        void qc.invalidateQueries({ queryKey: ["chat", "threads"] });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "전송에 실패했습니다");
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <h1 className="text-lg font-semibold">채팅</h1>
        {!threadId && (
          <select
            value={agentName}
            onChange={(e) => setAgentName(e.target.value)}
            className="rounded-md border border-slate-300 px-2 py-1 text-sm"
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
          className="ml-auto rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          + 새 채팅
        </button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
        {localMessages.map((m, i) => (
          <div
            key={`${m.role}-${i}`}
            className={
              m.role === "user"
                ? "ml-auto max-w-2xl rounded-2xl bg-blue-600 px-4 py-3 text-white"
                : "mr-auto max-w-2xl rounded-2xl bg-white px-4 py-3 text-slate-800 shadow-sm ring-1 ring-slate-200"
            }
          >
            <div className="whitespace-pre-wrap text-sm">{m.content || (streaming && i === localMessages.length - 1 ? "…" : "")}</div>
          </div>
        ))}
        {!localMessages.length && (
          <div className="mx-auto mt-24 max-w-md text-center text-slate-500">
            <p className="text-lg font-medium text-slate-700">대화를 시작해보세요</p>
            <p className="mt-2 text-sm">에이전트를 고른 뒤 메시지를 보내면 바로 응답합니다.</p>
            {(threads?.items?.length ?? 0) > 0 && (
              <p className="mt-4 text-xs">왼쪽에서 이전 대화를 이어갈 수도 있습니다.</p>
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

      <div className="border-t border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-3xl gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="메시지를 입력하세요"
            className="flex-1 rounded-full border border-slate-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <button
            type="button"
            disabled={streaming || !input.trim()}
            onClick={() => void send()}
            className="rounded-full bg-blue-600 px-5 py-2.5 text-white disabled:opacity-50"
          >
            보내기
          </button>
        </div>
      </div>
    </div>
  );
}
