/** Envoy agent invoke URL. Override with VITE_AGENTS_INVOKE_URL. */
export function getAgentsInvokeUrl(): string {
  const configured = import.meta.env.VITE_AGENTS_INVOKE_URL?.trim();
  if (configured) return configured;
  return "/v1/agents/invoke";
}
