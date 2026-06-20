import { spawn } from "child_process";
import { mkdir, writeFile } from "fs/promises";
import crypto from "crypto";

import type {
    ExecutionResult,
    CodeExecutor,
} from "./executorTypes.js";

export class PythonCodeExecutor implements CodeExecutor {
    async execute(code: string): Promise<ExecutionResult> {
        const workspace = `/tmp/run-${crypto.randomUUID()}`;

        await mkdir(workspace, { recursive: true });

        const scriptPath = `${workspace}/script.py`;

        await writeFile(scriptPath, code);

        return new Promise<ExecutionResult>((resolve) => {
            const python = spawn("python3", ["script.py"], {
                cwd: workspace,
            });

            let stdout = "";
            let stderr = "";

            python.stdout.on("data", (data) => {
                stdout += data.toString();
            });

            python.stderr.on("data", (data) => {
                stderr += data.toString();
            });

            python.on("close", (exitCode) => {
                resolve({
                    output: stdout,
                    error: exitCode === 0 ? "" : stderr,
                });
            });

            python.on("error", (err) => {
                resolve({
                    output: "",
                    error: err.message,
                });
            });
        });
    }
}