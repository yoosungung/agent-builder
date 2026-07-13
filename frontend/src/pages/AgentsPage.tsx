import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Folder,
  MessageSquare,
  Plus,
  Star,
  Pencil,
  Calendar,
  PieChart,
  FlaskConical,
  Mail,
  FileText,
  Award,
  Newspaper,
  Database,
  CheckSquare,
  Search,
  X,
} from "lucide-react";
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

export const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  calendar: Calendar,
  chart: PieChart,
  message: MessageSquare,
  flask: FlaskConical,
  pencil: Pencil,
  mail: Mail,
  file: FileText,
  folder: Folder,
  award: Award,
  news: Newspaper,
  database: Database,
  checklist: CheckSquare,
  search: Search,
};

const ICON_LABELS: Record<string, string> = {
  calendar: "달력",
  chart: "통계",
  message: "대화",
  flask: "실험",
  pencil: "필기",
  mail: "메일",
  file: "문서",
  folder: "보관함",
  award: "인증",
  news: "뉴스",
  database: "DB",
  checklist: "할일",
  search: "검색",
};

export function AgentsPage() {
  const navigate = useNavigate();
  const { data: access, isLoading, error, refetch } = useAccessAgents();
  const { data: owned } = useSourceMetaAgents();
  const { data: mcps } = useAccessibleMcps();
  const createThread = useCreateChatThread();
  const createAgent = useCreateGeneralAgent();

  const [filter, setFilter] = useState<Filter>("all");
  const [sortOpen, setSortOpen] = useState(false);
  const [sortLabel, setSortLabel] = useState("등록순");
  const [heroAgent, setHeroAgent] = useState("");
  const [heroMsg, setHeroMsg] = useState("");
  
  // Creation Drawer State
  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [instructions, setInstructions] = useState("");
  const [selectedMcp, setSelectedMcp] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  
  // Icon Picker State
  const [selectedIcon, setSelectedIcon] = useState("message");
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [tempIcon, setTempIcon] = useState("message");

  const ownedByName = useMemo(() => {
    const map = new Map<string, { id: number; visibility?: string }>();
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
    
    // Sort
    if (sortLabel === "이름순") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [access, filter, ownedByName, sortLabel]);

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
        config: {
          general: {
            icon: selectedIcon,
          },
        },
      });
      setOpenCreate(false);
      setTitle("");
      setGoal("");
      setInstructions("");
      setSelectedIcon("message");
      navigate(`/agents/${created.id}`);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "생성에 실패했습니다");
    }
  }

  // Helper to render flat agent icon
  const renderAgentIcon = (agentName: string, className = "h-6 w-6 text-slate-500") => {
    const matched = owned?.items?.find((o) => o.name === agentName);
    const iconName = (matched?.config?.general as Record<string, unknown> | undefined)?.icon as string || "message";
    const IconComponent = ICON_MAP[iconName] || MessageSquare;
    return <IconComponent className={className} />;
  };

  const SelectedIconComponent = ICON_MAP[selectedIcon] || MessageSquare;

  return (
    <div className="mx-auto max-w-6xl px-8 pb-16 pt-6">
      {/* Hero Chat Input (Gallery Home) */}
      <section className="mx-auto mb-14 max-w-2xl text-center">
        <h2 className="mb-3 text-2xl font-bold text-[#4A6CF7]">
          {defaultHero || "에이전트"}
        </h2>
        {access?.items && access.items.length > 1 && (
          <select
            value={defaultHero}
            onChange={(e) => setHeroAgent(e.target.value)}
            className="mb-4 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#4A6CF7]/25"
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

      {/* Grid Controls */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">에이전트</h1>
          <p className="mt-1 text-xs text-slate-500">
            생산성 향상을 위해 맞춤형 에이전트를 찾고 만들어보세요
          </p>
        </div>
        <Button
          onClick={() => {
            setOpenCreate(true);
            setFormError(null);
          }}
          className="rounded-lg bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white px-4 h-10 shadow-sm text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          에이전트 만들기
        </Button>
      </header>

      {/* Pill Filters & Sort Dropdown */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              filter === f.key
                ? "border-[#4A6CF7] bg-white text-[#4A6CF7]"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300",
            )}
          >
            {f.label}
          </button>
        ))}
        
        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setSortOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50 cursor-pointer"
          >
            {sortLabel}
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>
          {sortOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setSortOpen(false)} />
              <div className="absolute right-0 z-20 mt-1.5 w-28 rounded-lg border border-slate-200 bg-white py-1 text-xs shadow-lg animate-in fade-in-50 duration-150">
                <button
                  type="button"
                  className={cn(
                    "block w-full px-3 py-2 text-left hover:bg-slate-50 cursor-pointer",
                    sortLabel === "등록순" ? "font-bold text-[#4A6CF7]" : "text-slate-600"
                  )}
                  onClick={() => {
                    setSortLabel("등록순");
                    setSortOpen(false);
                  }}
                >
                  등록순
                </button>
                <button
                  type="button"
                  className={cn(
                    "block w-full px-3 py-2 text-left hover:bg-slate-50 cursor-pointer",
                    sortLabel === "이름순" ? "font-bold text-[#4A6CF7]" : "text-slate-600"
                  )}
                  onClick={() => {
                    setSortLabel("이름순");
                    setSortOpen(false);
                  }}
                >
                  이름순
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {isLoading && <p className="mt-12 text-center text-slate-400 text-xs">불러오는 중...</p>}
      {error && (
        <div className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700 flex justify-between items-center">
          <span>{(error as Error).message}</span>
          <button type="button" className="underline font-semibold cursor-pointer" onClick={() => void refetch()}>
            다시 시도
          </button>
        </div>
      )}

      {/* Grid Items (AS-IS layout) */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((agent) => {
          const isOwned = ownedByName.has(agent.name);
          const ownedMeta = ownedByName.get(agent.name);
          return (
            <article
              key={`${agent.name}@${agent.version}`}
              onClick={() => void startChat(agent.name)}
              className="group relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#4A6CF7]/30 hover:shadow-md cursor-pointer flex flex-col justify-between min-h-[140px]"
            >
              <div>
                <div className="mb-3 flex items-start justify-between">
                  {/* Flat Icon */}
                  {renderAgentIcon(agent.name, "h-6 w-6 text-[#4A6CF7]")}

                  {/* Top Right Action Button */}
                  {isOwned ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/agents/${ownedMeta?.id}`);
                      }}
                      className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#4A6CF7] transition-colors cursor-pointer"
                      title="에이전트 설정"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        // Favorites logic can be wired here
                      }}
                      className="p-1 rounded-md text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
                    >
                      <Star className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <h2 className="text-sm font-bold text-slate-900 leading-snug truncate">
                  {agent.name}
                </h2>
                <p className="mt-1.5 text-xs text-slate-400 leading-normal line-clamp-2">
                  v{agent.version} · {isOwned ? "내가 제작" : "공개 에이전트"}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {!isLoading && !error && items.length === 0 && (
        <p className="mt-16 text-center text-slate-400 text-xs font-medium">표시할 에이전트가 없습니다</p>
      )}

      {/* Creation Modal (AS-IS 2-column style) */}
      {openCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="grid max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-xl bg-white shadow-2xl lg:grid-cols-2 animate-in zoom-in-95 duration-200">
            {/* Left Column: Form */}
            <form onSubmit={onCreate} className="flex flex-col border-r border-slate-100 p-6 overflow-hidden">
              <h2 className="text-base font-bold text-slate-900">에이전트 만들기</h2>
              
              <div className="mt-5 flex-1 space-y-4 overflow-y-auto pr-1">
                {/* Agent Name & Icon Picker Trigger */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
                    에이전트 이름
                    <span className="ml-1 px-1 py-0.5 rounded text-[9px] font-semibold bg-red-50 text-red-500">필수항목</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {/* Icon Selection Circular Trigger */}
                    <button
                      type="button"
                      onClick={() => {
                        setTempIcon(selectedIcon);
                        setShowIconPicker(true);
                      }}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#4A6CF7] shadow-sm transition-colors cursor-pointer"
                      title="아이콘 변경"
                    >
                      <SelectedIconComponent className="h-5 w-5" />
                    </button>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="새 에이전트"
                      required
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                </div>

                {/* Goal */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
                    목표
                    <span className="ml-1 px-1 py-0.5 rounded text-[9px] font-semibold bg-red-50 text-red-500">필수항목</span>
                  </label>
                  <Textarea
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="이 에이전트의 목표를 상세히 설명해주세요."
                    rows={4}
                    required
                    className="rounded-lg text-xs"
                  />
                </div>

                {/* Instructions */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-bold text-slate-700">
                    지시사항
                    <span className="ml-1 px-1 py-0.5 rounded text-[9px] font-semibold bg-red-50 text-red-500">필수항목</span>
                  </label>
                  <Textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="에이전트가 따라야 할 지시사항을 입력하세요."
                    rows={5}
                    required
                    className="rounded-lg text-xs"
                  />
                </div>

                {/* MCP Selection */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">사용할 도구(MCP)</label>
                  <select
                    value={selectedMcp || mcps?.items?.[0]?.name || ""}
                    onChange={(e) => setSelectedMcp(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#4A6CF7]/25"
                    required
                  >
                    {(mcps?.items ?? []).map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                {formError && <p className="text-xs font-semibold text-red-600 bg-red-50 p-2 rounded-lg">{formError}</p>}
              </div>

              <div className="mt-5 flex justify-between gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-lg text-xs font-semibold cursor-pointer h-10 px-4"
                  onClick={() => setOpenCreate(false)}
                >
                  닫기
                </Button>
                <Button
                  type="submit"
                  disabled={createAgent.isPending}
                  className="rounded-lg bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white text-xs font-semibold cursor-pointer h-10 px-4"
                >
                  {createAgent.isPending ? "저장 중..." : "입력정보 적용 >>"}
                </Button>
              </div>
            </form>

            {/* Right Column: Simulator */}
            <div className="flex flex-col bg-slate-50 p-6 overflow-hidden">
              <h3 className="text-sm font-bold text-slate-800">에이전트 테스트</h3>
              <p className="mt-1 text-[11px] font-semibold text-[#4A6CF7]">
                ※ 입력 정보 변경 시 '입력 정보 적용' 버튼을 반드시 눌러야 테스트에 반영됩니다.
              </p>
              
              {/* Messages Simulation Panel */}
              <div className="mt-4 flex flex-1 flex-col items-center justify-center text-center text-slate-400 bg-white rounded-xl border border-slate-200 p-6">
                <MessageSquare className="mb-3 h-12 w-12 text-[#4A6CF7]/30" />
                <p className="text-xs leading-relaxed text-slate-500 font-medium">
                  에이전트에게 메시지를 보내
                  <br />
                  어떻게 응답하는지 테스트 해보세요
                </p>
              </div>
              
              {/* Inactive Input */}
              <div className="mt-4">
                <ChatComposer value="" onChange={() => undefined} onSend={() => undefined} disabled />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Icon Selector Dialog Modal */}
      {showIconPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-950">아이콘 선택</h3>
              <button
                type="button"
                onClick={() => setShowIconPicker(false)}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <p className="mt-3 text-xs text-slate-500">해당 에이전트를 나타낼 아이콘을 선택해주세요.</p>
            
            {/* Grid Icon Picker */}
            <div className="mt-5 grid grid-cols-4 gap-3 max-h-[240px] overflow-y-auto p-1">
              {Object.entries(ICON_MAP).map(([key, IconComponent]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTempIcon(key)}
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-xl border transition hover:bg-slate-50 cursor-pointer",
                    tempIcon === key
                      ? "border-[#4A6CF7] border-2 bg-slate-50/70"
                      : "border-slate-150 bg-white"
                  )}
                >
                  <IconComponent className={cn("h-5 w-5", tempIcon === key ? "text-[#4A6CF7]" : "text-slate-500")} />
                  <span className="mt-1.5 text-[10px] text-slate-500 font-semibold">{ICON_LABELS[key] || key}</span>
                </button>
              ))}
            </div>
            
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                className="rounded-lg text-xs font-semibold cursor-pointer h-9 px-3"
                onClick={() => setShowIconPicker(false)}
              >
                닫기
              </Button>
              <Button
                type="button"
                className="rounded-lg bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white text-xs font-semibold cursor-pointer h-9 px-4"
                onClick={() => {
                  setSelectedIcon(tempIcon);
                  setShowIconPicker(false);
                }}
              >
                선택
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
