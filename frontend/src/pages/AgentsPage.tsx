import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  useAccessAgents,
  useAccessibleMcps,
  useCreateGeneralAgent,
  useSourceMetaAgents,
  buildSystemPrompt,
  toAgentName,
} from "../lib/agents";
import { useCreateChatThread } from "../lib/chatThreads";

type Filter = "all" | "mine";

export function AgentsPage() {
  const navigate = useNavigate();
  const { data: access, isLoading, error, refetch } = useAccessAgents();
  const { data: owned } = useSourceMetaAgents();
  const { data: mcps } = useAccessibleMcps();
  const createThread = useCreateChatThread();
  const createAgent = useCreateGeneralAgent();

  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [instructions, setInstructions] = useState("");
  const [selectedMcp, setSelectedMcp] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const ownedNames = useMemo(
    () => new Set((owned?.items ?? []).map((i) => i.name)),
    [owned],
  );

  const items = useMemo(() => {
    let list = access?.items ?? [];
    if (filter === "mine") list = list.filter((a) => ownedNames.has(a.name));
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(needle));
    }
    return list;
  }, [access, filter, q, ownedNames]);

  async function startChat(agentName: string) {
    const thread = await createThread.mutateAsync(agentName);
    navigate(`/chat/${thread.id}`);
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const mcp = selectedMcp || mcps?.items?.[0]?.name;
    if (!mcp) {
      setFormError("사용 가능한 MCP 서버가 없습니다. 관리자에게 권한을 요청하세요.");
      return;
    }
    try {
      const name = toAgentName(title || "new-agent");
      const created = await createAgent.mutateAsync({
        name,
        version: "1.0.0",
        system_prompt: buildSystemPrompt(goal, instructions),
        mcp_servers: [mcp],
        visibility: "private",
        chat_selectable: true,
        config: {},
      });
      setOpenCreate(false);
      setTitle("");
      setGoal("");
      setInstructions("");
      navigate(`/agents/${created.id}`);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "생성에 실패했습니다");
    }
  }

  return (
    <div className="p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">에이전트</h1>
          <p className="mt-1 text-slate-500">
            생산성 향상을 위해 맞춤형 에이전트를 찾고 만들어보세요
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpenCreate(true)}
          className="rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          + 에이전트 만들기
        </button>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {(
          [
            ["all", "전체"],
            ["mine", "내가 제작"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? "rounded-full border border-blue-600 px-3 py-1 text-sm text-blue-700"
                : "rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-600"
            }
          >
            {label}
          </button>
        ))}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="에이전트 검색"
          className="ml-auto w-56 rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>

      {isLoading && <p className="mt-10 text-slate-500">불러오는 중...</p>}
      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {(error as Error).message}
          <button type="button" className="ml-3 underline" onClick={() => void refetch()}>
            다시 시도
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((agent) => (
          <article
            key={`${agent.name}@${agent.version}`}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-slate-900">{agent.name}</h2>
            <p className="mt-1 text-sm text-slate-500">v{agent.version}</p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => void startChat(agent.name)}
                className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
              >
                대화하기
              </button>
              <Link
                to={`/agents/${agent.source_meta_id}`}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                설정
              </Link>
            </div>
          </article>
        ))}
      </div>

      {!isLoading && !error && items.length === 0 && (
        <p className="mt-12 text-center text-slate-500">표시할 에이전트가 없습니다</p>
      )}

      {openCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={onCreate}
            className="w-full max-w-xl space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-xl font-semibold">에이전트 만들기</h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="이름 (예: meeting-notes)"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="목표"
              rows={3}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="지시사항"
              rows={4}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <label className="block text-sm text-slate-600">사용할 도구(MCP)</label>
            <select
              value={selectedMcp || mcps?.items?.[0]?.name || ""}
              onChange={(e) => setSelectedMcp(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
              required
            >
              {(mcps?.items ?? []).map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpenCreate(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm"
              >
                닫기
              </button>
              <button
                type="submit"
                disabled={createAgent.isPending}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {createAgent.isPending ? "저장 중..." : "저장하고 설정으로"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
