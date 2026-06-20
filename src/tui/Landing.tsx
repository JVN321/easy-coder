import React, { useState } from "react";
import { Box, Text, useInput, useWindowSize } from "ink";
import TextInput from "ink-text-input";
import { loadConfig, saveConfig, type AppConfig } from "../config.js";

const ASCII_TITLE = [
    " ███████╗ █████╗ ███████╗██╗   ██╗     ██████╗ ██████╗ ██████╗ ███████╗██████╗ ",
    " ██╔════╝██╔══██╗██╔════╝╚██╗ ██╔╝    ██╔════╝██╔═══██╗██╔══██╗██╔════╝██╔══██╗",
    " █████╗  ███████║███████╗ ╚████╔╝     ██║     ██║   ██║██║  ██║█████╗  ██████╔╝",
    " ██╔══╝  ██╔══██║╚════██║  ╚██╔╝      ██║     ██║   ██║██║  ██║██╔══╝  ██╔══██╗",
    " ███████╗██║  ██║███████║   ██║       ╚██████╗╚██████╔╝██████╔╝███████╗██║  ██║",
    " ╚══════╝╚═╝  ╚═╝╚══════╝   ╚═╝        ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝",
];

const COMMANDS = [
    { cmd: "/provider", description: "Switch AI provider" },
    { cmd: "/model",    description: "Set model name for current provider" },
    { cmd: "/key",      description: "Set API key for current provider" },
    { cmd: "/url",      description: "Set base URL for current provider" },
];
const PROVIDERS = ["openai", "anthropic", "local"];

