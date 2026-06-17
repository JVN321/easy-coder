import React from "react";
import { Box, Text } from "ink";

export interface Message {
    role: "user" | "assistant" | "system";
    content: string;
}

interface ChatHistoryProps {
    messages: Message[];
    height: number;
}

export function ChatHistory({ messages, height }: ChatHistoryProps) {
    
    return (
        <Box 
            flexDirection="column" 
            height={height} 
            borderStyle="single" 
            borderColor="gray"
            padding={1}
        >
            {messages.length === 0 && (
                <Text dimColor>Conversation history is empty.</Text>
            )}
            {messages.map((msg, i) => (
                <Box key={i} flexDirection="column" marginBottom={1}>
                    <Text bold color={msg.role === "user" ? "blue" : "green"}>
                        {msg.role === "user" ? "You" : "Ai"}:
                    </Text>
                    <Text>{msg.content}</Text>
                </Box>
            ))}
        </Box>
    );
}
