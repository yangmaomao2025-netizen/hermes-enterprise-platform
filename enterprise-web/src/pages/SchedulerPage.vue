<template>
  <PageHeader title="定时任务">
    <ConfigActionBar :items="headerActionItems" />
    <PageHeaderPrimaryActions :items="headerPrimaryItems" />
  </PageHeader>

  <MirrorStatusPanel
    :sources="mirrorSources"
    :platform-updated-at="platformUpdatedAt"
    :mirror-updated-at="openClawUpdatedAt"
    :consistency-label="consistencyLabel"
    :consistency-tag-type="consistencyTagType"
    :consistency-note="consistencyNote"
  >
    <div v-if="openClawIssues.length" class="scheduler-mirror-issues">
      <el-alert
        v-for="(issue, index) in openClawIssues"
        :key="`${index}-${issue}`"
        :title="issue"
        type="warning"
        :closable="false"
        show-icon
      />
    </div>
  </MirrorStatusPanel>

  <div v-if="cronRpcUnavailable" class="panel light scheduler-blocker-panel">
    <div class="scheduler-blocker-head">
      <div>
        <div class="card-title">Hermes cron 当前不可写入</div>
        <div class="card-meta">
          平台侧任务仍可保存和运行。本页会优先回退到 Hermes 本地 cron 存储做导入 / 校验，但真正按时执行仍依赖 Gateway cron RPC 恢复。
        </div>
      </div>
      <el-tag type="danger">RPC 未连通</el-tag>
    </div>

    <div class="scheduler-blocker-actions">
      <el-button
        class="channel-outline-button compact"
        :loading="loadingState.diagnostics"
        @click="runCronDiagnostics"
      >
        检测 cron
      </el-button>
      <el-button
        class="channel-outline-button compact"
        :loading="loadingState.restartingGateway"
        @click="restartGatewayForCron"
      >
        重启 Gateway
      </el-button>
      <el-button class="channel-outline-button compact" @click="openRuntimeLogs">
        查看运行日志
      </el-button>
    </div>

    <div class="scheduler-blocker-grid">
      <div class="scheduler-blocker-item">
        <div class="scheduler-blocker-label">当前影响</div>
        <div class="scheduler-blocker-value">镜像任务可先写入本地 cron 存储，但 Hermes 原生调度执行仍处于阻塞状态</div>
      </div>
      <div class="scheduler-blocker-item">
        <div class="scheduler-blocker-label">建议排查</div>
        <div class="scheduler-blocker-value mono">hermes gateway status</div>
        <div class="scheduler-blocker-note mono">hermes cron status --json</div>
      </div>
      <div class="scheduler-blocker-item">
        <div class="scheduler-blocker-label">恢复后动作</div>
        <div class="scheduler-blocker-value">回到本页点"检测 cron"，确认恢复后，已写入本地的镜像任务会重新回到 Hermes 原生执行链路</div>
      </div>
    </div>
      </div>
      <el-tag type="danger">RPC 未连通</el-tag>
    </div>

    <div class="scheduler-blocker-actions">
      <el-button
        class="channel-outline-button compact"
        :loading="loadingState.diagnostics"
        @click="runCronDiagnostics"
      >
        检测 cron
      </el-button>
      <el-button
        class="channel-outline-button compact"
        :loading="loadingState.restartingGateway"
        @click="restartGatewayForCron"
      >
        重启 Gateway
      </el-button>
      <el-button class="channel-outline-button compact" @click="openRuntimeLogs">
        查看运行日志
      </el-button>
    </div>

    <div class="scheduler-blocker-grid">
      <div class="scheduler-blocker-item">
        <div class="scheduler-blocker-label">当前影响</div>
        <div class="scheduler-blocker-value">镜像任务可先写入本地 cron 存储，但 Hermes 原生调度执行仍处于阻塞状态</div>
      </div>
      <div class="scheduler-blocker-item">
        <div class="scheduler-blocker-label">建议排查</div>
        <div class="scheduler-blocker-value mono">hermes gateway status</div>
        <div class="scheduler-blocker-note mono">hermes cron status --json</div>
      </div>
      <div class="scheduler-blocker-item">
        <div class="scheduler-blocker-label">恢复后动作</div>
        <div class="scheduler-blocker-value">回到本页点“检测 cron”，确认恢复后，已写入本地的镜像任务会重新回到 Hermes 原生执行链路</div>
      </div>
    </div>

    <div v-if="diagnostics" class="scheduler-diagnostics-panel">
      <div class="scheduler-diagnostics-head">
        <div class="card-title">最近一次检测</div>
        <div class="card-meta">更新时间：{{ diagnostics.updatedAt }}</div>
      </div>
      <div class="scheduler-diagnostics-summary">
        {{ diagnostics.summary.recommendation }}
      </div>
      <div class="scheduler-diagnostics-grid">
        <div class="scheduler-diagnostics-item">
          <div class="scheduler-blocker-label">Gateway 状态</div>
          <el-tag size="small" :type="diagnostics.gatewayStatus.ok ? 'success' : 'danger'">
            {{ diagnostics.gatewayStatus.ok ? '正常' : '失败' }}
          </el-tag>
          <pre class="scheduler-diagnostics-output">{{ diagnostics.gatewayStatus.output }}</pre>
        </div>
        <div class="scheduler-diagnostics-item">
          <div class="scheduler-blocker-label">Gateway 健康</div>
          <el-tag size="small" :type="diagnostics.gatewayHealth.ok ? 'success' : 'danger'">
            {{ diagnostics.gatewayHealth.ok ? '正常' : '失败' }}
          </el-tag>
          <pre class="scheduler-diagnostics-output">{{ diagnostics.gatewayHealth.output }}</pre>
        </div>
        <div class="scheduler-diagnostics-item">
          <div class="scheduler-blocker-label">cron RPC</div>
          <el-tag size="small" :type="diagnostics.cronStatus.ok ? 'success' : 'danger'">
            {{ diagnostics.cronStatus.ok ? '正常' : '失败' }}
          </el-tag>
          <pre class="scheduler-diagnostics-output">{{ diagnostics.cronStatus.output }}</pre>
        </div>
      </div>
    </div>
  </div>

  <div class="metrics-grid">
    <MetricCard label="任务总数" :value="String(summary.totalJobs)" trend="平台调度配置" tone="blue" />
    <MetricCard label="已启用" :value="String(summary.enabledJobs)" trend="本地轮询执行" tone="green" />
    <MetricCard label="镜像任务" :value="String(summary.mirroredJobs)" trend="心跳 / Agent 消息" tone="orange" />
    <MetricCard
      label="心跳状态"
      :value="`${summary.heartbeatHealthy}/${summary.heartbeatWarning}/${summary.heartbeatOffline}`"
      trend="正常 / 告警 / 离线"
      tone="violet"
    />
    <MetricCard label="最近运行" :value="String(summary.recentRuns)" trend="最近 100 条记录" tone="blue" />
  </div>

  <div class="panel light scheduler-section-panel">
    <div class="row-between scheduler-section-head">
      <div>
        <div class="card-title">任务列表</div>
        <div class="card-meta">平台更新时间：{{ platformUpdatedAt || '未加载' }}</div>
      </div>
      <div class="scheduler-head-tags">
        <el-tag type="info">Hermes 状态：{{ openClawStatusLabel || '未加载' }}</el-tag>
        <el-tag type="success">心跳 / Agent 消息可镜像</el-tag>
        <el-tag type="warning">巡检任务仅保留在平台</el-tag>
      </div>
    </div>

    <div v-if="jobs.length" class="list-stack scheduler-card-list">
      <div v-for="job in jobs" :key="job.id" class="soft-card light scheduler-job-card">
        <div class="scheduler-job-head">
          <div class="scheduler-job-title-wrap">
            <div class="card-title">{{ job.name }}</div>
            <div class="card-meta">
              Agent：{{ job.agentId }} · 动作：{{ actionLabel(job.actionId) }}
            </div>
          </div>
          <div class="scheduler-job-tags">
            <el-tag size="small" :type="job.enabled ? 'success' : 'info'">
              {{ job.enabled ? '启用中' : '已暂停' }}
            </el-tag>
            <el-tag size="small" :type="job.mirrorToOpenClaw ? 'warning' : 'info'">
              {{ job.mirrorToOpenClaw ? '镜像到 Hermes' : '仅平台' }}
            </el-tag>
            <el-tag
              v-if="job.actionId === 'heartbeat'"
              size="small"
              :type="heartbeatTagType(heartbeatByJobId[job.id]?.status)"
            >
              {{ heartbeatLabel(heartbeatByJobId[job.id]?.status) }}
            </el-tag>
          </div>
        </div>

        <div class="scheduler-job-grid">
          <div class="scheduler-info-block">
            <div class="scheduler-info-label">调度</div>
            <div class="scheduler-info-value">{{ scheduleLabel(job) }}</div>
            <div class="scheduler-info-note" v-if="job.scheduleType === 'daily'">
              时区：{{ job.scheduleTimezone || 'Asia/Shanghai' }}
            </div>
            <div class="scheduler-info-note">下次：{{ formatDateTime(job.nextRunAt) }}</div>
            <div class="scheduler-info-note">最近：{{ formatDateTime(job.lastRunAt) }}</div>
          </div>

          <div class="scheduler-info-block">
            <div class="scheduler-info-label">执行状态</div>
            <div class="scheduler-info-value">最近结果：{{ lastStatusLabel(job.lastStatus) }}</div>
            <div class="scheduler-info-note">
              {{
                job.actionId === 'heartbeat'
                  ? heartbeatByJobId[job.id]?.message || '等待首次心跳'
                  : job.actionId === 'agent_prompt'
                    ? truncateText(job.prompt || '请补充任务消息', 88)
                    : '巡检结果会写入平台运行记录'
              }}
            </div>
          </div>

          <div class="scheduler-info-block">
            <div class="scheduler-info-label">镜像关系</div>
            <div class="scheduler-info-value">{{ mirrorStatusLabel(job) }}</div>
            <div class="scheduler-info-note">{{ mirrorStatusNote(job) }}</div>
          </div>
        </div>

        <div v-if="job.prompt" class="scheduler-note-card">
          <div class="scheduler-note-title">任务消息</div>
          <div>{{ job.prompt }}</div>
        </div>

        <div v-if="job.actionId === 'agent_prompt'" class="scheduler-note-card">
          <div class="scheduler-note-title">结果投递</div>
          <div>{{ deliverySummary(job) }}</div>
        </div>

        <div v-if="job.note" class="scheduler-note-card">
          <div class="scheduler-note-title">备注</div>
          <div>{{ job.note }}</div>
        </div>

        <div class="row-wrap scheduler-action-row">
          <el-button text @click="runNow(job)">立即执行</el-button>
          <el-button text @click="toggleJob(job)">{{ job.enabled ? '暂停' : '启用' }}</el-button>
          <el-button text @click="openEditDialog(job)">编辑</el-button>
          <el-button text type="danger" @click="removeJob(job)">删除</el-button>
        </div>
      </div>
    </div>

    <div v-else class="scheduler-empty-state">还没有定时任务，先新建一个心跳、巡检或 Agent 消息任务。</div>
  </div>

  <div class="panel light scheduler-section-panel">
    <div class="row-between scheduler-section-head">
      <div>
        <div class="card-title">最近运行记录</div>
        <div class="card-meta">手工触发与定时触发都会沉淀到平台本地</div>
      </div>
      <el-tag>{{ runs.length }} 条</el-tag>
    </div>

    <div v-if="runs.length" class="list-stack scheduler-card-list">
      <div v-for="run in runs.slice(0, 12)" :key="run.id" class="soft-card light scheduler-run-card">
        <div class="scheduler-run-head">
          <div>
            <div class="status-name">{{ run.jobName }}</div>
            <div class="card-meta">
              Agent：{{ run.agentId }} · {{ actionLabel(run.actionId) }} ·
              {{ run.trigger === 'manual' ? '手工触发' : '定时触发' }}
            </div>
          </div>
          <el-tag size="small" :type="run.status === 'success' ? 'success' : 'danger'">
            {{ run.status === 'success' ? '成功' : '失败' }}
          </el-tag>
        </div>

        <div class="scheduler-run-summary">{{ run.summary || '无摘要' }}</div>
        <div class="scheduler-run-meta">
          <span>开始：{{ formatDateTime(run.startedAt) }}</span>
          <span>结束：{{ formatDateTime(run.endedAt) }}</span>
          <span v-if="run.heartbeatRecorded">已记录心跳</span>
        </div>
      </div>
    </div>

    <div v-else class="scheduler-empty-state">还没有运行记录，保存任务后可以先手工执行一次。</div>
  </div>

  <el-dialog v-model="dialogVisible" :title="dialogTitle" width="760px">
    <el-form label-position="top">
      <div class="scheduler-form-grid">
        <el-form-item label="任务名称">
          <el-input v-model="form.name" placeholder="如：宁波天气日报" />
        </el-form-item>
        <el-form-item label="Agent">
          <el-select v-model="form.agentId" placeholder="选择 Agent">
            <el-option v-for="item in agents" :key="item.id" :label="item.name || item.id" :value="item.id" />
          </el-select>
        </el-form-item>
      </div>

      <div class="scheduler-form-grid">
        <el-form-item label="任务动作">
          <el-select v-model="form.actionId">
            <el-option label="心跳" value="heartbeat" />
            <el-option label="服务巡检" value="runtime_check" />
            <el-option label="记忆巡检" value="memory_check" />
            <el-option label="Agent 消息" value="agent_prompt" />
          </el-select>
        </el-form-item>
        <el-form-item label="调度方式">
          <el-select v-model="form.scheduleType">
            <el-option label="按间隔轮询" value="interval" />
            <el-option label="每天固定时刻" value="daily" />
          </el-select>
        </el-form-item>
      </div>

      <div class="scheduler-form-grid">
        <el-form-item v-if="form.scheduleType === 'interval'" label="执行频率（分钟）">
          <el-input-number v-model="form.intervalMinutes" :min="1" :max="1440" style="width: 100%" />
        </el-form-item>
        <el-form-item v-else label="每天执行时间">
          <el-time-select
            v-model="form.dailyTime"
            start="00:00"
            step="00:30"
            end="23:30"
            placeholder="选择时间"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="时区">
          <el-input v-model="form.scheduleTimezone" placeholder="Asia/Shanghai" />
        </el-form-item>
      </div>

      <div v-if="form.actionId === 'heartbeat'" class="scheduler-form-grid">
        <el-form-item label="心跳宽限（分钟）">
          <el-input-number v-model="form.graceMinutes" :min="1" :max="240" style="width: 100%" />
        </el-form-item>
        <el-form-item label="失败阈值">
          <el-input-number v-model="form.failureThreshold" :min="1" :max="10" style="width: 100%" />
        </el-form-item>
      </div>

      <div v-if="form.actionId === 'heartbeat'" class="scheduler-mode-note">
        收到 `HEARTBEAT_OK` 会记为健康；如果返回其他内容，平台会把这次结果记为告警或失败，并同步展示到 Agent 的心跳详情里。
      </div>

      <div v-if="form.actionId === 'heartbeat' || form.actionId === 'agent_prompt'" class="scheduler-form-grid single">
        <el-form-item :label="form.actionId === 'heartbeat' ? '心跳提示词' : '任务消息'">
          <el-input
            v-model="form.prompt"
            type="textarea"
            :rows="5"
            :placeholder="
              form.actionId === 'heartbeat'
                ? '如：这是一次心跳检查。如果你工作正常，仅回复 HEARTBEAT_OK；如果发现异常，请简要说明问题。'
                : '如：请查询今天宁波天气，输出天气概览、温度范围、降雨概率和出行建议。'
            "
          />
        </el-form-item>
      </div>

      <div v-if="form.actionId === 'agent_prompt'" class="scheduler-form-grid">
        <el-form-item label="结果投递">
          <el-select v-model="form.deliveryMode">
            <el-option label="仅平台执行" value="none" />
            <el-option label="投递到消息渠道" value="announce" />
          </el-select>
        </el-form-item>
        <el-form-item label="投递账号">
          <el-select
            v-model="selectedDeliveryAccountValue"
            :disabled="form.deliveryMode !== 'announce'"
            placeholder="选择消息渠道账号"
          >
            <el-option
              v-for="item in deliveryAccountOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <div class="scheduler-inline-hint">
            当前本机 Hermes cron 版本优先支持飞书投递，其他渠道暂不在这里开放镜像配置。
          </div>
        </el-form-item>
      </div>

      <div
        v-if="form.actionId === 'agent_prompt' && form.deliveryMode === 'announce'"
        class="scheduler-form-grid single"
      >
        <el-form-item label="投递目标">
          <el-select
            v-model="form.deliveryTo"
            :disabled="!form.deliveryChannel || !form.deliveryAccountId"
            :loading="loadingDeliveryTargets"
            filterable
            clearable
            allow-create
            default-first-option
            :reserve-keyword="false"
            :placeholder="deliveryTargetPlaceholder"
            style="width: 100%"
          >
            <el-option
              v-for="item in deliveryTargetOptionList"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
          <div class="scheduler-inline-hint">
            {{ deliveryTargetHint }}
          </div>
          <div v-if="form.deliveryChannel === 'feishu'" class="scheduler-inline-hint">
            飞书推荐填写 `chat:oc_xxx` 或 `user:ou_xxx`。
          </div>
          <div v-else-if="!deliveryChannelSupported" class="scheduler-inline-hint danger">
            当前选择的投递渠道不在本机 Hermes cron 的稳定支持范围内，导入镜像时可能失败。
          </div>
        </el-form-item>
      </div>

      <div v-if="form.actionId === 'agent_prompt'" class="scheduler-mode-note">
        {{
          form.deliveryMode === 'announce'
            ? 'Agent 结果会尝试投递到指定消息渠道账号；这里的目标值会直接写入 Hermes cron 的 delivery.to。'
            : '当前只在平台 / Hermes 内部执行，不会对外投递结果。'
        }}
      </div>

      <div
        v-if="form.actionId === 'runtime_check' || form.actionId === 'memory_check'"
        class="scheduler-mode-note"
      >
        平台扩展任务不会镜像到 Hermes，只在平台侧保留执行记录。
      </div>

      <div class="agent-inline-switch-card">
        <div>
          <div class="status-name">镜像到 Hermes</div>
          <div class="status-detail">
            {{
              isMirrorableAction(form.actionId)
                ? '同步 / 导入时会与 Hermes cron 建立镜像，适合原生定时执行。'
                : '当前动作是平台扩展任务，不能映射为 Hermes 原生 cron。'
            }}
          </div>
        </div>
        <div class="agent-inline-switch-control">
          <el-switch
            v-model="form.mirrorToOpenClaw"
            :disabled="!isMirrorableAction(form.actionId)"
            inline-prompt
            active-text="镜像"
            inactive-text="本地"
          />
        </div>
      </div>

      <el-form-item label="备注">
        <el-input
          v-model="form.note"
          type="textarea"
          :rows="3"
          placeholder="记录任务用途、镜像说明或后续投递目标"
        />
      </el-form-item>

      <div class="agent-inline-switch-card">
        <div>
          <div class="status-name">启用任务</div>
          <div class="status-detail">保存后由本地平台轮询器自动调度</div>
        </div>
        <div class="agent-inline-switch-control">
          <el-switch v-model="form.enabled" inline-prompt active-text="启用" inactive-text="暂停" />
        </div>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="saveJob">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import ConfigActionBar, { type ConfigActionItem } from '../components/ConfigActionBar.vue';
