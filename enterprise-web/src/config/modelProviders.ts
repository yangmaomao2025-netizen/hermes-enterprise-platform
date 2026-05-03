import { modelProviderPresets } from './modelProviderPresets';

export type ModelApiType = 'openai' | 'dashscope' | 'anthropic';

export interface DefaultModelProviderOption {
  key: string;
  provider: string;
  label: string;
  apiType: ModelApiType;
  pid: string;
  endpoint: string;
  models: string[];
}

export const modelApiTypeOptions: Array<{ label: string; value: ModelApiType }> = [
  { label: 'OpenAI', value: 'openai' },
  { label: 'Anthropic', value: 'anthropic' }
];

export const defaultModelProviderOptions: DefaultModelProviderOption[] = modelProviderPresets;

export const customModelProviderOption =
  defaultModelProviderOptions.find((item) => item.key === 'custom-template') ??
  defaultModelProviderOptions[defaultModelProviderOptions.length - 1];

export function getDefaultModelProviderOption(
  key: string,
  fallback = defaultModelProviderOptions[0]
) {
  return defaultModelProviderOptions.find((item) => item.key === key) ?? fallback;
}

export function getDefaultModelProviderOptionByRecord(
  pid: string,
  name: string,
  fallback = customModelProviderOption
) {
  return (
    defaultModelProviderOptions.find((item) => item.pid === pid) ||
    defaultModelProviderOptions.find((item) => item.label === name) ||
    fallback
  );
}

export function getDefaultModelProviderOptions(keys: string[]) {
  return keys.flatMap((key) => {
    const item = defaultModelProviderOptions.find((option) => option.key === key);
    return item ? [item] : [];
  });
}
