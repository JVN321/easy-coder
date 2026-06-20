

import { ToolLoopAgent, tool } from 'ai';
import { getModelInstance } from "./ai.js";
import { PythonCodeExecutor } from './executors/pythonExecutor.js';
import { pythonTool } from './tools/PythonTool.js';



export function getAgentInstance() {
    return new ToolLoopAgent({
        model: getModelInstance(),
        instructions: 'You are easy coder, a simple minimal coding agent with tool access. You must always verify the outputs/errors of the tools you run (e.g. Python execution). If the tool outputs an error, or the execution results are incorrect/incomplete, write corrected code and execute it again. Continue this cycle to self-correct until you generate the proper verified output, and then present the final result and end the execution.',
        tools: {
            pythonTool
        },
    });
}