import MetricCard from '../components/MetricCard.vue';
import MirrorStatusPanel from '../components/MirrorStatusPanel.vue';
import PageHeader from '../components/PageHeader.vue';
import PageHeaderPrimaryActions, {
  type PageHeaderPrimaryActionItem
} from '../components/PageHeaderPrimaryActions.vue';
import type { MessageChannel } from '../mock/data';
import {
  deletePlatformSchedulerJob,
  fetchOpenClawCronMirror,
  fetchPlatformAgents,
  fetchPlatformChannelTargets,
  fetchPlatformChannels,
  fetchPlatformSchedulerDiagnostics,
  fetchPlatformScheduler,
  importPlatformSchedulerToOpenClaw,
  restartPlatformSchedulerGateway,
  runPlatformSchedulerJobNow,
  savePlatformSchedulerJob,
  syncPlatformSchedulerFromOpenClaw,
  togglePlatformSchedulerJob,
  validatePlatformSchedulerMirror,
  type OpenClawCronMirrorJob,
  type PlatformChannelTargetOption,
  type PlatformHeartbeatState,
  type PlatformSchedulerActionId,
  type PlatformSchedulerDeliveryMode,
  type PlatformSchedulerDiagnosticsResponse,
  type PlatformSchedulerJob,
  type PlatformSchedulerMutationResponse,
  type PlatformSchedulerResponse,
  type PlatformSchedulerRun,
  type PlatformSchedulerScheduleType
} from '../services/openclawLocalApi';

