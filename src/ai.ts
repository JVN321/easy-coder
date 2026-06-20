import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { generateText, type ModelMessage, type LanguageModel } from "ai";
import { loadConfig } from "./config.js";

export function getModelInstance(): LanguageModel {
    const config = loadConfig();
    const providerName = config.activeProvider;
    const providerConfig = config.providers[providerName];

    if (!providerConfig) {
        throw new Error(`Provider "${providerName}" is not configured.`);
    }


    if (providerName === "openai") {
        const apiKey = providerConfig.apiKey || process.env["OPENAI_API_KEY"];
        if (!apiKey) {
            throw new Error("OpenAI API Key is missing. Please set it in config.json or environment.");
        }
        const options: { apiKey: string; baseURL?: string } = { apiKey };
        if (providerConfig.baseURL) {
            options.baseURL = providerConfig.baseURL;
        }
        const openai = createOpenAI(options);
        return openai.chat(providerConfig.model || "gpt-4o");
    } else if (providerName === "anthropic") {
        const apiKey = providerConfig.apiKey || process.env["ANTHROPIC_API_KEY"];
        if (!apiKey) {
            throw new Error("Anthropic API Key is missing. Please set it in config.json or environment.");
        }
        const options: { apiKey: string; baseURL?: string } = { apiKey };
        if (providerConfig.baseURL) {
            options.baseURL = providerConfig.baseURL;
        }
        const anthropic = createAnthropic(options);
        return anthropic(providerConfig.model || "claude-3-5-sonnet-20240620");
    } else if (providerName === "local") {
        // Local is OpenAI-compatible
        const apiKey = providerConfig.apiKey || "not-needed";
        const options: { apiKey: string; baseURL?: string } = { apiKey };
        if (providerConfig.baseURL) {
            options.baseURL = providerConfig.baseURL;
        }
        const localOpenAI = createOpenAI(options);
        return localOpenAI.chat(providerConfig.model || "local-model");
    } else {
        throw new Error(`Unsupported provider: ${providerName}`);
    }
}

export async function generateTextResponse(model: LanguageModel, messages: { role: string; content: string }[]): Promise<string> {
    // Map SDK message role compatibility
    const sdkMessages: ModelMessage[] = messages.map(msg => ({
        role: msg.role === "user" ? "user" : msg.role === "system" ? "system" : "assistant",
        content: msg.content
    }));

    const response = await generateText({
        model: model,
        messages: sdkMessages,
    });

    return response.text;
}


export async function getAIReply(messages: { role: string; content: string }[]): Promise<string> {
    const model = getModelInstance();
    return generateTextResponse(model, messages);
}

