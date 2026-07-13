import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Globe,
  Users,
  MessageSquare,
  Star,
  Trash2,
  AlertCircle,
  Info,
} from "lucide-react";
import {
  buildSystemPrompt,
  parseSystemPrompt,
  usePatchGeneralAgent,
  useSourceMeta,
  type ScheduleConfig,
} from "../lib/agents";
import { invokeAgentStream } from "../lib/agentsInvoke";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { ChatComposer } from "../components/ChatComposer";
import { cn } from "../lib/cn";
import { ICON_MAP } from "./AgentsPage";

export function AgentSettingsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const metaId = Number(id);
  const { data, isLoading, error, refetch } = useSourceMeta(Number.isFinite(metaId) ? metaId : null);
  const patch = usePatchGeneralAgent();

  const [goal, setGoal] = useState("");
  const [instructions, setInstructions] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [chatSelectable, setChatSelectable] = useState(true);

  // Creativity Slider (0 Conservative, 1 Balanced, 2 Creative)
  const [responseCreativity, setResponseCreativity] = useState(1.0);

  // MCP Servers checklist states
  const [mcpTavily, setMcpTavily] = useState(false);
  const [mcpGoogleCalendar, setMcpGoogleCalendar] = useState(false);
  const [mcpSlack, setMcpSlack] = useState(false);
  const [mcpNotion, setMcpNotion] = useState(false);

  // Didim RAG State
  const [ragEnabled, setRagEnabled] = useState(false);
  const [ragProjectId, setRagProjectId] = useState("");

  const [schedule, setSchedule] = useState<ScheduleConfig>({
    enabled: false,
    days: [],
    time: "09:00",
    prompt: "",
  });

  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [testInput, setTestInput] = useState("");
  const [testOut, setTestOut] = useState("");
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!data) return;
    const cfg = (data.config ?? {}) as Record<string, unknown>;
    const general = (cfg.general as Record<string, unknown> | undefined) ?? {};
    
    // Parse prompt
    const systemPrompt = typeof general.system_prompt === "string" ? general.system_prompt : "";
    const parsed = parseSystemPrompt(systemPrompt);
    setGoal(parsed.goal);
    setInstructions(parsed.instructions || systemPrompt);

    // Visibility
    setVisibility(data.visibility ?? "private");
    setChatSelectable(data.chat_selectable !== false);

    // Response Creativity
    const rc = general.response_creativity !== undefined ? Number(general.response_creativity) : 1.0;
    setResponseCreativity(rc);

    // MCP Checklist parsing
    const servers = Array.isArray(general.mcp_servers) ? (general.mcp_servers as string[]) : [];
    setMcpTavily(servers.includes("tavily"));
    setMcpGoogleCalendar(servers.includes("google-calendar"));
    setMcpSlack(servers.includes("slack"));
    setMcpNotion(servers.includes("notion"));

    // RAG Project parsing
    const knowledgeIds = Array.isArray(general.knowledge_project_ids) ? (general.knowledge_project_ids as string[]) : [];
    setRagEnabled(knowledgeIds.length > 0);
    setRagProjectId(knowledgeIds[0] || "");

    // Scheduler
    setSchedule(
      (cfg.schedule as ScheduleConfig | undefined) ?? {
        enabled: false,
        days: [],
        time: "09:00",
        prompt: "",
      },
    );
  }, [data]);

  const dayOptions = useMemo(
    () => [
      ["MON", "월"],
      ["TUE", "화"],
      ["WED", "수"],
      ["THU", "목"],
      ["FRI", "금"],
      ["SAT", "토"],
      ["SUN", "일"],
    ],
    [],
  );

  async function save() {
    setSaveErr(null);
    setSaveMsg(null);
    try {
      // Build mcp_servers array
      const servers: string[] = [];
      if (mcpTavily) servers.push("tavily");
      if (mcpGoogleCalendar) servers.push("google-calendar");
      if (mcpSlack) servers.push("slack");
      if (mcpNotion) servers.push("notion");

      // Build knowledge_project_ids array
      const kIds: string[] = [];
      if (ragEnabled && ragProjectId.trim()) {
        kIds.push(ragProjectId.trim());
      }

      const cfg = (data?.config ?? {}) as Record<string, unknown>;
      const general = (cfg.general as Record<string, unknown> | undefined) ?? {};
      const currentIcon = (general.icon as string) || "message";

      await patch.mutateAsync({
        id: metaId,
        body: {
          system_prompt: buildSystemPrompt(goal, instructions),
          visibility,
          chat_selectable: chatSelectable,
          mcp_servers: servers,
          knowledge_project_ids: kIds,
          config: {
            ...cfg,
            general: {
              ...general,
              response_creativity: responseCreativity,
              icon: currentIcon,
            },
            schedule,
          },
        },
      });
      setSaveMsg("저장되었습니다.");
      await refetch();
    } catch (err: unknown) {
      setSaveErr(err instanceof Error ? err.message : "저장 실패");
    }
  }

  async function runTest() {
    if (!data?.name || !testInput.trim()) return;
    setTesting(true);
    setTestOut("");
    try {
      await invokeAgentStream(
        {
          agent: data.name,
          version: data.version,
          input: { message: testInput },
          stream: true,
        },
        {
          onText: (d) => setTestOut((prev) => prev + d),
          onError: (m) => setTestOut((prev) => prev + `\n[오류] ${m}`),
          onDone: () => setTesting(false),
        },
      );
    } catch (err: unknown) {
      setTestOut(err instanceof Error ? err.message : "테스트 실패");
      setTesting(false);
    }
  }

  if (isLoading) return <p className="p-8 text-center text-slate-400 text-xs font-semibold">불러오는 중...</p>;
  if (error || !data) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-600 text-xs font-semibold">{(error as Error)?.message ?? "에이전트를 찾을 수 없습니다"}</p>
        <Link to="/agents" className="mt-4 inline-block text-[#4A6CF7] text-xs font-bold underline">
          목록으로 돌아가기
        </Link>
      </div>
    );
  }

  // Get current avatar icon
  const generalCfg = (data.config?.general as Record<string, unknown> | undefined) ?? {};
  const currentIconName = (generalCfg.icon as string) || "message";
  const AgentIconComponent = ICON_MAP[currentIconName] || MessageSquare;

  // Creativity explanation text
  const creativityText =
    responseCreativity === 0
      ? "0.0 보수적이고 일관성 있는 응답 생성"
      : responseCreativity === 2
        ? "2.0 창의적이고 다양성 있는 응답 생성"
        : `${responseCreativity.toFixed(1)} 균형잡힌 응답 생성`;

  // Permission preview text
  const permissionPreviewText =
    visibility === "private"
      ? "나만 볼 수 있습니다."
      : visibility === "tenant"
        ? "그룹원 전체가 볼 수 있습니다."
        : "모든 사용자가 볼 수 있습니다.";

  return (
    <div className="mx-auto grid min-h-[calc(100vh-3.5rem)] max-w-6xl gap-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:grid-cols-2">
      {/* Left Pane - Single Scroll Settings Form */}
      <div className="flex flex-col border-r border-slate-100 p-6 overflow-hidden max-h-[calc(100vh-3.5rem)]">
        {/* Header inside Panel */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <AgentIconComponent className="h-5 w-5 text-[#4A6CF7]" />
            <h1 className="text-base font-extrabold text-slate-900">{data.name}</h1>
            <button type="button" className="p-1 text-slate-300 hover:text-amber-400 transition-colors">
              <Star className="h-4 w-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="rounded-lg text-xs font-semibold h-8 text-red-500 hover:bg-red-50 border-slate-200 opacity-60 cursor-not-allowed"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              삭제
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void save()}
              disabled={patch.isPending}
              className="rounded-lg bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white text-xs font-semibold h-8 cursor-pointer"
            >
              에이전트 배포
            </Button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 space-y-5 overflow-y-auto pr-1">
          {/* 에이전트명 (Read-only, 변경불가) */}
          <SectionContainer label="에이전트명" badge="no-change">
            <div className="flex items-center gap-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-50 border border-slate-200 text-[#4A6CF7]">
                <AgentIconComponent className="h-5 w-5" />
              </span>
              <Input value={data.name} readOnly className="h-10 bg-slate-50 border-slate-200 rounded-lg text-xs cursor-default" />
            </div>
          </SectionContainer>

          {/* 목표 (Read-only, 변경불가) */}
          <SectionContainer label="목표" badge="no-change">
            <Textarea value={goal} readOnly rows={3} className="bg-slate-50 border-slate-200 rounded-lg text-xs cursor-default resize-none" />
          </SectionContainer>

          {/* 지시사항 (Read-only, 변경불가) */}
          <SectionContainer label="지시사항" badge="no-change">
            <Textarea value={instructions} readOnly rows={6} className="bg-slate-50 border-slate-200 rounded-lg text-xs cursor-default resize-none" />
          </SectionContainer>

          {/* Response Creativity */}
          <SectionContainer label="Response Creativity">
            <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span className={responseCreativity === 0 ? "text-[#4A6CF7]" : ""}>0<br />보수적<br />일관성</span>
                <span className={responseCreativity === 1 ? "text-[#4A6CF7]" : ""}>1<br />균형<br />최적</span>
                <span className={responseCreativity === 2 ? "text-[#4A6CF7]" : ""}>2<br />창의적<br />다양성</span>
              </div>
              <input
                type="range"
                min="0"
                max="2"
                step="1"
                value={responseCreativity}
                onChange={(e) => setResponseCreativity(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#4A6CF7]"
              />
              <p className="text-center text-xs font-bold text-slate-700">{creativityText}</p>
            </div>
          </SectionContainer>

          {/* 도구 선택 (변경가능) */}
          <SectionContainer label="도구 선택" badge="changeable">
            <div className="space-y-4 rounded-lg border border-slate-200 p-4">
              <p className="text-xs text-slate-400 font-semibold mb-2">도구를 선택해주세요.</p>

              {/* 공용 도구 */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Globe className="h-4 w-4 text-[#3B82F6]" />
                  공용 도구 <span className="text-[10px] text-slate-400 font-normal">(관리자가 미리 설정)</span>
                </div>
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-150 hover:bg-slate-50 cursor-pointer transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-800">Tavily 웹서치</span>
                    <span className="text-[11px] text-slate-400 mt-0.5">Tavily MCP 연동으로 워크플로우 자동화</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={mcpTavily}
                    onChange={(e) => setMcpTavily(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                  />
                </label>
              </div>

              {/* 개인 도구 */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Users className="h-4 w-4 text-[#8B5CF6]" />
                  개인 도구 <span className="text-[10px] text-slate-400 font-normal">(개별 설정 필요)</span>
                </div>
                
                {/* Google Calendar */}
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-150 hover:bg-slate-50 cursor-pointer transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-800">Google Calendar</span>
                    <span className="text-[11px] text-slate-400 mt-0.5">구글 캘린더 MCP 연동을 통한 일정 관리 및 조회</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={mcpGoogleCalendar}
                    onChange={(e) => setMcpGoogleCalendar(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                  />
                </label>

                {/* Didim RAG Checkbox & Input Box */}
                <div className="rounded-lg border border-slate-150 overflow-hidden">
                  <label className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50 cursor-pointer transition-colors">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800">Didim RAG</span>
                      <span className="text-[11px] text-slate-400 mt-0.5 font-medium">Didim RAG 연동으로 다양한 데이터소스 조회</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={ragEnabled}
                      onChange={(e) => {
                        setRagEnabled(e.target.checked);
                        if (!e.target.checked) setRagProjectId("");
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                    />
                  </label>
                  {ragEnabled && (
                    <div className="px-3 pb-3 bg-slate-50/50 border-t border-slate-100 pt-2 animate-in slide-in-from-top-1 duration-150">
                      <Input
                        value={ragProjectId}
                        onChange={(e) => setRagProjectId(e.target.value)}
                        placeholder="RAG Project ID를 입력해주세요."
                        className="h-9 rounded-lg text-xs bg-white border-slate-200"
                      />
                    </div>
                  )}
                </div>

                {/* Slack */}
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-150 hover:bg-slate-50 cursor-pointer transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-800">Slack</span>
                    <span className="text-[11px] text-slate-400 mt-0.5">Slack MCP 연동으로 워크플로우 자동화</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={mcpSlack}
                    onChange={(e) => setMcpSlack(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                  />
                </label>

                {/* Notion */}
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-150 hover:bg-slate-50 cursor-pointer transition-colors">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-800">Notion</span>
                    <span className="text-[11px] text-slate-400 mt-0.5 font-medium">Notion MCP 연동으로 워크플로우 자동화</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={mcpNotion}
                    onChange={(e) => setMcpNotion(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                  />
                </label>
              </div>
            </div>
          </SectionContainer>

          {/* 공유 및 권한 (변경가능) */}
          <SectionContainer label="공유 및 권한" badge="changeable">
            <div className="space-y-4 rounded-lg border border-slate-200 p-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">접근 권한 설정 (필수값)</label>
                <div className="relative">
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#4A6CF7]/25"
                  >
                    <option value="private">나만보기 (private)</option>
                    <option value="tenant">그룹공개 (tenant)</option>
                    <option value="public">모두공개 (public)</option>
                  </select>
                </div>
              </div>

              {/* Permission Preview Alert Box */}
              <div className="flex items-start gap-2 rounded-lg bg-[#E8EDFF] p-3 text-xs text-[#4A6CF7] font-semibold border border-[#d2dfff]">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="block text-[11px] font-bold">권한 미리보기</span>
                  <span className="block text-[11px] text-[#4A6CF7]/80">{permissionPreviewText}</span>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={chatSelectable}
                  onChange={(e) => setChatSelectable(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                />
                채팅 목록에 표시
              </label>
            </div>
          </SectionContainer>

          {/* 스케줄 설정 (조건부) */}
          <SectionContainer label="스케줄 설정" badge="conditional">
            <div className="space-y-4 rounded-lg border border-slate-200 p-4">
              <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>스케줄은 설정값으로 저장됩니다. 자동 실행(cron)은 후속 연동입니다.</span>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={schedule.enabled}
                  onChange={(e) => setSchedule((s) => ({ ...s, enabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#4A6CF7] focus:ring-[#4A6CF7]"
                />
                자동 실행 설정
              </label>

              {/* Day selection */}
              <div className="flex flex-wrap gap-1.5">
                {dayOptions.map(([value, label]) => {
                  const on = schedule.days.includes(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setSchedule((s) => ({
                          ...s,
                          days: on ? s.days.filter((d) => d !== value) : [...s.days, value],
                        }))
                      }
                      className={cn(
                        "rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors border",
                        on
                          ? "bg-[#4A6CF7] border-[#4A6CF7] text-white"
                          : "bg-white border-slate-200 text-slate-500 hover:border-slate-300",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Time select */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">실행 시간</label>
                <Input
                  type="time"
                  value={schedule.time}
                  onChange={(e) => setSchedule((s) => ({ ...s, time: e.target.value }))}
                  className="h-10 rounded-lg text-xs"
                />
              </div>

              {/* Schedule Prompt */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">실행 프롬프트</label>
                <Textarea
                  value={schedule.prompt}
                  onChange={(e) => setSchedule((s) => ({ ...s, prompt: e.target.value }))}
                  placeholder="자동 실행 시 사용할 프롬프트를 입력해 주세요."
                  rows={4}
                  className="rounded-lg text-xs resize-none"
                />
              </div>
            </div>
          </SectionContainer>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            className="rounded-lg text-xs font-semibold cursor-pointer h-10 px-4"
            onClick={() => navigate("/agents")}
          >
            닫기
          </Button>
          <Button
            type="button"
            onClick={() => void save()}
            disabled={patch.isPending}
            className="rounded-lg bg-[#4A6CF7] hover:bg-[#3B5DE8] text-white text-xs font-semibold h-10 px-4 cursor-pointer"
          >
            {patch.isPending ? "저장 중..." : "입력정보 적용 >>"}
          </Button>
        </div>

        {/* Floating status notifications */}
        {saveMsg && <p className="mt-2 text-xs font-semibold text-green-700 bg-green-50 p-2 rounded-lg">{saveMsg}</p>}
        {saveErr && <p className="mt-2 text-xs font-semibold text-red-600 bg-red-50 p-2 rounded-lg">{saveErr}</p>}
      </div>

      {/* Right Pane - Agent Test Panel */}
      <div className="flex flex-col bg-slate-50 p-6 overflow-hidden max-h-[calc(100vh-3.5rem)]">
        <h2 className="text-sm font-bold text-slate-800">에이전트 테스트</h2>
        <p className="mt-1 text-[11px] font-semibold text-[#4A6CF7]">
          ※ 입력 정보 변경 시 '입력 정보 적용' 버튼을 반드시 눌러야 테스트에 반영됩니다.
        </p>

        <div className="mt-4 flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex-1 overflow-y-auto p-4 bg-[#F8F9FA]">
            {testOut ? (
              <pre className="whitespace-pre-wrap text-xs text-slate-800 font-sans leading-relaxed">{testOut}</pre>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                <MessageSquare className="mb-3 h-12 w-12 text-[#4A6CF7]/30" />
                <p className="text-xs leading-relaxed text-slate-500 font-medium">
                  에이전트에게 메시지를 보내
                  <br />
                  어떻게 응답하는지 테스트 해보세요
                </p>
              </div>
            )}
          </div>
          <div className="border-t border-slate-100 p-3 bg-white">
            <ChatComposer
              value={testInput}
              onChange={setTestInput}
              onSend={() => void runTest()}
              disabled={testing}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Custom Section Container with Badge Styling
function SectionContainer({
  label,
  badge,
  children,
}: {
  label: string;
  badge?: "no-change" | "changeable" | "conditional";
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 bg-white shadow-sm space-y-2.5">
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-extrabold text-slate-900">{label}</span>
        {badge === "no-change" && (
          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-red-50 text-red-500 border border-red-100">
            변경불가
          </span>
        )}
        {badge === "changeable" && (
          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-green-50 text-green-600 border border-green-100">
            변경가능
          </span>
        )}
        {badge === "conditional" && (
          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-50 text-amber-600 border border-amber-150">
            조건부
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