type AgentOption = {
  id: string;
  name: string;
};

type DeliveryAccountOption = {
  value: string;
  channelType: string;
  accountId: string;
  label: string;
};

type SchedulerFormState = {
  id: string;
  name: string;
  agentId: string;
  actionId: PlatformSchedulerActionId;
  scheduleType: PlatformSchedulerScheduleType;
  dailyTime: string;
  scheduleTimezone: string;
  mirrorToOpenClaw: boolean;
  enabled: boolean;
  intervalMinutes: number;
  graceMinutes: number;
  failureThreshold: number;
  prompt: string;
  deliveryMode: PlatformSchedulerDeliveryMode;
  deliveryChannel: string;
  deliveryAccountId: string;
  deliveryTo: string;
  note: string;
};

const jobs = ref<PlatformSchedulerJob[]>([]);
const runs = ref<PlatformSchedulerRun[]>([]);
const heartbeats = ref<PlatformHeartbeatState[]>([]);
const agents = ref<AgentOption[]>([]);
const channels = ref<MessageChannel[]>([]);
const platformUpdatedAt = ref('');
const openClawUpdatedAt = ref('');
const openClawMirror = ref<OpenClawCronMirrorJob[]>([]);
const openClawStatusLabel = ref('未加载');
const openClawIssues = ref<string[]>([]);
const openClawMirrorAvailable = ref(false);
const diagnostics = ref<PlatformSchedulerDiagnosticsResponse | null>(null);
const summary = ref({
  totalJobs: 0,
  enabledJobs: 0,
  mirroredJobs: 0,
  heartbeatHealthy: 0,
  heartbeatWarning: 0,
  heartbeatOffline: 0,
  recentRuns: 0
});
const dialogVisible = ref(false);
const dialogMode = ref<'create' | 'edit'>('create');
const router = useRouter();
const loadingState = reactive({
  refresh: false,
  sync: false,
  import: false,
  validate: false,
  weatherTemplate: false,
  diagnostics: false,
  restartingGateway: false
});
const autoDiagnosticsRequested = ref(false);
const lastAgentPrompt = ref('');
const defaultHeartbeatPrompt =
  '这是一次心跳检查。如果你工作正常，仅回复 HEARTBEAT_OK；如果发现异常，请用简体中文简要说明问题。';
