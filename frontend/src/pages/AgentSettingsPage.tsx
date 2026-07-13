import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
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

type Tab = "basic" | "tools" | "share" | "schedule";

export function AgentSettingsPage() {
  const { id } = useParams();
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
    const sched = (cfg.schedule as ScheduleConfig | undefined) ?? {
      enabled: false,
      days: [],
      time: "09:00",
      prompt: "",
    };
    setSchedule(sched);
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

  if (isLoading) return <p className="p-8 text-slate-500">불러오는 중…</p>;
  if (error || !data) {
    return (
      <div className="p-8">
        <p className="text-red-600">{(error as Error)?.message ?? "에이전트를 찾을 수 없습니다"}</p>
        <Link to="/agents" className="mt-4 inline-block text-blue-600">
          목록으로
        </Link>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="border-r border-slate-200 p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <Link to="/agents" className="text-sm text-blue-600">
              ← 에이전트
            </Link>
            <h1 className="mt-1 text-2xl font-semibold">{data.name}</h1>
            <p className="text-sm text-slate-500">v{data.version}</p>
          </div>
          <button
            type="button"
            onClick={() => void save()}
            disabled={patch.isPending}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {patch.isPending ? "저장 중…" : "저장"}
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["basic", "기본"],
              ["tools", "도구 · MCP · RAG"],
              ["share", "공유 및 권한"],
              ["schedule", "스케줄"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={
                tab === key
                  ? "rounded-full bg-slate-900 px-3 py-1 text-sm text-white"
                  : "rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600"
              }
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "basic" && (
          <div className="space-y-3">
            <label className="block text-sm text-slate-600">목표</label>
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <label className="block text-sm text-slate-600">지시사항</label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={8}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>
        )}

        {tab === "tools" && (
          <div className="space-y-4">
            <div>
              <h3 className="font-medium">MCP 서버</h3>
              <div className="mt-2 space-y-2">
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
            </div>
            <div>
              <h3 className="font-medium">지식(RAG) 프로젝트</h3>
              <div className="mt-2 space-y-2">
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
          </div>
        )}

        {tab === "share" && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-600">공개 범위</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="private">나만 (private)</option>
                <option value="tenant">조직 (tenant)</option>
                <option value="public">모두 공개 (public)</option>
              </select>
            </div>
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
          <div className="space-y-4">
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
              스케줄은 설정값으로 저장됩니다. 자동 실행(cron)은 후속 연동입니다.
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={schedule.enabled}
                onChange={(e) => setSchedule((s) => ({ ...s, enabled: e.target.checked }))}
              />
              자동 실행 사용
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
                    className={
                      on
                        ? "rounded-md bg-blue-600 px-2 py-1 text-xs text-white"
                        : "rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600"
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <input
              type="time"
              value={schedule.time}
              onChange={(e) => setSchedule((s) => ({ ...s, time: e.target.value }))}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
            <textarea
              value={schedule.prompt}
              onChange={(e) => setSchedule((s) => ({ ...s, prompt: e.target.value }))}
              placeholder="자동 실행 시 사용할 프롬프트"
              rows={4}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>
        )}

        {saveMsg && <p className="mt-4 text-sm text-green-700">{saveMsg}</p>}
        {saveErr && <p className="mt-4 text-sm text-red-600">{saveErr}</p>}
      </div>

      <div className="flex flex-col bg-slate-50 p-6">
        <h2 className="text-lg font-semibold">에이전트 테스트</h2>
        <p className="mt-1 text-sm text-slate-500">
          메시지를 보내 응답을 확인해보세요
        </p>
        <div className="mt-4 flex-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4 whitespace-pre-wrap text-sm">
          {testOut || "아직 응답이 없습니다"}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            placeholder="메시지를 입력하세요"
            className="flex-1 rounded-md border border-slate-300 px-3 py-2"
            onKeyDown={(e) => {
              if (e.key === "Enter") void runTest();
            }}
          />
          <button
            type="button"
            disabled={testing}
            onClick={() => void runTest()}
            className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {testing ? "…" : "보내기"}
          </button>
        </div>
      </div>
    </div>
  );
}
