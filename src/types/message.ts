

export type Role =
    | "user"
    | "assistant"
    | "system"
    | "thinking"
    | "tool-call"
    | "tool-result"
    | "tool-error";

export interface Message {
    role: Role;
    content: string;
    toolCallId?: string;
    toolName?: string;
    toolArgs?: any;
    toolResult?: any;
}