const schedulerSupportedDeliveryChannels = new Set(['feishu']);
const lastHeartbeatPrompt = ref(defaultHeartbeatPrompt);
const loadingDeliveryTargets = ref(false);
const deliveryTargetLoadError = ref('');
const deliveryTargetOptions = ref<PlatformChannelTargetOption[]>([]);
let deliveryTargetRequestToken = 0;
const lastAgentDelivery = ref<{
  deliveryMode: PlatformSchedulerDeliveryMode;
  deliveryChannel: string;
  deliveryAccountId: string;
  deliveryTo: string;
}>({
  deliveryMode: 'none',
  deliveryChannel: '',
  deliveryAccountId: '',
  deliveryTo: ''
});
const form = reactive<SchedulerFormState>(createEmptyForm());
const mirrorSources = [
  '平台配置：<span class="mono">platform-scheduler-jobs.json</span>',
  'Hermes 镜像：心跳 / Agent 消息可映射为原生 <span class="mono">cron</span>',
  '运行沉淀：运行记录 / 心跳状态保留在平台本地'
];
const headerPrimaryItems = computed<PageHeaderPrimaryActionItem[]>(() => [
  { key: 'create-job', label: '新建任务', icon: Plus, onClick: openCreateDialog },
  {
    key: 'weather-template',
    label: '宁波天气任务',
    onClick: openWeatherTemplateDialog,
    type: 'success',
    loading: loadingState.weatherTemplate
  }
]);
const headerActionItems = computed<ConfigActionItem[]>(() => [
  {
    key: 'sync',
    label: '同步',
    onClick: syncFromOpenClaw,
    loading: loadingState.sync
  },
  {
    key: 'import',
    label: '导入',
    onClick: importToOpenClaw,
    loading: loadingState.import,
    disabled: !jobs.value.some((item) => item.mirrorToOpenClaw && isMirrorableAction(item.actionId))
  },
  {
    key: 'validate',
    label: '校验',
    onClick: validateMirror,
    loading: loadingState.validate
  },
  {
    key: 'refresh',
    label: '刷新',
    onClick: refreshScheduler,
    loading: loadingState.refresh
  }
]);

const dialogTitle = computed(() => (dialogMode.value === 'edit' ? '编辑定时任务' : '新建定时任务'));
const heartbeatByJobId = computed<Record<string, PlatformHeartbeatState>>(() =>
  Object.fromEntries(heartbeats.value.map((item) => [item.sourceJobId, item]))
);
const deliveryAccountOptions = computed<DeliveryAccountOption[]>(() => {
  const supportedOptions = channels.value
    .filter((item) => schedulerSupportedDeliveryChannels.has(item.typeKey || item.type))
    .map((item) => {
      const channelType = item.typeKey || item.type;
      const accountId = item.accountKey || item.botId || item.id;
      return {
        value: `${channelType}::${accountId}`,
        channelType,
        accountId,
        label: `${item.type} / ${item.name}`
      };
    });
  const currentValue =
    form.deliveryChannel && form.deliveryAccountId
      ? `${form.deliveryChannel}::${form.deliveryAccountId}`
      : '';
  if (
    currentValue &&
    !supportedOptions.some((item) => item.value === currentValue) &&
    form.deliveryChannel
  ) {
    supportedOptions.unshift({
      value: currentValue,
      channelType: form.deliveryChannel,
      accountId: form.deliveryAccountId,
      label: `${form.deliveryChannel} / ${form.deliveryAccountId || '未指定账号'}（当前版本不建议继续使用）`
    });
  }
  return supportedOptions;
});
const deliveryChannelSupported = computed(
  () => !form.deliveryChannel || schedulerSupportedDeliveryChannels.has(form.deliveryChannel)
);
const deliveryTargetPlaceholder = computed(() =>
  form.deliveryChannel === 'feishu'
    ? '优先选择已有飞书目标，也可直接输入 chat:oc_xxx / user:ou_xxx'
    : '优先选择已有目标，也可直接输入 Hermes delivery.to'
);
const deliveryTargetOptionList = computed<PlatformChannelTargetOption[]>(() => {
  const currentValue = form.deliveryTo.trim();
  if (!currentValue || deliveryTargetOptions.value.some((item) => item.value === currentValue)) {
    return deliveryTargetOptions.value;
  }
  return [
    {
      value: currentValue,
      label: `当前填写 (${currentValue})`,
      kind: 'user',
      source: 'platform'
    },
    ...deliveryTargetOptions.value
  ];
});
const deliveryTargetHint = computed(() => {
  if (form.deliveryMode !== 'announce') {
    return '';
  }
  if (!form.deliveryChannel || !form.deliveryAccountId) {
    return '先选择消息渠道账号，再加载候选目标。';
  }
  if (loadingDeliveryTargets.value) {
    return '正在从平台任务、Hermes cron 和会话历史整理候选目标...';
  }
  if (deliveryTargetLoadError.value) {
    return deliveryTargetLoadError.value;
  }
  if (!deliveryTargetOptionList.value.length) {
    return '暂未发现可复用目标，可以先手工填写，后续会自动沉淀到候选列表。';
  }
  return `已发现 ${deliveryTargetOptionList.value.length} 个候选目标，可直接选择，也可继续手填。`;
});
const selectedDeliveryAccountValue = computed({
  get: () =>
    form.deliveryChannel && form.deliveryAccountId
      ? `${form.deliveryChannel}::${form.deliveryAccountId}`
      : '',
  set: (value: string) => {
    const [channelType = '', accountId = ''] = value.split('::');
    form.deliveryChannel = channelType;
    form.deliveryAccountId = accountId;
  }
});
const openClawMirrorByPlatformJobId = computed<Record<string, OpenClawCronMirrorJob>>(() =>
  Object.fromEntries(
    openClawMirror.value
      .filter((item) => item.platformManaged && item.platformJobId)
      .map((item) => [item.platformJobId, item])
  )
);
const openClawMirrorReadable = computed(
  () => openClawMirrorAvailable.value || openClawStatusLabel.value.includes('文件兜底')
);
const consistencyMatched = computed(() => {
  if (!openClawMirrorReadable.value) {
    return false;
  }
  return buildPlatformMirrorSignature(jobs.value) === buildOpenClawMirrorSignature(openClawMirror.value);
});
const consistencyLabel = computed(() => {
  if (!openClawMirrorAvailable.value && openClawMirrorReadable.value) {
    return '文件兜底';
  }
  if (!openClawMirrorAvailable.value) {
    return '未连接';
  }
  return consistencyMatched.value ? '一致' : '待同步';
});
const consistencyTagType = computed(() => {
  if (!openClawMirrorAvailable.value && openClawMirrorReadable.value) {
    return 'warning';
  }
  if (!openClawMirrorAvailable.value) {
    return 'danger';
  }
  return consistencyMatched.value ? 'success' : 'warning';
});
const consistencyNote = computed(() => {
  if (!openClawMirrorAvailable.value && openClawMirrorReadable.value) {
    return '当前基于 Hermes 本地 cron 存储做镜像比对；等待 Gateway cron RPC 恢复后再切回原生实时校验。';
  }
  if (!openClawMirrorAvailable.value) {
    return openClawIssues.value[0] || '当前无法读取 Hermes cron 状态，请先确认 Gateway / cron RPC 可用。';
  }
  return consistencyMatched.value
    ? '平台可镜像任务与 Hermes cron 一致'
    : '平台可镜像任务与 Hermes cron 存在差异，可用“同步 / 导入 / 校验”处理';
});
const cronRpcUnavailable = computed(() => !openClawMirrorAvailable.value);

