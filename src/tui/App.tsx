import React, { useState, useEffect } from "react";
import { Box, Text, useStdout, useWindowSize, useInput } from "ink";
import TextInput from "ink-text-input";
import Spinner from "ink-spinner";
import { Landing } from "./Landing.js";
import { ChatHistory } from "./ChatHistory.js";
import type { Message } from "../types/message.js";
import { getAIReply, getModelInstance } from "../ai.js";
import { getAgentInstance } from "../agent.js";
import { loadConfig, saveConfig } from "../config.js";
import { mapMessagesToCoreMessages } from "../utils/messageMapper.js";

interface AppProps {
    title: string;
}

const COMMANDS = [
    { cmd: "/provider", description: "Switch AI provider" },
    { cmd: "/model", description: "Set model name for current provider" },
    { cmd: "/key", description: "Set API key for current provider" },
    { cmd: "/url", description: "Set base URL for current provider" },
];
const PROVIDERS = ["openai", "anthropic", "local"];

export function App({ title }: AppProps) {
    const { write } = useStdout();
    const { columns, rows } = useWindowSize();
    const [status, setStatus] = useState<"landing" | "chat">("landing");
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    // Dropdown state for chat input
    const [showDropdown, setShowDropdown] = useState(false);
    const [dropdownItems, setDropdownItems] = useState<string[]>([]);
    const [dropdownIndex, setDropdownIndex] = useState(0);

    useEffect(() => {
        write('\x1b[2J\x1b[H');
    }, [status, write]);

    // Handle dropdown navigation in chat
    useInput((_char, key) => {
        if (status !== "chat") return;
        if (!showDropdown) return;

        if (key.upArrow) {
            setDropdownIndex(prev => Math.max(0, prev - 1));
        } else if (key.downArrow) {
            setDropdownIndex(prev => Math.min(dropdownItems.length - 1, prev + 1));
        } else if (key.escape) {
            setShowDropdown(false);
        } else if (key.tab || key.return) {
            const selected = dropdownItems[dropdownIndex];
            if (selected) {
                if (input.startsWith("/provider")) {
                    const cfg = loadConfig();
                    cfg.activeProvider = selected as any;
                    saveConfig(cfg);
                    setMessages(prev => [...prev, { role: "system", content: `Switched provider to ${selected}` }]);
                    setInput("");
                    setShowDropdown(false);
                } else {
                    setInput(selected + " ");
                    setShowDropdown(false);
                    setDropdownIndex(0);
                }
            }
        }
    });

    const handleStart = (initialMessage?: string) => {
        setStatus("chat");
        if (initialMessage) {
            // defer to next tick so state has settled
            setTimeout(() => handleSend(initialMessage), 0);
        }
    };

    const handleInputChange = (val: string) => {
        setInput(val);

        if (!val.startsWith("/")) {
            setShowDropdown(false);
            return;
        }
        const parts = val.split(" ");
        const cmd = parts[0] ?? "";
        const hasArg = parts.length > 1;

        if (!hasArg) {
            const matches = COMMANDS.filter(c => c.cmd.startsWith(cmd)).map(c => c.cmd);
            setDropdownItems(matches);
            setDropdownIndex(0);
            setShowDropdown(matches.length > 0);
        } else if (cmd === "/provider") {
            const argPrefix = parts[1] ?? "";
            const matches = PROVIDERS.filter(p => p.startsWith(argPrefix));
            setDropdownItems(matches);
            setDropdownIndex(0);
            setShowDropdown(matches.length > 0);
        } else {
            setShowDropdown(false);
        }
    };

    const handleSend = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        setInput("");
        setShowDropdown(false);

        if (trimmed.startsWith("/")) {
            const parts = trimmed.split(" ");
            const cmd = parts[0] ?? "";
            const arg = parts.slice(1).join(" ").trim();

            if (cmd === "/provider") {
                if (PROVIDERS.includes(arg)) {
                    const cfg = loadConfig();
                    cfg.activeProvider = arg as any;
                    saveConfig(cfg);
                    setMessages(prev => [...prev, { role: "system", content: `↳ provider → ${arg}` }]);
                } else {
                    setMessages(prev => [...prev, { role: "system", content: `Unknown provider "${arg}". Use: ${PROVIDERS.join(" | ")}` }]);
                }
                return;
            }
            if (cmd === "/model") {
                const cfg = loadConfig();
                const prov = cfg.providers[cfg.activeProvider];
                if (prov) { prov.model = arg; saveConfig(cfg); }
                setMessages(prev => [...prev, { role: "system", content: `↳ model → ${arg} (${cfg.activeProvider})` }]);
                return;
            }
            if (cmd === "/key") {
                const cfg = loadConfig();
                const prov = cfg.providers[cfg.activeProvider];
                if (prov) { prov.apiKey = arg; saveConfig(cfg); }
                setMessages(prev => [...prev, { role: "system", content: `↳ api key updated for ${cfg.activeProvider}` }]);
                return;
            }
            if (cmd === "/url") {
                const cfg = loadConfig();
                const prov = cfg.providers[cfg.activeProvider];
                if (prov) { prov.baseURL = arg; saveConfig(cfg); }
                setMessages(prev => [...prev, { role: "system", content: `↳ base URL → ${arg}` }]);
                return;
            }
        }

        const userMsg: Message = { role: "user", content: trimmed };
        const updatedMessages = [...messages, userMsg];
        setMessages(updatedMessages);
        setIsTyping(true);

        try {
            const sdkMessages = mapMessagesToCoreMessages(updatedMessages);

            await getAgentInstance().generate({
                messages: sdkMessages,

                // onStepFinish fires after each agent step (one LLM call + all its tool calls).
                // This gives per-step real-time updates while the multi-step loop continues.
                onStepFinish: async (step) => {
                    try {
                        const newMsgs: Message[] = [];

                        // Thinking / Reasoning
                        if (step.reasoningText) {
                            newMsgs.push({ role: "thinking", content: step.reasoningText });
                        }

                        // Tool calls + results for this step
                        for (const call of step.toolCalls) {
                            const toolCall = call as any;
                            const input = toolCall.input ?? toolCall.args ?? {};

                            let content = `Calling tool "${toolCall.toolName}"`;
                            if (toolCall.toolName === 'pythonTool' && input && typeof input === 'object' && 'code' in input) {
                                content += ` with code:\n${input.code}`;
                            } else if (input && Object.keys(input).length > 0) {
                                content += ` with args:\n${JSON.stringify(input, null, 2)}`;
                            }
                            newMsgs.push({
                                role: "tool-call",
                                content,
                                toolCallId: toolCall.toolCallId,
                                toolName: toolCall.toolName,
                                toolArgs: input
                            });

                            const matchedResult = (step.toolResults as any[]).find(
                                (r: any) => r.toolCallId === toolCall.toolCallId
                            );
                            if (matchedResult) {
                                const res = matchedResult.output as { output?: string; error?: string } | undefined;
                                // error is "" (empty string) when no error — check length
                                const hasError = !!(res?.error && res.error.length > 0);
                                newMsgs.push({
                                    role: hasError ? "tool-error" : "tool-result",
                                    content: hasError
                                        ? `Tool "${toolCall.toolName}" error:\n${res!.error}`
                                        : `Tool "${toolCall.toolName}" output:\n${res?.output?.trim() ?? "(no output)"}`,
                                    toolCallId: toolCall.toolCallId,
                                    toolName: toolCall.toolName,
                                    toolResult: res
                                });
                            }
                        }

                        // Final text for this step
                        if (step.text) {
                            newMsgs.push({ role: "assistant", content: step.text });
                        }

                        if (newMsgs.length > 0) {
                            setMessages(prev => [...prev, ...newMsgs]);
                        }
                    } catch (stepErr: unknown) {
                        const errMsg = stepErr instanceof Error ? stepErr.message : String(stepErr);
                        setMessages(prev => [...prev, { role: "system", content: `[step error] ${errMsg}` }]);
                    }
                }
            });
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : String(error);
            setMessages(prev => [...prev, { role: "system", content: `Error: ${msg}` }]);
        } finally {
            setIsTyping(false);
        }
    };

    if (status === "landing") {
        return <Landing onStart={handleStart} />;
    }

    const cfg = loadConfig();
    const activeProvider = cfg.activeProvider;
    const activeModel = cfg.providers[activeProvider]?.model || "unknown";

    // Reserve rows: 1 header + 1 divider + 1 spinner/gap + 1 input + 1 footer hint
    const headerRows = 1;
    const inputRows = showDropdown ? Math.min(dropdownItems.length, 4) + 2 : 2;
    const chatRows = Math.max(4, rows - headerRows - inputRows);

    return (
        <Box flexDirection="column" width={columns} height={rows}>
            {/* Header */}
            <Box flexDirection="row" paddingX={2} paddingY={0} gap={2}>
                <Text color="cyan" bold>{title}</Text>
                <Text dimColor>·</Text>
                <Text dimColor>{activeProvider}</Text>
                <Text dimColor>{activeModel}</Text>
            </Box>

            {/* Chat area */}
            <Box flexGrow={1} flexDirection="column" paddingX={1}>
                <ChatHistory messages={messages} viewportHeight={chatRows} width={columns - 2} />
            </Box>

            {/* Thinking indicator */}
            {isTyping && (
                <Box paddingX={3}>
                    <Text color="gray"><Spinner type="dots" /> thinking...</Text>
                </Box>
            )}

            {/* Command dropdown */}
            {showDropdown && (
                <Box flexDirection="column" paddingX={3} paddingBottom={0}>
                    {dropdownItems.map((item, i) => {
                        const meta = COMMANDS.find(c => c.cmd === item);
                        const isActive = i === dropdownIndex;
                        return (
                            <Box key={item} flexDirection="row" gap={2}>
                                <Text color={isActive ? "cyan" : "gray"} bold={isActive}>
                                    {isActive ? "›" : " "} {item}
                                </Text>
                                {meta && <Text dimColor>{meta.description}</Text>}
                                {PROVIDERS.includes(item) && item === activeProvider && (
                                    <Text dimColor>(current)</Text>
                                )}
                            </Box>
                        );
                    })}
                </Box>
            )}

            {/* Input */}
            <Box flexDirection="row" paddingX={2} paddingY={1} gap={1}>
                <Text color="cyan" bold>›</Text>
                <TextInput
                    value={input}
                    onChange={handleInputChange}
                    onSubmit={handleSend}
                    placeholder="message or /command..."
                />
            </Box>
        </Box>
    );
}