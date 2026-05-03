<template>
  <PageHeader title="Agent权限">
    <PageHeaderPrimaryActions :items="headerPrimaryItems" />
  </PageHeader>

  <div class="panel light">
    <div class="filter-bar user-access-filter-bar">
      <el-input v-model="keyword" clearable placeholder="搜索姓名 / 邮箱" />
      <el-select v-model="statusFilter" placeholder="用户状态">
        <el-option label="全部状态" value="all" />
        <el-option label="启用中" value="active" />
        <el-option label="停用" value="inactive" />
      </el-select>
      <el-select v-model="agentFilter" placeholder="智能体">
        <el-option label="全部智能体" value="all" />
        <el-option
          v-for="item in agentItems"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </el-select>
    </div>
  </div>

  <div class="list-stack">
    <div v-for="record in filteredRecords" :key="record.user.id" class="panel light user-access-card">
      <RecordCardShell
        wrapper-class="user-access-card-head"
        main-class="user-access-user-main"
        actions-class="card-actions user-access-actions"
      >
          <div class="agent-card-headline">
            <div class="card-title">{{ record.user.name }}</div>
            <div class="agent-inline-id">{{ record.user.email }}</div>
            <BadgeRow :items="buildUserBadges(record)" />
          </div>

          <InlineInfoRow
            :items="buildUserMetaInfoItems(record)"
            row-class="user-access-meta-line"
            item-class="user-access-meta-item"
          />

          <div class="user-access-assignment-row">
            <div class="user-access-assignment-label">已关联智能体</div>
            <div class="chip-row">
              <el-tag
                v-for="agent in resolveAgents(record.agentIds)"
                :key="agent.id"
                size="small"
                effect="plain"
                class="user-access-agent-tag"
              >
                {{ agent.name }}
              </el-tag>
              <span v-if="record.agentIds.length === 0" class="subtle">未分配</span>
            </div>
          </div>
        <template #actions>
          <el-button class="channel-outline-button compact" @click="openManageDialog(record)">
            管理智能体
          </el-button>
          <el-button class="channel-outline-button compact" @click="openWebChannel(record.user.id)">
            查看会话
          </el-button>
        </template>
      </RecordCardShell>
    </div>

    <div v-if="filteredRecords.length === 0" class="panel light user-access-empty panel-empty-state">
      没有匹配的用户记录
    </div>
  </div>

  <el-dialog
    v-model="manageDialogVisible"
    width="760px"
    :title="manageTarget ? `${manageTarget.user.name} · Agent权限` : 'Agent权限'"
    class="user-access-dialog"
  >
    <template v-if="manageTarget">
      <div class="user-access-dialog-head surface-info-banner">
        <div class="user-access-dialog-user">
          <div class="status-name">{{ manageTarget.user.name }}</div>
          <div class="status-detail">{{ manageTarget.user.email }} · {{ manageTarget.user.role }}</div>
        </div>
        <div class="status-detail">授权关系：企业平台扩展配置</div>
      </div>

      <div class="list-stack">
        <label
          v-for="agent in agentItems"
          :key="agent.id"
          class="user-access-agent-option selection-option-card"
          :class="{ active: selectedAgentIds.includes(agent.id) }"
        >
          <div class="user-access-agent-option-check selection-option-check">
            <el-checkbox v-model="selectedAgentIds" :label="agent.id" />
          </div>
          <div class="user-access-agent-option-main selection-option-main">
            <div class="user-access-agent-option-head selection-option-head">
              <div class="status-name">{{ agent.name }}</div>
              <div class="chip-row">
                <el-tag v-if="agent.isDefault" size="small" type="primary">默认</el-tag>
                <el-tag
                  size="small"
                  :type="agent.runtimeType === 'acp' ? 'warning' : 'success'"
                  effect="plain"
                >
                  {{ agent.runtimeType === 'acp' ? 'ACP' : 'Embedded' }}
                </el-tag>
              </div>
            </div>
            <div class="user-access-agent-option-meta selection-option-meta">
              <span>主模型：{{ agent.modelPrimary }}</span>
              <span>Workspace：{{ agent.workspace }}</span>
            </div>
          </div>
        </label>
      </div>

      <div class="user-access-dialog-note notice-panel">
        智能体清单与授权主数据均读取自企业平台扩展配置；取消关联时同步清理对应 Web 会话。
      </div>

      <div class="user-access-dialog-note notice-panel warning">
        取消关联某个智能体时，会同时清除该用户在该智能体下的 Web 历史会话。
      </div>
    </template>

    <template #footer>
      <div class="dialog-footer-right">
        <el-button class="channel-outline-button" @click="manageDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveAgentBindings">保存</el-button>
      </div>
    </template>
  </el-dialog>