function createEmptyForm(): SchedulerFormState {
  return {
    id: '',
    name: '',
    agentId: 'main',
    actionId: 'heartbeat',
    scheduleType: 'interval',
    dailyTime: '09:00',
    scheduleTimezone: 'Asia/Shanghai',
    mirrorToOpenClaw: true,
    enabled: true,
    intervalMinutes: 15,
    graceMinutes: 3,
    failureThreshold: 2,
    prompt: defaultHeartbeatPrompt,
    deliveryMode: 'none',
    deliveryChannel: '',
    deliveryAccountId: '',
    deliveryTo: '',
    note: ''
  };
}

function createNingboWeatherTemplate(): SchedulerFormState {
  return {
    id: '',
    name: '宁波天气日报',
    agentId: agents.value[0]?.id || 'main',
    actionId: 'agent_prompt',
    scheduleType: 'daily',
    dailyTime: '09:00',
    scheduleTimezone: 'Asia/Shanghai',
    mirrorToOpenClaw: true,
    enabled: true,
    intervalMinutes: 1440,
    graceMinutes: 3,
    failureThreshold: 2,
    prompt:
      '请查询今天宁波天气，输出天气概览、最高/最低温、降雨概率、空气情况，以及通勤和出行建议。结果用简体中文，控制在 6 条以内。',
    deliveryMode: 'none',
    deliveryChannel: '',
    deliveryAccountId: '',
    deliveryTo: '',
    note: 'Hermes 每天上午 9 点触发的天气日报样例任务'
  };
}

function applyForm(job?: PlatformSchedulerJob) {
  Object.assign(
    form,
    job
      ? {
          id: job.id,
          name: job.name,
          agentId: job.agentId,
          actionId: job.actionId,
          scheduleType: job.scheduleType,
          dailyTime: job.dailyTime,
          scheduleTimezone: job.scheduleTimezone,
          mirrorToOpenClaw: job.mirrorToOpenClaw,
          enabled: job.enabled,
          intervalMinutes: job.intervalMinutes,
          graceMinutes: job.graceMinutes,
          failureThreshold: job.failureThreshold,
          prompt: job.prompt || (job.actionId === 'heartbeat' ? defaultHeartbeatPrompt : ''),
          deliveryMode: job.deliveryMode,
          deliveryChannel: job.deliveryChannel,
          deliveryAccountId: job.deliveryAccountId,
          deliveryTo: job.deliveryTo,
          note: job.note
        }
      : createEmptyForm()
  );
}

function isMirrorableAction(actionId: PlatformSchedulerActionId) {
  return actionId === 'heartbeat' || actionId === 'agent_prompt';
}

