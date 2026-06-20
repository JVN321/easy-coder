import type { Message } from '../types/message.js';

/**
 * Maps the application's internal UI-focused message format into the strictly 
 * structured ModelMessage format expected by the Vercel AI SDK (v5).
 *
 * Schema source: @ai-sdk/provider-utils ToolCallPart / ToolResultPart / ModelMessage
 * 
 * Key differences from naive mapping:
 * - ToolCallPart uses `input` (not `args`)
 * - ToolResultPart uses `output: { type: 'json'|'text'|'error-text', value }` (not `result`)
 * - Tool calls must be nested inside an `assistant` message content array
 * - Tool results must be nested inside a `tool` message content array
 * - UI-only roles (system logs, thinking) are dropped
 */
export function mapMessagesToCoreMessages(messages: Message[]): any[] {
    const coreMessages: any[] = [];

    for (const msg of messages) {
        // Drop UI-only roles — the LLM should not see these
        if (msg.role === "system" || msg.role === "thinking") {
            continue;
        }

        if (msg.role === "user") {
            coreMessages.push({ role: "user", content: msg.content });

        } else if (msg.role === "assistant") {
            coreMessages.push({ role: "assistant", content: msg.content });

        } else if (msg.role === "tool-call") {
            // ToolCallPart schema: { type, toolCallId, toolName, input }
            const callPart = {
                type: "tool-call" as const,
                toolCallId: msg.toolCallId || `call-${Math.random().toString(36).substring(2, 9)}`,
                toolName: msg.toolName || "",
                input: msg.toolArgs ?? {}
            };

            const lastMsg = coreMessages[coreMessages.length - 1];
            if (lastMsg && lastMsg.role === "assistant") {
                // Upgrade string content to array so we can append the tool call part
                if (typeof lastMsg.content === "string") {
                    lastMsg.content = lastMsg.content
                        ? [{ type: "text", text: lastMsg.content }, callPart]
                        : [callPart];
                } else if (Array.isArray(lastMsg.content)) {
                    lastMsg.content.push(callPart);
                }
            } else {
                // No preceding assistant message — create one
                coreMessages.push({ role: "assistant", content: [callPart] });
            }

        } else if (msg.role === "tool-result" || msg.role === "tool-error") {
            // ToolResultPart schema: { type, toolCallId, toolName, output: ToolResultOutput }
            // ToolResultOutput must be { type: 'json'|'text'|'error-text'|..., value }
            const isError = msg.role === "tool-error";
            const rawResult = msg.toolResult as { output?: string; error?: string } | undefined;

            let output: any;
            if (isError) {
                // Use error-text output type for errors
                output = { type: "error-text", value: rawResult?.error ?? msg.content };
            } else {
                // The tool returns { output, error } — pass as json so the LLM sees the full object
                output = rawResult !== undefined
                    ? { type: "json", value: rawResult }
                    : { type: "text", value: msg.content };
            }

            const resultPart = {
                type: "tool-result" as const,
                toolCallId: msg.toolCallId || `call-${Math.random().toString(36).substring(2, 9)}`,
                toolName: msg.toolName || "",
                output
            };

            const lastMsg = coreMessages[coreMessages.length - 1];
            if (lastMsg && lastMsg.role === "tool") {
                lastMsg.content.push(resultPart);
            } else {
                coreMessages.push({ role: "tool", content: [resultPart] });
            }
        }
    }

    return coreMessages;
}
