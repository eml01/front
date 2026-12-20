export type McpServerType = 'claude' | 'openai';

export type McpServer = {
  type: McpServerType;
  name: string;
  url: string;
  setup: string[];
};
