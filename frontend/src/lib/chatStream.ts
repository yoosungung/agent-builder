export interface ParsedSseBlock {
  text?: string;
  error?: string;
  done?: boolean;
}

export function extractTextFromAgentEvent(event: Record<string, unknown>): string | null {
  if (typeof event.text === "string") {
    return event.text || null;
  }
  if (event.event === "on_chat_model_stream") {
    const chunk = (event.data as { chunk?: unknown } | undefined)?.chunk;
    if (typeof chunk === "object" && chunk !== null) {
      const content = (chunk as { content?: unknown }).content;
      if (typeof content === "string") return content || null;
    }
    return null;
  }
  return null;
}

export function parseChatSseBlock(block: string): ParsedSseBlock {
  for (const line of block.split("\n")) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trimStart();
    if (data === "[DONE]") return { done: true };
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(data) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (typeof event.error === "string") return { error: event.error };
    const text = extractTextFromAgentEvent(event);
    if (text) return { text };
  }
  return {};
}
