import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, Folder, MessageSquare, Plus, Star } from "lucide-react";
import {
  useAccessAgents,
  useAccessibleMcps,
  useCreateGeneralAgent,
  useSourceMetaAgents,
  buildSystemPrompt,
  toAgentName,
} from "../lib/agents";
import { useCreateChatThread } from "../lib/chatThreads";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { ChatComposer } from "../components/ChatComposer";
import { cn } from "../lib/cn";

type Filter = "all" | "public" | "group" | "mine" | "draft";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "public", label: "모두 공개" },
  { key: "group", label: "그룹 공개" },
  { key: "mine", label: "내가 제작" },
  { key: "draft", label: "초안" },
];

export function AgentsPage() {
  const navigate = useNavigate();
  const { data: access, isLoading, error, refetch } = useAccessAgents();
  const { data: owned } = useSourceMetaAgents();
  const { data: mcps } = useAccessibleMcps();
  const createThread = useCreateChatThread();
  const createAgent = useCreateGeneralAgent();

  const [filter, setFilter] = useState<Filter>("all");
  const [sortOpen, setSortOpen] = useState(false);
  const [sortLabel] = useState("등록순");
  const [heroAgent, setHeroAgent] = useState("");
  const [heroMsg, setHeroMsg] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [instructions, setInstructions] = useState("");
  const [selectedMcp, setSelectedMcp] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const ownedByName = useMemo(() => {
    const map = new Map<string, { visibility?: string }>();
    for (const i of owned?.items ?? []) map.set(i.name, i);
    return map;
  }, [owned]);

  const items = useMemo(() => {
    let list = access?.items ?? [];
    if (filter === "mine") list = list.filter((a) => ownedByName.has(a.name));
    if (filter === "public") {
      list = list.filter((a) => ownedByName.get(a.name)?.visibility === "public");
    }
    if (filter === "group") {
      list = list.filter((a) => ownedByName.get(a.name)?.visibility === "tenant");
    }
    if (filter === "draft") list = [];
    return list;
  }, [access, filter, ownedByName]);

  const defaultHero = heroAgent || access?.items?.[0]?.name || "";

  async function startChat(agentName: string, firstMessage?: string) {
    const thread = await createThread.mutateAsync(agentName);
    navigate(`/chat/${thread.id}`, {
      state: firstMessage ? { draft: firstMessage } : undefined,
    });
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
    <div className="mx-auto max-w-6xl px-8 pb-16 pt-4">
      {/* Hero chat (AS-IS home) */}
      <section className="mx-auto mb-12 max-w-2xl text-center">
        <h2 className="mb-4 text-2xl font-bold text-brand">
          {defaultHero || "에이전트"}
        </h2>
        {access?.items && access.items.length > 1 && (
          <select
            value={defaultHero}
            onChange={(e) => setHeroAgent(e.target.value)}
            className="mb-3 rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-600"
          >
            {access.items.map((a) => (
              <option key={a.name} value={a.name}>
                {a.name}
              </option>
            ))}
          </select>
        )}
        <ChatComposer
          value={heroMsg}
          onChange={setHeroMsg}
          onSend={() => {
            if (!defaultHero) return;
            void startChat(defaultHero, heroMsg.trim() || undefined);
          }}
        />
      </section>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">에이전트</h1>
          <p className="mt-1 text-sm text-slate-500">
            생산성 향상을 위해 맞춤형 에이전트를 찾고 만들어보세요
          </p>
        </div>
        <Button onClick={() => setOpenCreate(true)} className="rounded-lg">
          <Plus className="h-4 w-4" />
          에이전트 만들기
        </Button>
      </header>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              filter === f.key
                ? "border-brand bg-white text-brand"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
            )}
          >
            {f.label}
          </button>
        ))}
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setSortOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600"
          >
            {sortLabel}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          {sortOpen && (
            <div className="absolute right-0 z-10 mt-1 w-28 rounded-md border border-slate-200 bg-white py-1 text-sm shadow-md">
              <button
                type="button"
                className="block w-full px-3 py-1.5 text-left hover:bg-slate-50"
                onClick={() => setSortOpen(false)}
              >
                등록순
              </button>
            </div>
          )}
        </div>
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
        {items.map((agent, i) => (
          <article
            key={`${agent.name}@${agent.version}`}
            className="group relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand/30 hover:shadow-md"
          >
            <div className="mb-3 flex items-start justify-between">
              <span
                className={cn(
                  "grid h-11 w-11 place-items-center rounded-xl",
                  i % 3 === 0
                    ? "bg-amber-50 text-amber-500"
                    : i % 3 === 1
                      ? "bg-brand-soft text-brand"
                      : "bg-emerald-50 text-emerald-600",
                )}
              >
                {i % 3 === 0 ? (
                  <Folder className="h-5 w-5" />
                ) : (
                  <MessageSquare className="h-5 w-5" />
                )}
              </span>
              <Star className="h-4 w-4 text-slate-300 group-hover:text-amber-400" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">{agent.name}</h2>
            <p className="mt-1 line-clamp-2 text-sm text-slate-500">v{agent.version}</p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" onClick={() => void startChat(agent.name)}>
                대화하기
              </Button>
              <Link
                to={`/agents/${agent.source_meta_id}`}
                className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="grid max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-2xl lg:grid-cols-2">
            <form onSubmit={onCreate} className="flex flex-col border-r border-slate-100 p-6">
              <h2 className="text-xl font-semibold">에이전트 만들기</h2>
              <div className="mt-5 flex-1 space-y-4 overflow-y-auto">
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                    에이전트 이름
                    <span className="text-xs text-red-500">필수항목</span>
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="새 에이전트"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                    목표
                    <span className="text-xs text-red-500">필수항목</span>
                  </label>
                  <Textarea
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="이 에이전트의 목표를 상세히 설명해주세요."
                    rows={4}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-sm font-medium">
                    지시사항
                    <span className="text-xs text-red-500">필수항목</span>
                  </label>
                  <Textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="에이전트가 따라야 할 지시사항을 입력하세요."
                    rows={5}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">사용할 도구(MCP)</label>
                  <select
                    value={selectedMcp || mcps?.items?.[0]?.name || ""}
                    onChange={(e) => setSelectedMcp(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    required
                  >
                    {(mcps?.items ?? []).map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                {formError && <p className="text-sm text-red-600">{formError}</p>}
              </div>
              <div className="mt-4 flex justify-between gap-2 border-t border-slate-100 pt-4">
                <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                  닫기
                </Button>
                <Button type="submit" disabled={createAgent.isPending}>
                  {createAgent.isPending ? "저장 중..." : "입력정보 적용 >>"}
                </Button>
              </div>
            </form>

            <div className="flex flex-col bg-slate-50 p-6">
              <h3 className="text-lg font-semibold">에이전트 테스트</h3>
              <p className="mt-1 text-xs text-brand">
                저장 후 설정 화면에서 바로 테스트할 수 있습니다.
              </p>
              <div className="mt-6 flex flex-1 flex-col items-center justify-center text-center text-slate-400">
                <MessageSquare className="mb-3 h-14 w-14 opacity-40" />
                <p className="text-sm leading-relaxed">
                  에이전트에게 메시지를 보내
                  <br />
                  어떻게 응답하는지 테스트 해보세요
                </p>
              </div>
              <ChatComposer value="" onChange={() => undefined} onSend={() => undefined} disabled />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
