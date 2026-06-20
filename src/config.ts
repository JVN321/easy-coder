import fs from "fs";
import path from "path";

export interface ProviderConfig {
    apiKey?: string;
    baseURL?: string;
    model?: string;
}

export interface AppConfig {
    providers: {
        openai: ProviderConfig;
        anthropic: ProviderConfig;
        local: ProviderConfig;
    };
    activeProvider: "openai" | "anthropic" | "local";
}

const CONFIG_PATH = path.resolve(process.cwd(), "config.json");

const DEFAULT_CONFIG: AppConfig = {
    providers: {
        openai: {
            apiKey: "",
            baseURL: "https://api.openai.com/v1",
            model: "gpt-4o"
        },
        anthropic: {
            apiKey: "",
            baseURL: "https://api.anthropic.com/v1",
            model: "claude-3-5-sonnet-20240620"
        },
        local: {
            apiKey: "not-needed",
            baseURL: "http://localhost:1234/v1",
            model: "llama3"
        }
    },
    activeProvider: "openai"
};

export function loadConfig(): AppConfig {
    try {
        if (fs.existsSync(CONFIG_PATH)) {
            const data = fs.readFileSync(CONFIG_PATH, "utf8");
            const parsed = JSON.parse(data);
            return {
                providers: {
                    openai: { ...DEFAULT_CONFIG.providers.openai, ...parsed?.providers?.openai },
                    anthropic: { ...DEFAULT_CONFIG.providers.anthropic, ...parsed?.providers?.anthropic },
                    local: { ...DEFAULT_CONFIG.providers.local, ...parsed?.providers?.local }
                },
                activeProvider: parsed?.activeProvider || DEFAULT_CONFIG.activeProvider
            };
        }
    } catch (error) {
        // Fallback to default
    }

    // Save default config if not existing
    saveConfig(DEFAULT_CONFIG);
    return DEFAULT_CONFIG;
}

export function saveConfig(config: AppConfig): void {
    try {
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
    } catch (error) {
        console.error("Failed to save config:", error);
    }
}