function normalizeCronDailyTime(scheduleLabel: string) {
  const cronMatch = scheduleLabel.match(/^\s*(\d+)\s+(\d+)\s+\*\s+\*\s+\*/);
  if (!cronMatch) {
    return '';
  }
  const minutes = Number(cronMatch[1]);
  const hours = Number(cronMatch[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return '';
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function buildPlatformMirrorSignature(items: PlatformSchedulerJob[]) {
  return JSON.stringify(
    items
      .filter((item) => item.mirrorToOpenClaw && isMirrorableAction(item.actionId))
      .map((item) => ({
        platformJobId: item.id,
        name: item.name,
        agentId: item.agentId,
        actionId: item.actionId,
        enabled: item.enabled,
        scheduleType: item.scheduleType,
        dailyTime: item.dailyTime,
        intervalMinutes: item.intervalMinutes,
        prompt: item.prompt.trim(),
        deliveryMode: item.deliveryMode,
        deliveryChannel: item.deliveryChannel,
        deliveryAccountId: item.deliveryAccountId,
        deliveryTo: item.deliveryTo,
        note: item.note.trim()
      }))
      .sort((left, right) => left.platformJobId.localeCompare(right.platformJobId))
  );
}

function buildOpenClawMirrorSignature(items: OpenClawCronMirrorJob[]) {
  return JSON.stringify(
    items
      .filter((item) => item.platformManaged && item.platformJobId)
      .map((item) => ({
        platformJobId: item.platformJobId,
        name: item.name,
        agentId: item.agentId,
        actionId: parseMirrorActionId(item.description),
        enabled: item.enabled,
        scheduleType: item.scheduleLabel.includes('每 ') ? 'interval' : 'daily',
        dailyTime: normalizeCronDailyTime(item.scheduleLabel),
        intervalMinutes: parseOpenClawScheduleMinutes(item.scheduleLabel),
        prompt: item.message.trim(),
        deliveryMode: item.deliveryMode,
        deliveryChannel: item.deliveryChannel,
        deliveryAccountId: item.deliveryAccountId,
        deliveryTo: item.deliveryTo,
        note: extractMirrorNote(item.description)
      }))
      .sort((left, right) => left.platformJobId.localeCompare(right.platformJobId))
  );
}

function parseMirrorActionId(description: string): PlatformSchedulerActionId {
  const lines = description.split('\n').map((item) => item.trim()).filter(Boolean);
  if (!lines[1]) {
    return 'heartbeat';
  }
  try {
    const parsed = JSON.parse(lines[1]) as { actionId?: PlatformSchedulerActionId };
    return parsed.actionId || 'heartbeat';
  } catch {
    return 'heartbeat';
  }
}

function parseOpenClawScheduleMinutes(scheduleLabel: string) {
  const matched = scheduleLabel.match(/每\s*(\d+)\s*分钟/);
  return matched ? Number(matched[1]) : 0;
}

function extractMirrorNote(description: string) {
  return description
    .split('\n')
    .slice(2)
    .join('\n')
    .trim();
}

function truncateText(value: string, max = 80) {
  return value.length > max ? `${value.slice(0, max)}...` : value;
}

function formatDateTime(value: string) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('zh-CN', { hour12: false });
}

function actionLabel(actionId: PlatformSchedulerActionId) {
  if (actionId === 'runtime_check') return '服务巡检';
  if (actionId === 'memory_check') return '记忆巡检';
  if (actionId === 'agent_prompt') return 'Agent 消息';
  return '心跳';
}

function resolveDeliveryAccountName(channelType: string, accountId: string) {
  const matched = channels.value.find((item) => {
    const itemChannelType = item.typeKey || item.type;
    const itemAccountId = item.accountKey || item.botId || item.id;
    return itemChannelType === channelType && itemAccountId === accountId;
  });
  return matched ? `${matched.type} / ${matched.name}` : accountId;
}

function scheduleLabel(job: PlatformSchedulerJob) {
  return job.scheduleType === 'daily' ? `每天 ${job.dailyTime}` : `每 ${job.intervalMinutes} 分钟`;
}

function deliverySummary(
  job: Pick<
    PlatformSchedulerJob,
    'actionId' | 'deliveryMode' | 'deliveryChannel' | 'deliveryAccountId' | 'deliveryTo'
  >
) {
  if (job.actionId !== 'agent_prompt') {
    return '仅平台内部执行';
  }
  if (job.deliveryMode !== 'announce') {
    return '不对外投递，仅保留平台 / Hermes 执行结果';
  }
  const parts = [
    job.deliveryChannel || '未指定渠道',
    job.deliveryAccountId
      ? resolveDeliveryAccountName(job.deliveryChannel, job.deliveryAccountId)
      : '未指定账号',
    job.deliveryTo || '未填写目标'
  ].filter(Boolean);
  return `投递到 ${parts.join(' / ')}`;
}

function heartbeatLabel(status?: PlatformHeartbeatState['status']) {
  if (status === 'healthy') return '正常';
  if (status === 'warning') return '告警';
  if (status === 'offline') return '离线';
  if (status === 'paused') return '已暂停';
  return '未建立';
}

function heartbeatTagType(status?: PlatformHeartbeatState['status']) {
  if (status === 'healthy') return 'success';
  if (status === 'warning') return 'warning';
  if (status === 'offline') return 'danger';
  return 'info';
}

function lastStatusLabel(status: PlatformSchedulerJob['lastStatus']) {
  if (status === 'success') return '成功';
  if (status === 'failed') return '失败';
  if (status === 'running') return '执行中';
  return '未执行';
}

function mirrorStatusLabel(job: PlatformSchedulerJob) {
  if (!isMirrorableAction(job.actionId)) {
    return '平台扩展任务';
  }
  if (!job.mirrorToOpenClaw) {
    return '仅平台保存';
  }
  const mirrored = openClawMirrorByPlatformJobId.value[job.id];
  if (mirrored?.id) {
    return `已托管 ${mirrored.id}`;
  }
  if (job.openClawCronId) {
    return `待校准 ${job.openClawCronId}`;
  }
  return '待导入';
}

function mirrorStatusNote(job: PlatformSchedulerJob) {
  if (!isMirrorableAction(job.actionId)) {
    return 'Hermes 原生 cron 无法表达平台巡检扩展任务。';
  }
  if (!job.mirrorToOpenClaw) {
    return '该任务只在平台侧执行，不会参与 Hermes cron 同步。';
  }
  const mirrored = openClawMirrorByPlatformJobId.value[job.id];
  if (mirrored) {
    const deliveryText =
      job.actionId === 'agent_prompt' ? `；${deliverySummary(job)}` : '';
    return `Hermes 计划：${mirrored.scheduleLabel || '已建立镜像关系'}${deliveryText}`;
  }
  return '还未在 Hermes 建立对应 cron，可使用“导入”推送过去。';
}

function applySchedulerPayload(
  payload: Pick<
    PlatformSchedulerResponse | PlatformSchedulerMutationResponse,
    'jobs' | 'runs' | 'heartbeats' | 'summary' | 'updatedAt' | 'openClawMirror' | 'openClawStatusLabel'
  >
) {
  jobs.value = payload.jobs;
  runs.value = payload.runs;
  heartbeats.value = payload.heartbeats;
  summary.value = payload.summary;
  platformUpdatedAt.value = payload.updatedAt;
  openClawMirror.value = payload.openClawMirror;
  openClawStatusLabel.value = payload.openClawStatusLabel || '未加载';
}

async function loadAgents() {
  const payload = await fetchPlatformAgents();
  agents.value = payload.items.map((item) => ({
    id: item.id,
    name: item.name || item.id
  }));
  if (!agents.value.some((item) => item.id === form.agentId) && agents.value[0]) {
    form.agentId = agents.value[0].id;
  }
}

async function loadChannels() {
  const payload = await fetchPlatformChannels();
  channels.value = payload.items;
}

async function refreshOpenClawMirrorMeta() {
  try {
    const payload = await fetchOpenClawCronMirror();
    openClawMirror.value = payload.items;
    openClawUpdatedAt.value = payload.updatedAt;
    openClawStatusLabel.value = payload.statusLabel || '已连接';
    openClawIssues.value = payload.issues;
    openClawMirrorAvailable.value = true;
    autoDiagnosticsRequested.value = false;
  } catch (error) {
    openClawUpdatedAt.value = '';
    openClawIssues.value = [error instanceof Error ? error.message : 'Hermes cron 读取失败'];
    openClawStatusLabel.value = '未连接';
    openClawMirrorAvailable.value = false;
  }
}

async function refreshDeliveryTargetOptions() {
  const requestToken = ++deliveryTargetRequestToken;
  if (
    form.actionId !== 'agent_prompt' ||
    form.deliveryMode !== 'announce' ||
    !form.deliveryChannel ||
    !form.deliveryAccountId ||
    !deliveryChannelSupported.value
  ) {
    deliveryTargetOptions.value = [];
    deliveryTargetLoadError.value = '';
    loadingDeliveryTargets.value = false;
    return;
  }

  loadingDeliveryTargets.value = true;
  deliveryTargetLoadError.value = '';
  try {
    const payload = await fetchPlatformChannelTargets({
      channelType: form.deliveryChannel,
      accountId: form.deliveryAccountId
    });
    if (requestToken !== deliveryTargetRequestToken) {
      return;
    }
    deliveryTargetOptions.value = payload.items;
  } catch (error) {
    if (requestToken !== deliveryTargetRequestToken) {
      return;
    }
    deliveryTargetOptions.value = [];
    deliveryTargetLoadError.value =
      error instanceof Error ? error.message : '投递目标候选加载失败，请先手工填写。';
  } finally {
    if (requestToken === deliveryTargetRequestToken) {
      loadingDeliveryTargets.value = false;
    }
  }
}

async function refreshScheduler() {
  loadingState.refresh = true;
  try {
    const payload = await fetchPlatformScheduler();
    applySchedulerPayload(payload);
    await refreshOpenClawMirrorMeta();
    await maybeAutoRunDiagnostics();
  } finally {
    loadingState.refresh = false;
  }
}

function openCreateDialog() {
  dialogMode.value = 'create';
  applyForm();
  if (agents.value[0]) {
    form.agentId = agents.value[0].id;
  }
  dialogVisible.value = true;
}

function openWeatherTemplateDialog() {
  dialogMode.value = 'create';
  Object.assign(form, createNingboWeatherTemplate());
  dialogVisible.value = true;
}

function openEditDialog(job: PlatformSchedulerJob) {
  dialogMode.value = 'edit';
  applyForm(job);
  dialogVisible.value = true;
}

async function saveJob() {
  try {
    if (!form.name.trim()) {
      ElMessage.warning('请填写任务名称');
      return;
    }
    if (!form.agentId.trim()) {
      ElMessage.warning('请选择 Agent');
      return;
    }
    if (form.actionId === 'agent_prompt' && !form.prompt.trim()) {
      ElMessage.warning('请填写任务消息');
      return;
    }
    if (form.actionId === 'agent_prompt' && form.deliveryMode === 'announce') {
      if (!form.deliveryChannel || !form.deliveryAccountId) {
        ElMessage.warning('请选择投递账号');
        return;
      }
      if (!deliveryChannelSupported.value) {
        ElMessage.warning('当前投递渠道暂不在本机 Hermes cron 的稳定支持范围内');
        return;
      }
      if (!form.deliveryTo.trim()) {
        ElMessage.warning('请填写投递目标');
        return;
      }
    }

    const result = await savePlatformSchedulerJob({
      job: {
        id: form.id || undefined,
        name: form.name.trim(),
        agentId: form.agentId,
        actionId: form.actionId,
        scheduleType: form.scheduleType,
        dailyTime: form.dailyTime,
        scheduleTimezone: form.scheduleTimezone.trim() || 'Asia/Shanghai',
        mirrorToOpenClaw: isMirrorableAction(form.actionId) ? form.mirrorToOpenClaw : false,
        enabled: form.enabled,
        intervalMinutes: form.intervalMinutes,
        graceMinutes: form.graceMinutes,
        failureThreshold: form.failureThreshold,
        prompt: form.prompt.trim(),
        deliveryMode: form.actionId === 'agent_prompt' ? form.deliveryMode : 'none',
        deliveryChannel: form.actionId === 'agent_prompt' ? form.deliveryChannel : '',
        deliveryAccountId: form.actionId === 'agent_prompt' ? form.deliveryAccountId : '',
        deliveryTo: form.actionId === 'agent_prompt' ? form.deliveryTo.trim() : '',
        note: form.note.trim()
      }
    });
    applySchedulerPayload(result);
    dialogVisible.value = false;
    await refreshOpenClawMirrorMeta();
    await maybeAutoRunDiagnostics();
    ElMessage.success(result.message);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存任务失败');
  }
}

async function toggleJob(job: PlatformSchedulerJob) {
  try {
    const result = await togglePlatformSchedulerJob({ id: job.id });
    applySchedulerPayload(result);
    await refreshOpenClawMirrorMeta();
    await maybeAutoRunDiagnostics();
    ElMessage.success(result.message);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '更新任务状态失败');
  }
}

async function runNow(job: PlatformSchedulerJob) {
  try {
    const result = await runPlatformSchedulerJobNow({ id: job.id });
    applySchedulerPayload(result);
    await refreshOpenClawMirrorMeta();
    await maybeAutoRunDiagnostics();
    ElMessage.success(result.message);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '执行任务失败');
  }
}

