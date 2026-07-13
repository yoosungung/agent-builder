import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson, type PageResponse } from "./api";

export interface AccessResource {
  kind: string;
  name: string;
  version: string;
  source_meta_id: number;
  runtime_pool: string;
  has_user_meta: boolean;
  user_meta_required?: boolean;
  requires_knowledge_project?: boolean;
}

export interface SourceMetaItem {
  id: number;
  kind: string;
  name: string;
  version: string;
  visibility?: string;
  chat_selectable?: boolean;
  config?: Record<string, unknown>;
  owner_user_id?: number;
}

export interface GeneralAgentCreate {
  name: string;
  version: string;
  system_prompt: string;
  mcp_servers: string[];
  knowledge_project_ids?: string[];
  delegate_agents?: string[];
  config?: Record<string, unknown>;
  visibility?: string;
  chat_selectable?: boolean;
}

export interface GeneralAgentPatch {
  system_prompt?: string;
  mcp_servers?: string[];
  knowledge_project_ids?: string[];
  config?: Record<string, unknown>;
  visibility?: string;
  chat_selectable?: boolean;
}

export interface ScheduleConfig {
  enabled: boolean;
  days: string[];
  time: string;
  prompt: string;
}

export function useAccessAgents() {
  return useQuery({
    queryKey: ["me", "access-resources", "agent", "chat"],
    queryFn: () =>
      apiJson<PageResponse<AccessResource>>(
        "/api/me/access-resources?kind=agent&surface=chat&limit=100&offset=0",
      ),
  });
}

export function useSourceMetaAgents() {
  return useQuery({
    queryKey: ["source-meta", "agent"],
    queryFn: () =>
      apiJson<PageResponse<SourceMetaItem>>(
        "/api/source-meta?kind=agent&limit=100&offset=0",
      ),
  });
}

export function useSourceMeta(id: number | null) {
  return useQuery({
    queryKey: ["source-meta", id],
    queryFn: () => apiJson<SourceMetaItem>(`/api/source-meta/${id}`),
    enabled: id != null && id > 0,
  });
}

export function useAccessibleMcps() {
  return useQuery({
    queryKey: ["me", "access-resources", "mcp"],
    queryFn: () =>
      apiJson<PageResponse<AccessResource>>(
        "/api/me/access-resources?kind=mcp&limit=100&offset=0",
      ),
  });
}

export function useKnowledgeProjects() {
  return useQuery({
    queryKey: ["me", "knowledge-projects"],
    queryFn: () =>
      apiJson<PageResponse<{ id: string; name: string }>>(
        "/api/me/knowledge-projects?limit=100&offset=0",
      ).catch(() => ({ items: [], total: 0, limit: 100, offset: 0 })),
  });
}

export function useCreateGeneralAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: GeneralAgentCreate) =>
      apiJson<SourceMetaItem>("/api/source-meta/general", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["me", "access-resources"] });
      void qc.invalidateQueries({ queryKey: ["source-meta"] });
    },
  });
}

export function usePatchGeneralAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: GeneralAgentPatch }) =>
      apiJson<SourceMetaItem>(`/api/source-meta/general/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: ["source-meta", vars.id] });
      void qc.invalidateQueries({ queryKey: ["me", "access-resources"] });
      void qc.invalidateQueries({ queryKey: ["source-meta", "agent"] });
    },
  });
}

/** slugify display title to agent name constraint */
export function toAgentName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 128) || "agent";
}

export function buildSystemPrompt(goal: string, instructions: string): string {
  const parts = [];
  if (goal.trim()) parts.push(`# 목표\n${goal.trim()}`);
  if (instructions.trim()) parts.push(`# 지시사항\n${instructions.trim()}`);
  return parts.join("\n\n") || "도움이 되는 AI 어시스턴트입니다.";
}

export function parseSystemPrompt(prompt: string): { goal: string; instructions: string } {
  const goalMatch = prompt.match(/#\s*목표\s*\n([\s\S]*?)(?=\n#\s*지시사항|$)/);
  const instrMatch = prompt.match(/#\s*지시사항\s*\n([\s\S]*)$/);
  if (goalMatch || instrMatch) {
    return {
      goal: (goalMatch?.[1] ?? "").trim(),
      instructions: (instrMatch?.[1] ?? "").trim(),
    };
  }
  return { goal: "", instructions: prompt };
}
