import React, { useState, useEffect } from "react";
import { Box, Text, useInput } from "ink";
import TextInput from "ink-text-input";



export function Landing({ onStart }: { onStart: (initialMessage?: string) => void }) {
    const [query, setQuery] = useState("");

    useInput((input, key) => {
         
    });

    return (
        <Box flexDirection="column" padding={2}>
            <Box marginBottom={1}>
                <Text color="cyan" bold>Agent Harness</Text>
            </Box>
            
            <Text italic color="gray">
                Expert-level knowledge across many different programming languages and frameworks.
            </Text>

            

            <Box marginTop={2} borderStyle="round" paddingX={1}>
                <Text color="blue">Prompt: </Text>
                <TextInput 
                    value={query} 
                    onChange={setQuery} 
                    onSubmit={() => onStart(query)}
                    placeholder="What do you wanna do"
                />
            </Box>
            
            <Box marginTop={1}>
                <Text dimColor>Press Enter to start session</Text>
            </Box>
        </Box>
    );
}