async function removeJob(job: PlatformSchedulerJob) {
  try {
    await ElMessageBox.confirm('删除后会保留运行记录，但停止该任务调度。是否继续？', `删除 ${job.name}`, {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    });
    const result = await deletePlatformSchedulerJob({ id: job.id });
    applySchedulerPayload(result);
    await refreshOpenClawMirrorMeta();
    await maybeAutoRunDiagnostics();
    ElMessage.success(result.message);
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      ElMessage.error(error instanceof Error ? error.message : '删除任务失败');
    }
  }
}

async function runHeaderAction(
  key: keyof typeof loadingState,
  action: () => Promise<PlatformSchedulerMutationResponse>,
  mode: 'success' | 'validate'
) {
  loadingState[key] = true;
  try {
    const result = await action();
    applySchedulerPayload(result);
    await refreshOpenClawMirrorMeta();
    await maybeAutoRunDiagnostics();
    if (mode === 'validate' && result.validation && !result.validation.valid) {
      ElMessage.warning(result.message);
      return;
    }
    ElMessage.success(result.message);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '操作失败');
  } finally {
    loadingState[key] = false;
  }
}

async function syncFromOpenClaw() {
  await runHeaderAction('sync', syncPlatformSchedulerFromOpenClaw, 'success');
}

async function importToOpenClaw() {
  await runHeaderAction('import', importPlatformSchedulerToOpenClaw, 'success');
}

async function validateMirror() {
  await runHeaderAction('validate', validatePlatformSchedulerMirror, 'validate');
}

async function runCronDiagnostics(options?: { silent?: boolean }) {
  loadingState.diagnostics = true;
  try {
    diagnostics.value = await fetchPlatformSchedulerDiagnostics();
    if (diagnostics.value.summary.cronReachable) {
      if (!options?.silent) {
        ElMessage.success('cron RPC 检测通过');
      }
      await refreshOpenClawMirrorMeta();
      return;
    }
    if (!options?.silent) {
      ElMessage.warning('cron RPC 仍未连通，请根据检测结果继续排查');
    }
  } catch (error) {
    if (!options?.silent) {
      ElMessage.error(error instanceof Error ? error.message : 'cron 检测失败');
    }
  } finally {
    loadingState.diagnostics = false;
  }
}

async function restartGatewayForCron() {
  loadingState.restartingGateway = true;
  try {
    diagnostics.value = await restartPlatformSchedulerGateway();
    await refreshOpenClawMirrorMeta();
    if (diagnostics.value.summary.cronReachable) {
      ElMessage.success('Gateway 重启完成，cron RPC 已恢复');
      return;
    }
    ElMessage.warning('Gateway 已重启，但 cron RPC 仍未恢复');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : 'Gateway 重启失败');
  } finally {
    loadingState.restartingGateway = false;
  }
}

