

export interface ExecutionResult {
    output: string;
    error?: string;
}

export interface CodeExecutor {
    execute(code: string): Promise<ExecutionResult>;
}