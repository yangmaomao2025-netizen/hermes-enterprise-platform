import { reactive } from 'vue';
import type {
  AgentItem,
  AuditLog,
  ChatMessage,
  ChatSession,
  MessageChannel,
  ModelService,
  OrgSettings,
  RuntimeLog,
  UserItem
} from './data';
import {
  agents,
  auditLogs,
  chatSessions,
  messageChannels,
  modelServices,
  orgSettings,
  runtimeLogs,
  users
} from './data';

const getStoredAuth = () => {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.localStorage.getItem('nt-hermes-auth');
};

const getStoredValue = (key: string, fallback: string) => {
  if (typeof window === 'undefined') {
    return fallback;
  }
  return window.localStorage.getItem(key) ?? fallback;
};

const state = reactive({
  modelServices: structuredClone(modelServices) as ModelService[],
  messageChannels: structuredClone(messageChannels) as MessageChannel[],
  agents: structuredClone(agents) as AgentItem[],
  chatSessions: structuredClone(chatSessions) as ChatSession[],
  runtimeLogs: structuredClone(runtimeLogs) as RuntimeLog[],
  users: structuredClone(users) as UserItem[],
  auditLogs: structuredClone(auditLogs) as AuditLog[],
  orgSettings: structuredClone(orgSettings) as OrgSettings,
  activeChatId: chatSessions[0]?.id ?? '',
  isAuthenticated: getStoredAuth() === '1',
  themeFamily: getStoredValue('nt-hermes-theme-family', 'claw'),
  themeMode: getStoredValue('nt-hermes-theme-mode', 'system'),
  currentUser: {
    name: '系统管理员',
    email: 'admin@ningtang.health',
    role: '企业管理员'
  }
});

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function usePrototypeStore() {
  const getActiveChat = () =>
    state.chatSessions.find((session) => session.id === state.activeChatId) ?? state.chatSessions[0];

  const upsertModelService = (payload: ModelService) => {
    const index = state.modelServices.findIndex((item) => item.id === payload.id);
    if (index >= 0) {
      state.modelServices[index] = payload;
      return;
    }
    state.modelServices.unshift(payload);
  };

  const removeModelService = (id: string) => {
    state.modelServices = state.modelServices.filter((item) => item.id !== id);
  };

  const toggleModelService = (id: string) => {
    const target = state.modelServices.find((item) => item.id === id);
    if (target) {
      target.enabled = !target.enabled;
      target.updatedAt = new Date().toLocaleString('zh-CN', { hour12: false });
    }
  };

  const upsertChannel = (payload: MessageChannel) => {
    if (payload.isDefault) {
      state.messageChannels.forEach((item) => {
        item.isDefault = false;
      });
    }
    const index = state.messageChannels.findIndex((item) => item.id === payload.id);
    if (index >= 0) {
      state.messageChannels[index] = payload;
      return;
    }
    state.messageChannels.unshift(payload);
  };

  const toggleChannelStatus = (id: string) => {
    const target = state.messageChannels.find((item) => item.id === id);
    if (target) {
      target.status = target.status === 'enabled' ? 'disabled' : 'enabled';
    }
  };

  const removeChannel = (id: string) => {
    state.messageChannels = state.messageChannels.filter((item) => item.id !== id);
  };

  const upsertAgent = (payload: AgentItem) => {
    if (payload.isDefault) {
      state.agents.forEach((item) => {
        item.isDefault = false;
      });
    }
    const index = state.agents.findIndex((item) => item.id === payload.id);
    if (index >= 0) {
      state.agents[index] = payload;
      return;
    }
    state.agents.unshift(payload);
  };

  const removeAgent = (id: string) => {
    const target = state.agents.find((item) => item.id === id);
    state.agents = state.agents.filter((item) => item.id !== id);
    if (target?.isDefault && state.agents.length > 0) {
      state.agents[0].isDefault = true;
    }
  };

  const createChat = () => {
    const session: ChatSession = {
      id: uid('chat'),
      title: '新建对话',
      updatedAt: new Date().toLocaleDateString('zh-CN'),
      model: 'Bailian Coding',
      messages: [
        {
          id: uid('msg'),
          role: 'assistant',
          content: '新的对话已创建。你可以直接输入问题，或上传一份文档让我帮你分析。',
          createdAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    state.chatSessions.unshift(session);
    state.activeChatId = session.id;
  };

  const renameChat = (id: string, title: string) => {
    const target = state.chatSessions.find((item) => item.id === id);
    if (target) {
      target.title = title;
    }
  };

  const deleteChat = (id: string) => {
    state.chatSessions = state.chatSessions.filter((item) => item.id !== id);
    state.activeChatId = state.chatSessions[0]?.id ?? '';
  };

  const sendMessage = (content: string) => {
    const session = getActiveChat();
    if (!session) {
      return;
    }
    const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const userMessage: ChatMessage = {
      id: uid('msg'),
      role: 'user',
      content,
      createdAt: now
    };
    session.messages.push(userMessage);
    session.updatedAt = new Date().toLocaleDateString('zh-CN');
    if (session.title === '新建对话') {
      session.title = content.slice(0, 12) || '新建对话';
    }
    window.setTimeout(() => {
      session.messages.push({
        id: uid('msg'),
        role: 'assistant',
        content: `已收到你的问题：“${content}”。这是原型环境下的模拟回复，正式版会由实际模型服务返回内容，并结合企业知识库与运行数据进行增强。`,
        createdAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      });
    }, 500);
  };

  const upsertUser = (payload: UserItem) => {
    const index = state.users.findIndex((item) => item.id === payload.id);
    if (index >= 0) {
      state.users[index] = payload;
      return;
    }
    state.users.unshift(payload);
  };

  const toggleUserStatus = (id: string) => {
    const target = state.users.find((item) => item.id === id);
    if (target) {
      target.status = target.status === 'active' ? 'inactive' : 'active';
    }
  };

  const replaceUsers = (payload: UserItem[]) => {
    state.users = payload.map((item) => ({ ...item }));
  };

  const saveSettings = (payload: OrgSettings) => {
    state.orgSettings = payload;
  };

  const setThemeFamily = (themeFamily: string) => {
    state.themeFamily = themeFamily;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('nt-hermes-theme-family', themeFamily);
    }
  };

  const setThemeMode = (themeMode: string) => {
    state.themeMode = themeMode;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('nt-hermes-theme-mode', themeMode);
    }
  };

  const login = (email: string) => {
    state.isAuthenticated = true;
    state.currentUser = {
      name: email.includes('admin') ? '系统管理员' : '业务用户',
      email,
      role: email.includes('admin') ? '企业管理员' : '普通用户'
    };
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('nt-hermes-auth', '1');
      window.localStorage.setItem('nt-hermes-user', JSON.stringify(state.currentUser));
    }
  };

  const logout = () => {
    state.isAuthenticated = false;
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('nt-hermes-auth');
      window.localStorage.removeItem('nt-hermes-user');
    }
  };

  if (typeof window !== 'undefined') {
    const storedUser = window.localStorage.getItem('nt-hermes-user');
    if (storedUser) {
      try {
        state.currentUser = JSON.parse(storedUser);
      } catch {
        // ignore bad local state
      }
    }
  }

  return {
    state,
    uid,
    getActiveChat,
    upsertModelService,
    removeModelService,
    toggleModelService,
    upsertChannel,
    toggleChannelStatus,
    removeChannel,
    upsertAgent,
    removeAgent,
    createChat,
    renameChat,
    deleteChat,
    sendMessage,
    upsertUser,
    toggleUserStatus,
    replaceUsers,
    saveSettings,
    setThemeFamily,
    setThemeMode,
    login,
    logout
  };
}