async function maybeAutoRunDiagnostics() {
  if (!cronRpcUnavailable.value || loadingState.diagnostics || autoDiagnosticsRequested.value) {
    return;
  }
  autoDiagnosticsRequested.value = true;
  await runCronDiagnostics({ silent: true });
}

function openRuntimeLogs() {
  router.push('/console/logs');
}

watch(
  () => form.actionId,
  (value, previousValue) => {
    if (previousValue === 'agent_prompt' && form.prompt.trim()) {
      lastAgentPrompt.value = form.prompt.trim();
      lastAgentDelivery.value = {
        deliveryMode: form.deliveryMode,
        deliveryChannel: form.deliveryChannel,
        deliveryAccountId: form.deliveryAccountId,
        deliveryTo: form.deliveryTo
      };
    }
    if (previousValue === 'heartbeat' && form.prompt.trim()) {
      lastHeartbeatPrompt.value = form.prompt.trim();
    }
    if (!isMirrorableAction(value)) {
      form.mirrorToOpenClaw = false;
    } else if (!form.id) {
      form.mirrorToOpenClaw = true;
    }
    if (value === 'agent_prompt') {
      form.prompt = lastAgentPrompt.value || '';
      form.deliveryMode = lastAgentDelivery.value.deliveryMode;
      form.deliveryChannel = lastAgentDelivery.value.deliveryChannel;
      form.deliveryAccountId = lastAgentDelivery.value.deliveryAccountId;
      form.deliveryTo = lastAgentDelivery.value.deliveryTo;
      return;
    }
    if (value === 'heartbeat') {
      form.prompt = lastHeartbeatPrompt.value || defaultHeartbeatPrompt;
      return;
    }
    form.prompt = '';
  }
);

watch(
  () => form.deliveryMode,
  (value) => {
    if (form.actionId !== 'agent_prompt') {
      return;
    }
    if (value !== 'announce') {
      form.deliveryChannel = '';
      form.deliveryAccountId = '';
      form.deliveryTo = '';
      return;
    }
    if ((!form.deliveryChannel || !form.deliveryAccountId) && deliveryAccountOptions.value[0]) {
      const [channelType = '', accountId = ''] = deliveryAccountOptions.value[0].value.split('::');
      form.deliveryChannel = channelType;
      form.deliveryAccountId = accountId;
    }
  }
);

watch(
  () => [form.actionId, form.deliveryMode, form.deliveryChannel, form.deliveryAccountId],
  () => {
    void refreshDeliveryTargetOptions();
  },
  { immediate: true }
);

watch(
  () => form.prompt,
  (value) => {
    if (form.actionId === 'agent_prompt' && value.trim()) {
      lastAgentPrompt.value = value.trim();
    }
    if (form.actionId === 'heartbeat' && value.trim()) {
      lastHeartbeatPrompt.value = value.trim();
    }
  }
);

watch(
  () => form.scheduleType,
  (value) => {
    if (value === 'daily') {
      form.intervalMinutes = 1440;
      if (!form.dailyTime) {
        form.dailyTime = '09:00';
      }
    }
  }
);

onMounted(() => {
  Promise.allSettled([loadAgents(), loadChannels(), refreshScheduler()]).then((results) => {
    if (results[0].status === 'rejected') {
      ElMessage.warning('读取 Agent 列表失败，定时任务页无法展示完整 Agent 清单');
    }
    if (results[1].status === 'rejected') {
      ElMessage.warning('读取消息渠道账号失败，当前无法配置定时任务投递目标');
    }
    if (results[2].status === 'rejected') {
      ElMessage.warning('读取定时任务状态失败，请稍后重试');
    }
  });
});
</script>

<style scoped>
.scheduler-mirror-issues {
  display: grid;
  gap: 8px;
  margin-top: 12px;
}

.scheduler-blocker-panel {
  margin-top: 16px;
}

.scheduler-blocker-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.scheduler-blocker-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.scheduler-blocker-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.scheduler-blocker-item {
  padding: 14px;
  border-radius: 16px;
  background: rgba(248, 113, 113, 0.08);
}

.scheduler-blocker-label {
  color: var(--muted);
  font-size: 12px;
}

.scheduler-blocker-value {
  margin-top: 6px;
  color: var(--title);
  font-weight: 600;
  line-height: 1.6;
  word-break: break-word;
}

.scheduler-blocker-note {
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
  word-break: break-word;
}

.scheduler-diagnostics-panel {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(31, 41, 55, 0.08);
}

.scheduler-diagnostics-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.scheduler-diagnostics-summary {
  margin-top: 8px;
  color: var(--title);
  font-weight: 500;
  line-height: 1.6;
}

.scheduler-diagnostics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.scheduler-diagnostics-item {
  min-width: 0;
  padding: 14px;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.04);
}

.scheduler-diagnostics-output {
  margin-top: 10px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.92);
  color: #e5eefb;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.scheduler-section-panel {
  overflow: hidden;
}

.scheduler-section-head {
  gap: 12px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.scheduler-head-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.scheduler-card-list {
  margin-top: 16px;
}

.scheduler-job-card,
.scheduler-run-card {
  padding: 18px;
}

.scheduler-job-head,
.scheduler-run-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.scheduler-job-title-wrap {
  min-width: 0;
}

.scheduler-job-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.scheduler-job-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.scheduler-info-block {
  min-width: 0;
  padding: 14px;
  border: 1px solid rgba(31, 41, 55, 0.08);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.7);
}

.scheduler-info-label {
  color: var(--muted);
  font-size: 12px;
}

.scheduler-info-value {
  margin-top: 6px;
  color: var(--title);
  font-weight: 600;
  word-break: break-word;
}

.scheduler-info-note {
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
  word-break: break-word;
}

.scheduler-note-card {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.04);
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
}

.scheduler-note-title {
  margin-bottom: 4px;
  color: var(--title);
  font-weight: 600;
}

.scheduler-action-row {
  margin-top: 12px;
}

.scheduler-run-summary {
  margin-top: 12px;
  color: var(--title);
  font-weight: 500;
  line-height: 1.6;
  word-break: break-word;
}

.scheduler-run-meta {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 10px;
  color: var(--muted);
  font-size: 12px;
}

.scheduler-empty-state {
  margin-top: 16px;
  padding: 24px;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.04);
  color: var(--muted);
  text-align: center;
}

.scheduler-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.scheduler-form-grid.single {
  grid-template-columns: minmax(0, 1fr);
}

.scheduler-mode-note {
  margin-bottom: 16px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(245, 158, 11, 0.12);
  color: #92400e;
  font-size: 13px;
  line-height: 1.6;
}

.scheduler-inline-hint {
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.scheduler-inline-hint.danger {
  color: #b42318;
}

.row-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

@media (max-width: 960px) {
  .scheduler-blocker-grid,
  .scheduler-diagnostics-grid,
  .scheduler-job-grid,
  .scheduler-form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