</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import BadgeRow, { type BadgeRowItem } from '../components/BadgeRow.vue';
import InlineInfoRow from '../components/InlineInfoRow.vue';
import PageHeader from '../components/PageHeader.vue';
import PageHeaderPrimaryActions, {
  type PageHeaderPrimaryActionItem
} from '../components/PageHeaderPrimaryActions.vue';
import RecordCardShell from '../components/RecordCardShell.vue';
import type { AgentItem, UserItem } from '../mock/data';
import {
  fetchPlatformAgents,
  fetchPlatformUsers,
  fetchPlatformUserAccess,
  syncPlatformUserAccess,
  type OpenClawUserAccessItem
} from '../services/openclawLocalApi';
import {
  purgeWidgetSessionsByUserAgents,
  syncWidgetUserAccess
} from '../services/webWidgetApi';

interface UserAccessRecord {
  user: UserItem;
  agentIds: string[];
}

const router = useRouter();
const headerPrimaryItems: PageHeaderPrimaryActionItem[] = [
  { key: 'sync-platform-users', label: '同步平台用户', onClick: syncPlatformUsers }
];

const keyword = ref('');
const statusFilter = ref<'all' | 'active' | 'inactive'>('all');
const agentFilter = ref<'all' | string>('all');
const manageDialogVisible = ref(false);
const manageTarget = ref<UserAccessRecord | null>(null);
const selectedAgentIds = ref<string[]>([]);
const records = ref<UserAccessRecord[]>([]);
const agentItems = ref<AgentItem[]>([]);
const platformUsers = ref<UserItem[]>([]);
const accessItems = ref<OpenClawUserAccessItem[]>([]);

const filteredRecords = computed(() =>
  records.value.filter((record) => {
    const matchesKeyword =
      !keyword.value ||
      record.user.name.includes(keyword.value) ||
      record.user.email.includes(keyword.value);
    const matchesStatus =
      statusFilter.value === 'all' || record.user.status === statusFilter.value;
    const matchesAgent =
      agentFilter.value === 'all' || record.agentIds.includes(agentFilter.value);
    return matchesKeyword && matchesStatus && matchesAgent;
  })
);

function cloneAccessRecords(source: UserAccessRecord[]) {
  return source.map((record) => ({
    user: { ...record.user },
    agentIds: [...record.agentIds]
  }));
}

function buildUserAccessPayload(source: UserAccessRecord[]) {
  return source.map((record) => ({
    userId: record.user.id,
    agentIds: record.agentIds.filter((agentId) => agentItems.value.some((agent) => agent.id === agentId))
  }));
}

function mergeAccessItemsWithUsers(items: OpenClawUserAccessItem[]) {
  const accessMap = new Map(
    items.map((item) => [
      item.userId,
      item.agentIds.filter((agentId) => agentItems.value.some((agent) => agent.id === agentId))
    ])
  );

  return platformUsers.value.map((user) => {
    const agentIds = accessMap.get(user.id) ?? [];
    return {
      user,
      agentIds
    };
  });
}

function resolveAgents(agentIds: string[]) {
  return agentIds
    .map((agentId) => agentItems.value.find((item) => item.id === agentId))
    .filter((item): item is AgentItem => Boolean(item));
}

function buildUserMetaInfoItems(record: UserAccessRecord) {
  return [
    { key: 'user-id', label: '平台账号', value: record.user.id },
    { key: 'source', label: '用户资料来源', value: '企业平台' }
  ];
}

function buildUserBadges(record: UserAccessRecord): BadgeRowItem[] {
  return [
    { key: 'role', label: record.user.role, tone: 'muted', size: 'small' },
    {
      key: 'status',
      label: record.user.status === 'active' ? '启用中' : '停用',
      tone: record.user.status === 'active' ? 'success' : 'muted',
      size: 'small'
    }
  ];
}

