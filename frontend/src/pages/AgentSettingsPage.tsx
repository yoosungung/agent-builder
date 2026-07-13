import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MessageSquare, Star } from "lucide-react";
import {
  buildSystemPrompt,
  parseSystemPrompt,
  useAccessibleMcps,
  useKnowledgeProjects,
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

type Tab = "basic" | "tools" | "share" | "schedule";

export function AgentSettingsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const metaId = Number(id);
  const { data, isLoading, error, refetch } = useSourceMeta(Number.isFinite(metaId) ? metaId : null);
  const { data: mcps } = useAccessibleMcps();
  const { data: knowledge } = useKnowledgeProjects();
  const patch = usePatchGeneralAgent();

  const [tab, setTab] = useState<Tab>("basic");
  const [goal, setGoal] = useState("");
  const [instructions, setInstructions] = useState("");
  const [visibility, setVisibility] = useState("private");
  const [chatSelectable, setChatSelectable] = useState(true);
  const [mcpServers, setMcpServers] = useState<string[]>([]);
  const [knowledgeIds, setKnowledgeIds] = useState<string[]>([]);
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
    const systemPrompt =
      typeof general.system_prompt === "string" ? general.system_prompt : "";
    const parsed = parseSystemPrompt(systemPrompt);
    setGoal(parsed.goal);
    setInstructions(parsed.instructions || systemPrompt);
    setVisibility(data.visibility ?? "private");
    setChatSelectable(data.chat_selectable !== false);
    setMcpServers(
      Array.isArray(general.mcp_servers) ? (general.mcp_servers as string[]) : [],
    );
    setKnowledgeIds(
      Array.isArray(general.knowledge_project_ids)
        ? (general.knowledge_project_ids as string[])
        : [],
    );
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
      await patch.mutateAsync({
        id: metaId,
        body: {
          system_prompt: buildSystemPrompt(goal, instructions),
          visibility,
          chat_selectable: chatSelectable,
          mcp_servers: mcpServers.length ? mcpServers : undefined,
          knowledge_project_ids: knowledgeIds,
          config: { schedule },
        },
      });
      setSaveMsg("저장되었습니다");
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

  if (isLoading) return <p className="p-8 text-slate-500">불러오는 중...</p>;
  if (error || !data) {
    return (
      <div className="p-8">
        <p className="text-red-600">{(error as Error)?.message ?? "에이전트를 찾을 수 없습니다"}</p>
        <Link to="/agents" className="mt-4 inline-block text-brand">
          목록으로
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-3.5rem)] max-w-6xl gap-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:grid-cols-2">
      <div className="flex flex-col border-r border-slate-100 p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">{data.name}</h1>
            <Star className="h-4 w-4 text-slate-300" />
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" disabled>
              삭제
            </Button>
            <Button type="button" size="sm" onClick={() => void save()} disabled={patch.isPending}>
              에이전트 배포
            </Button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["basic", "기본"],
              ["tools", "도구 선택"],
              ["share", "공유 및 권한"],
              ["schedule", "스케줄 설정"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "rounded-full px-3 py-1 text-sm",
                tab === key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto">
          {tab === "basic" && (
            <>
              <FieldCard label="에이전트명">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <Input value={data.name} readOnly className="bg-slate-50" />
                </div>
              </FieldCard>
              <FieldCard label="목표">
                <Textarea value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} />
              </FieldCard>
              <FieldCard label="지시사항">
                <Textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={8}
                />
              </FieldCard>
            </>
          )}

          {tab === "tools" && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <h3 className="font-medium">도구 선택</h3>
              <div className="space-y-2">
                {(mcps?.items ?? []).map((m) => {
                  const checked = mcpServers.includes(m.name);
                  return (
                    <label key={m.name} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setMcpServers((prev) =>
                            checked ? prev.filter((x) => x !== m.name) : [...prev, m.name],
                          )
                        }
                      />
                      {m.name}
                    </label>
                  );
                })}
                {!mcps?.items?.length && (
                  <p className="text-sm text-slate-500">사용 가능한 MCP가 없습니다</p>
                )}
              </div>
              <h3 className="pt-2 font-medium">지식(RAG)</h3>
              <div className="space-y-2">
                {(knowledge?.items ?? []).map((k) => {
                  const checked = knowledgeIds.includes(k.id);
                  return (
                    <label key={k.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setKnowledgeIds((prev) =>
                            checked ? prev.filter((x) => x !== k.id) : [...prev, k.id],
                          )
                        }
                      />
                      {k.name || k.id}
                    </label>
                  );
                })}
                {!knowledge?.items?.length && (
                  <p className="text-sm text-slate-500">연결된 지식 프로젝트가 없습니다</p>
                )}
              </div>
            </div>
          )}

          {tab === "share" && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <label className="block text-sm font-medium">접근 권한 설정</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="private">나만 (private)</option>
                <option value="tenant">그룹 공개 (tenant)</option>
                <option value="public">모두 공개 (public)</option>
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={chatSelectable}
                  onChange={(e) => setChatSelectable(e.target.checked)}
                />
                채팅 목록에 표시
              </label>
            </div>
          )}

          {tab === "schedule" && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
                스케줄은 설정값으로 저장됩니다. 자동 실행(cron)은 후속 연동입니다.
              </p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={schedule.enabled}
                  onChange={(e) => setSchedule((s) => ({ ...s, enabled: e.target.checked }))}
                />
                자동 실행 설정
              </label>
              <div className="flex flex-wrap gap-2">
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
                        "rounded-md px-2 py-1 text-xs",
                        on ? "bg-brand text-white" : "bg-slate-100 text-slate-600",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <Input
                type="time"
                value={schedule.time}
                onChange={(e) => setSchedule((s) => ({ ...s, time: e.target.value }))}
              />
              <Textarea
                value={schedule.prompt}
                onChange={(e) => setSchedule((s) => ({ ...s, prompt: e.target.value }))}
                placeholder="자동 실행 시 사용할 프롬프트"
                rows={4}
              />
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate("/agents")}>
            닫기
          </Button>
          <Button type="button" onClick={() => void save()} disabled={patch.isPending}>
            {patch.isPending ? "저장 중..." : "입력정보 적용 >>"}
          </Button>
        </div>
        {saveMsg && <p className="mt-2 text-sm text-green-700">{saveMsg}</p>}
        {saveErr && <p className="mt-2 text-sm text-red-600">{saveErr}</p>}
      </div>

      <div className="flex flex-col bg-slate-50 p-6">
        <h2 className="text-lg font-semibold">에이전트 테스트</h2>
        <div className="mt-4 flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex-1 overflow-y-auto p-4">
            {testOut ? (
              <pre className="whitespace-pre-wrap text-sm text-slate-800">{testOut}</pre>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                <MessageSquare className="mb-3 h-14 w-14 opacity-40" />
                <p className="text-sm leading-relaxed">
                  에이전트에게 메시지를 보내
                  <br />
                  어떻게 응답하는지 테스트 해보세요
                </p>
              </div>
            )}
          </div>
          <div className="border-t border-slate-100 p-3">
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

function FieldCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-2 text-sm font-medium text-slate-800">{label}</div>
      {children}
    </div>
  );
}
