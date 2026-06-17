import React, { useState, useEffect } from "react";
import { Box, Text, useStdout } from "ink";
import TextInput from "ink-text-input";
import Spinner from "ink-spinner";
import { Landing } from "./Landing.js";
import { ChatHistory, type Message } from "./ChatHistory.js";

interface AppProps {
    title: string;
}

export function App({ title }: AppProps) {
    const { write } = useStdout();
    const [status, setStatus] = useState<"landing" | "chat">("landing");

    useEffect(() => {
        write('\x1b[2J\x1b[H'); // ANSI escape code to clear screen and move cursor home
    }, [status, write]);

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    const handleStart = (initialMessage?: string) => {
        setStatus("chat");
        if (initialMessage) {
            handleSend(initialMessage);
        }
    };

    const handleSend = (text: string) => {
        if (!text.trim()) return;
        
        const userMsg: Message = { role: "user", content: text };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setIsTyping(true);

        setTimeout(() => {
            const aiMsg: Message = { 
                role: "assistant", 
                content: `I received your message: "${text}". The AI loop will be implemented in Phase 2.` 
            };
            setMessages(prev => [...prev, aiMsg]);
            setIsTyping(false);
        }, 1000);
    };

    if (status === "landing") {
        return <Landing onStart={handleStart} />;
    }

    return (
        <Box flexDirection="column" height={20}>
            <Box borderStyle="single" borderColor="cyan" paddingX={1}>
                <Text bold color="cyan">{title}</Text>
            </Box>

            <Box flexGrow={1} flexDirection="column">
                <ChatHistory messages={messages} height={15} />
            </Box>

            <Box flexDirection="column" marginTop={1}>
                {isTyping && (
                    <Box marginBottom={1}>
                        <Text color="yellow">
                            <Spinner type="dots" /> Thinking...
                        </Text>
                    </Box>
                )}
                
                <Box borderStyle="round" borderColor="blue" paddingX={1}>
                    <Text color="blue">Prompt: </Text>
                    <TextInput 
                        value={input} 
                        onChange={setInput} 
                        onSubmit={handleSend}
                    />
                </Box>
            </Box>
        </Box>
    );
}