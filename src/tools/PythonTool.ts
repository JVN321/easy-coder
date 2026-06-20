
import { tool } from 'ai'
import { z } from 'zod'
import { PythonCodeExecutor } from '../executors/pythonExecutor.js';

export const pythonTool = tool({
    description: 'Execute Python code',
    inputSchema: z.object({
        code: z.string(),
    }),
    execute: async ({ code }) => {
        const executor = new PythonCodeExecutor();
        const result = await executor.execute(code);
        return { output: result.output, error: result.error };
    },
})