function resolveAgentName(agentId: string) {
  return agentItems.value.find((item) => item.id === agentId)?.name ?? agentId;
}

function openManageDialog(record: UserAccessRecord) {
  manageTarget.value = record;
  selectedAgentIds.value = [...record.agentIds];
  manageDialogVisible.value = true;
}

async function saveAgentBindings() {
  if (!manageTarget.value) {
    return;
  }

  const nextIds = [...new Set(selectedAgentIds.value)];
  const removedIds = manageTarget.value.agentIds.filter((agentId) => !nextIds.includes(agentId));

  if (removedIds.length > 0) {
    const removedNames = removedIds.map((agentId) => resolveAgentName(agentId)).join('、');
    try {
      await ElMessageBox.confirm(
        `取消关联 ${removedNames} 后，将清除该用户在对应智能体下的 Web 历史会话，是否继续？`,
        '确认取消关联',
        {
          type: 'warning',
          confirmButtonText: '确认清除',
          cancelButtonText: '返回'
        }
      );
    } catch {
      return;
    }
  }

  manageTarget.value.agentIds = nextIds;
  if (removedIds.length > 0) {
    await purgeWidgetSessionsByUserAgents(manageTarget.value.user.id, removedIds);
  }
  accessItems.value = buildUserAccessPayload(records.value).map((item) => ({
    userId: item.userId,
    agentIds: item.agentIds,
    updatedAt: new Date().toISOString()
  }));
  await syncPlatformUserAccess({
    records: buildUserAccessPayload(records.value)
  });
  await syncWidgetUserAccess(buildUserAccessPayload(records.value));
  manageDialogVisible.value = false;
  ElMessage.success('Agent权限已更新');
}

async function syncPlatformUsers() {
  try {
    await loadPlatformUsers(true, true);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '平台用户同步失败');
  }
}

async function loadPlatformUserAccess(showMessage = false) {
  const payload = await fetchPlatformUserAccess();
  accessItems.value = payload.items.map((item) => ({
    userId: item.userId,
    agentIds: [...item.agentIds],
    updatedAt: item.updatedAt
  }));
  records.value = cloneAccessRecords(mergeAccessItemsWithUsers(accessItems.value));
  await syncWidgetUserAccess(buildUserAccessPayload(records.value));
  if (showMessage) {
    ElMessage.success(`已加载 ${payload.items.length} 条平台 Agent 权限关系`);
  }
}

async function loadPlatformAgents(showMessage = false) {
  const payload = await fetchPlatformAgents();
  agentItems.value = payload.items.map((item) => ({ ...item }));
  records.value = cloneAccessRecords(mergeAccessItemsWithUsers(accessItems.value));
  if (showMessage) {
    ElMessage.success(`已加载 ${payload.items.length} 个平台智能体`);
  }
}

async function loadPlatformUsers(showMessage = false, persistWidget = false) {
  const payload = await fetchPlatformUsers();
  platformUsers.value = payload.items.map((item) => ({ ...item }));
  records.value = cloneAccessRecords(mergeAccessItemsWithUsers(accessItems.value));

  if (persistWidget) {
    await syncWidgetUserAccess(buildUserAccessPayload(records.value));
  }
  if (showMessage) {
    ElMessage.success(`已同步 ${payload.items.length} 位平台用户`);
  }
}

function openWebChannel(userId?: string) {
  router.push({
    path: '/console/web-channel',
    query: userId ? { userId } : undefined
  });
  ElMessage.success('已打开会话查看');
}

onMounted(() => {
  (async () => {
    try {
      await loadPlatformAgents();
    } catch {
      agentItems.value = [];
      records.value = cloneAccessRecords(mergeAccessItemsWithUsers(accessItems.value));
      ElMessage.warning('读取平台智能体清单失败，当前不展示智能体授权项');
    }

    try {
      await loadPlatformUsers(false, false);
    } catch {
      platformUsers.value = [];
      records.value = [];
      ElMessage.warning('读取平台用户失败，当前不展示用户记录');
    }

    try {
      await loadPlatformUserAccess();
    } catch {
      accessItems.value = [];
      records.value = cloneAccessRecords(mergeAccessItemsWithUsers(accessItems.value));
      ElMessage.warning('读取平台 Agent 权限配置失败，当前不展示授权关系');
    }
  })();
});
</script>
