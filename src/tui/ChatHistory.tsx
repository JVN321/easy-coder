import React, { useEffect, useRef, useState } from "react";
import { Box, Text, useInput } from "ink";
import type { Message } from "../types/message.js";

interface ChatHistoryProps {
    messages: Message[];
    viewportHeight: number;
    width: number;
}

interface VisualLine {
    text: string;
    color: string;
    bold?: boolean;
    dim?: boolean;
}

// Word-wrap a string to fit within maxWidth columns
function wordWrap(text: string, maxWidth: number): string[] {
    if (maxWidth <= 0) return [""];
    const result: string[] = [];
    for (const paragraph of text.split("\n")) {
        if (paragraph.length <= maxWidth) { result.push(paragraph); continue; }
        const words = paragraph.split(" ");
        let cur = "";
        for (const word of words) {
            if (!cur) {
                // Break words longer than maxWidth
                let w = word;
                while (w.length > maxWidth) { result.push(w.slice(0, maxWidth)); w = w.slice(maxWidth); }
                cur = w;
            } else if (cur.length + 1 + word.length <= maxWidth) {
                cur += " " + word;
            } else {
                result.push(cur);
                cur = word;
            }
        }
        if (cur) result.push(cur);
    }
    return result.length ? result : [""];
}

// Build box-art top border
function boxTop(label: string, width: number, color: string): VisualLine {
    const fill = "─".repeat(Math.max(0, width - label.length - 5));
    return { text: `╭─ ${label} ${fill}╮`, color, bold: true };
}

// Build box-art bottom border
function boxBottom(width: number, color: string): VisualLine {
    return { text: `╰${"─".repeat(width - 2)}╯`, color, bold: true };
}

// Build a content line inside a box (with │ side bars)
function boxLine(text: string, width: number, color: string, dim?: boolean): VisualLine {
    const inner = width - 4;
    const padded = text.slice(0, inner).padEnd(inner);
    return { text: `│ ${padded} │`, color, ...(dim ? { dim } : {}) };
}

// Convert all messages into a flat array of visual lines we can scroll precisely
function buildLines(messages: Message[], width: number): VisualLine[] {
    const lines: VisualLine[] = [];
    const blank = (): void => { lines.push({ text: "", color: "white" }); };

    for (const msg of messages) {
        if (msg.role === "user") {
            lines.push({ text: " › you", color: "cyan", bold: true });
            for (const l of wordWrap(msg.content, width - 4)) {
                lines.push({ text: `   ${l}`, color: "white" });
            }
            blank();

        } else if (msg.role === "assistant") {
            lines.push({ text: " › ai", color: "#a855f7", bold: true });
            for (const l of wordWrap(msg.content, width - 4)) {
                lines.push({ text: `   ${l}`, color: "#e5e5e5" });
            }
            blank();

        } else if (msg.role === "thinking") {
            lines.push({ text: " ~ thinking", color: "gray", dim: true });
            for (const l of wordWrap(msg.content, width - 4)) {
                lines.push({ text: `   ${l}`, color: "gray", dim: true });
            }
            blank();

        } else if (msg.role === "tool-call") {
            const label = `⚙  ${msg.toolName ?? "tool"}`;
            const code = msg.toolArgs?.code ? String(msg.toolArgs.code) : msg.content;
            lines.push(boxTop(label, width, "#3b82f6"));
            for (const l of wordWrap(code, width - 4)) {
                lines.push(boxLine(l, width, "#7dd3fc"));
            }
            lines.push(boxBottom(width, "#3b82f6"));
            blank();

        } else if (msg.role === "tool-result") {
            const body = msg.content.replace(/^Tool ".+" output:\n/, "");
            lines.push(boxTop("✓  output", width, "#22c55e"));
            for (const l of wordWrap(body, width - 4)) {
                lines.push(boxLine(l, width, "#86efac"));
            }
            lines.push(boxBottom(width, "#22c55e"));
            blank();

        } else if (msg.role === "tool-error") {
            const body = msg.content.replace(/^Tool ".+" (error|failed):\n?/, "");
            lines.push(boxTop("✗  error", width, "#ef4444"));
            for (const l of wordWrap(body, width - 4)) {
                lines.push(boxLine(l, width, "#fca5a5"));
            }
            lines.push(boxBottom(width, "#ef4444"));
            blank();

        } else {
            // system
            lines.push({ text: ` ! ${msg.content}`, color: "yellow", dim: true });
            blank();
        }
    }

    return lines;
}

export function ChatHistory({ messages, viewportHeight, width }: ChatHistoryProps) {
    const [scrollOffset, setScrollOffset] = useState(0); // lines from bottom
    const prevMsgCount = useRef(messages.length);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        if (messages.length !== prevMsgCount.current) {
            prevMsgCount.current = messages.length;
            setScrollOffset(0);
        }
    }, [messages.length]);

    const allLines = buildLines(messages, width);
    const total = allLines.length;
    const maxScroll = Math.max(0, total - viewportHeight);

    // Keyboard scrolling: arrows = 2 lines, page keys = half viewport
    // Guard ensures keys do nothing when content fits in the viewport
    useInput((_input, key) => {
        if (maxScroll === 0) return;
        if (key.downArrow)  setScrollOffset(prev => Math.max(0, prev - 2));
        if (key.upArrow)    setScrollOffset(prev => Math.min(maxScroll, prev + 2));
        if (key.pageDown)   setScrollOffset(prev => Math.max(0, prev - Math.floor(viewportHeight / 2)));
        if (key.pageUp)     setScrollOffset(prev => Math.min(maxScroll, prev + Math.floor(viewportHeight / 2)));
    });

    // Clamp scrollOffset so we never scroll past the top
    const clampedOffset = Math.min(scrollOffset, Math.max(0, total - viewportHeight));
    const endIdx = Math.max(0, total - clampedOffset);
    const startIdx = Math.max(0, endIdx - viewportHeight);
    const visible = allLines.slice(startIdx, endIdx);

    const canScrollUp = startIdx > 0;
    const canScrollDown = clampedOffset > 0;

    return (
        <Box flexDirection="column" height={viewportHeight} width={width} overflow="hidden">
            {messages.length === 0 ? (
                <Box flexGrow={1} alignItems="center" justifyContent="center">
                    <Text dimColor>start a conversation below</Text>
                </Box>
            ) : (
                <Box flexDirection="column" flexGrow={1} justifyContent="flex-end">
                    {visible.map((line, i) => (
                        <Text key={startIdx + i} color={line.color} bold={!!line.bold} dimColor={!!line.dim}>
                            {line.text}
                        </Text>
                    ))}
                </Box>
            )}
            {(canScrollUp || canScrollDown) && (
                <Box justifyContent="flex-end">
                    <Text dimColor>
                        {canScrollUp ? "↑ " : "  "}scroll{canScrollDown ? " ↓" : "  "}
                    </Text>
                </Box>
            )}
        </Box>
    );
}