export function Landing({ onStart }: { onStart: (initialMessage?: string) => void }) {
    const [query, setQuery] = useState("");
    const [config, setConfig] = useState<AppConfig>(loadConfig());
    const [editingField, setEditingField] = useState<"none" | "apiKey" | "model" | "baseURL">("none");
    const [editValue, setEditValue] = useState("");

    const { columns, rows } = useWindowSize();

    // Dropdown state
    const [showDropdown, setShowDropdown] = useState(false);
    const [dropdownItems, setDropdownItems] = useState<string[]>([]);
    const [dropdownIndex, setDropdownIndex] = useState(0);

    useInput((inputChar, key) => {
        // If editing a field (k/m/b), escape closes it
        if (editingField !== "none") {
            if (key.escape) setEditingField("none");
            return;
        }

        // Dropdown navigation
        if (showDropdown) {
            if (key.upArrow) {
                setDropdownIndex(prev => Math.max(0, prev - 1));
                return;
            }
            if (key.downArrow) {
                setDropdownIndex(prev => Math.min(dropdownItems.length - 1, prev + 1));
                return;
            }
            if (key.escape) {
                setShowDropdown(false);
                return;
            }
            if (key.tab || key.return) {
                const selected = dropdownItems[dropdownIndex];
                if (selected) {
                    if (query.startsWith("/provider")) {
                        const newConfig = { ...config, activeProvider: selected as any };
                        setConfig(newConfig);
                        saveConfig(newConfig);
                        setQuery("");
                        setShowDropdown(false);
                    } else {
                        setQuery(selected + " ");
                        setShowDropdown(false);
                        setDropdownIndex(0);
                    }
                }
                return;
            }
        }

        // Key shortcuts for editing provider settings
        if (!query && inputChar === "k") {
            setEditingField("apiKey");
            setEditValue(config.providers[config.activeProvider].apiKey || "");
        }
        if (!query && inputChar === "m") {
            setEditingField("model");
            setEditValue(config.providers[config.activeProvider].model || "");
        }
        if (!query && inputChar === "b") {
            setEditingField("baseURL");
            setEditValue(config.providers[config.activeProvider].baseURL || "");
        }
    });

    // Update dropdown when query changes
    const handleQueryChange = (val: string) => {
        setQuery(val);

        if (!val.startsWith("/")) {
            setShowDropdown(false);
            return;
        }

        const parts = val.split(" ");
        const cmd = parts[0] ?? "";
        const hasArg = parts.length > 1;

        if (!hasArg) {
            // Show matching commands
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

    const handleSubmit = () => {
        const text = query.trim();
        if (!text) return;

        if (text.startsWith("/")) {
            const parts = text.split(" ");
            const cmd = parts[0] ?? "";
            const arg = parts.slice(1).join(" ").trim();

            if (cmd === "/provider") {
                if (PROVIDERS.includes(arg)) {
                    const newConfig = { ...config, activeProvider: arg as any };
                    setConfig(newConfig);
                    saveConfig(newConfig);
                }
                setQuery("");
                setShowDropdown(false);
                return;
            }
            if (cmd === "/model") {
                const updated = { ...config, providers: { ...config.providers, [config.activeProvider]: { ...config.providers[config.activeProvider], model: arg } } };
                setConfig(updated);
                saveConfig(updated);
                setQuery("");
                return;
            }
            if (cmd === "/key") {
                const updated = { ...config, providers: { ...config.providers, [config.activeProvider]: { ...config.providers[config.activeProvider], apiKey: arg } } };
                setConfig(updated);
                saveConfig(updated);
                setQuery("");
                return;
            }
            if (cmd === "/url") {
                const updated = { ...config, providers: { ...config.providers, [config.activeProvider]: { ...config.providers[config.activeProvider], baseURL: arg } } };
                setConfig(updated);
                saveConfig(updated);
                setQuery("");
                return;
            }
        }

        setShowDropdown(false);
        onStart(text);
    };

    const activeProv = config.providers[config.activeProvider];

    return (
        <Box flexDirection="column" width={columns} height={rows} paddingX={3} paddingY={1}>
            {/* ASCII title */}
            <Box flexDirection="column" marginBottom={1}>
                {ASCII_TITLE.map((line, i) => (
                    <Text key={i} color="cyan" bold wrap="truncate">{line}</Text>
                ))}
                <Text color="gray" dimColor>  agent harness · terminal-first AI runtime</Text>
            </Box>

            {/* Status bar */}
            <Box flexDirection="row" marginBottom={1} gap={3}>
                <Text color="cyan">provider <Text color="white" bold>{config.activeProvider}</Text></Text>
                <Text color="cyan">model <Text color="white" bold>{activeProv.model || "—"}</Text></Text>
                <Text color="cyan">key <Text color="white" bold>{activeProv.apiKey ? "•••set" : "not set"}</Text></Text>
            </Box>

            {/* Divider */}
            <Box marginBottom={1}>
                <Text dimColor>{"─".repeat(Math.min(columns - 6, 60))}</Text>
            </Box>

            {/* Edit field */}
            {editingField !== "none" && (
                <Box flexDirection="row" marginBottom={1}>
                    <Text color="yellow" bold>
                        {editingField === "apiKey" ? "API Key" : editingField === "model" ? "Model" : "Base URL"}
                        {" › "}
                    </Text>
                    <TextInput
                        value={editValue}
                        onChange={setEditValue}
                        onSubmit={(val) => {
                            const field = editingField === "apiKey" ? "apiKey" : editingField === "model" ? "model" : "baseURL";
                            const updated = {
                                ...config,
                                providers: {
                                    ...config.providers,
                                    [config.activeProvider]: { ...activeProv, [field]: val }
                                }
                            };
                            setConfig(updated);
                            saveConfig(updated);
                            setEditingField("none");
                        }}
                    />
                    <Text dimColor>  esc to cancel</Text>
                </Box>
            )}

            {/* Dropdown */}
            {showDropdown && (
                <Box flexDirection="column" marginBottom={1} paddingX={1}>
                    {dropdownItems.map((item, i) => {
                        const cmdMeta = COMMANDS.find(c => c.cmd === item);
                        const isProvider = PROVIDERS.includes(item);
                        const isActive = i === dropdownIndex;
                        return (
                            <Box key={item} flexDirection="row" gap={2}>
                                <Text color={isActive ? "cyan" : "gray"} bold={isActive}>
                                    {isActive ? "›" : " "} {item}
                                </Text>
                                {cmdMeta && (
                                    <Text dimColor>{cmdMeta.description}</Text>
                                )}
                                {isProvider && (
                                    <Text dimColor>{item === config.activeProvider ? "(current)" : ""}</Text>
                                )}
                            </Box>
                        );
                    })}
                </Box>
            )}

            {/* Input */}
            {editingField === "none" && (
                <Box flexDirection="row" gap={1}>
                    <Text color="cyan" bold>›</Text>
                    <TextInput
                        value={query}
                        onChange={handleQueryChange}
                        onSubmit={handleSubmit}
                        placeholder="type to start, or / for commands..."
                    />
                </Box>
            )}

            {/* Footer hints */}
            <Box marginTop={1}>
                <Text dimColor>
                    k = api key  m = model  b = base url  /provider  /model  /key  /url
                </Text>
            </Box>
        </Box>
    );
}
