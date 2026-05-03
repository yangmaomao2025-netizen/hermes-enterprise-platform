import type { DefaultModelProviderOption } from './modelProviders';

export const modelProviderPresets: DefaultModelProviderOption[] = [
  {
    key: 'bailian-coding-openai',
    provider: '百炼 Coding Plan',
    label: '百炼 Coding Plan / OpenAI',
    apiType: 'openai',
    pid: 'bailian-coding-openai',
    endpoint: 'https://coding.dashscope.aliyuncs.com/v1',
    models: ['qwen3.5-plus', 'glm-5', 'kimi-k2.5', 'MiniMax-M2.5']
  },
  {
    key: 'bailian-coding-anthropic',
    provider: '百炼 Coding Plan',
    label: '百炼 Coding Plan / Anthropic',
    apiType: 'anthropic',
    pid: 'bailian-coding-anthropic',
    endpoint: 'https://coding.dashscope.aliyuncs.com/apps/anthropic',
    models: ['qwen3.5-plus', 'glm-5', 'kimi-k2.5', 'MiniMax-M2.5']
  },
  {
    key: 'minimax-coding-anthropic',
    provider: 'MiniMax Coding Plan',
    label: 'MiniMax Coding Plan / Anthropic',
    apiType: 'anthropic',
    pid: 'minimax-coding-anthropic',
    endpoint: 'https://api.minimaxi.com/anthropic',
    models: ['MiniMax-M2.7']
  },
  {
    key: 'zhipu-coding-openai',
    provider: '智谱 Coding Plan',
    label: '智谱 Coding Plan / OpenAI',
    apiType: 'openai',
    pid: 'zhipu-coding-openai',
    endpoint: 'https://open.bigmodel.cn/api/coding/paas/v4',
    models: ['glm-5', 'glm-5-turbo']
  },
  {
    key: 'kimi-coding-anthropic',
    provider: 'Kimi Coding Plan',
    label: 'Kimi Coding Plan / Anthropic',
    apiType: 'anthropic',
    pid: 'kimi-coding-anthropic',
    endpoint: 'https://api.kimi.com/coding/',
    models: ['kimi-k2.5']
  },
  {
    key: 'custom-template',
    provider: '自定义模板',
    label: '自定义添加模板',
    apiType: 'openai',
    pid: 'custom-template',
    endpoint: 'https://your-endpoint.example.com/v1',
    models: ['custom-model']
  }
];

export const modelProviderPresetKeys = modelProviderPresets.map((item) => item.key);
