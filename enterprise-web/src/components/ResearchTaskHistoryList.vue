<template>
  <section class="research-task-history">
    <div class="research-task-history-head">
      <div>
        <div class="research-task-history-eyebrow">{{ sectionEyebrow }}</div>
        <h2>{{ sectionTitle }}</h2>
      </div>
    </div>

    <div v-if="loading && !items.length" class="research-task-history-empty">
      正在加载历史任务…
    </div>

    <div v-else-if="items.length" class="research-task-history-list">
      <article
        v-for="item in items"
        :key="item.taskId"
        class="research-task-history-item"
        :class="{ active: item.taskId === activeId }"
      >
        <button type="button" class="research-task-history-main" @click="emit('open', item)">
          <div class="research-task-history-top">
            <strong>{{ item.title }}</strong>
            <div class="research-task-history-top-meta">
              <span
                v-if="item.status"
                class="research-task-history-status"
                :class="`is-${statusTone(item.status)}`"
              >
                {{ statusLabel(item.status) }}
              </span>
              <span v-if="displayTime(item)" class="research-task-history-time">
                {{ displayTime(item) }}
              </span>
            </div>
          </div>

          <div v-if="item.subtitle" class="research-task-history-sub">
            {{ item.subtitle }}
          </div>

          <div v-if="item.detailLines?.length" class="research-task-history-details">
            <p
              v-for="line in item.detailLines"
              :key="`${item.taskId}-${line}`"
              class="research-task-history-detail-line"
            >
              {{ line }}
            </p>
          </div>

          <div v-if="item.meta" class="research-task-history-meta">
            {{ item.meta }}
          </div>
        </button>

        <button
          type="button"
          class="research-task-history-delete"
          :disabled="item.deleteDisabled"
          @click.stop="emit('delete-task', item)"
        >
          <el-icon><Delete /></el-icon>
        </button>
      </article>
    </div>

    <div v-else class="research-task-history-empty">
      {{ emptyText }}
    </div>
  </section>
</template>

<script setup lang="ts">
import { toRefs } from 'vue';
import { Delete } from '@element-plus/icons-vue';

export interface ResearchTaskHistoryListItem {
  taskId: string;
  title: string;
  subtitle?: string;
  detailLines?: string[];
  status?: string;
  generatedAt?: string;
  updatedAt?: string;
  meta?: string;
  deleteDisabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    items: ResearchTaskHistoryListItem[];
    activeId?: string;
    loading?: boolean;
    emptyText?: string;
    sectionEyebrow?: string;
    sectionTitle?: string;
  }>(),
  {
    activeId: '',
    loading: false,
    emptyText: '暂无历史任务。',
    sectionEyebrow: '历史分析',
    sectionTitle: '任务清单'
  }
);
const { items, activeId, loading, emptyText, sectionEyebrow, sectionTitle } = toRefs(props);

const emit = defineEmits<{
  open: [item: ResearchTaskHistoryListItem];
  'delete-task': [item: ResearchTaskHistoryListItem];
}>();

function statusTone(status?: string) {
  if (status === 'queued') return 'queued';
  if (status === 'running') return 'running';
  if (status === 'completed') return 'completed';
  if (status === 'failed') return 'failed';
  return 'default';
}

function statusLabel(status?: string) {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '分析中';
  if (status === 'completed') return '已完成';
  if (status === 'failed') return '失败';
  return '处理中';
}

function displayTime(item: ResearchTaskHistoryListItem) {
  return item.updatedAt || item.generatedAt || '';
}
</script>

<style scoped>
.research-task-history {
  display: grid;
  gap: 14px;
  container-type: inline-size;
}

.research-task-history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.research-task-history-eyebrow {
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #7b8ba1;
}

.research-task-history-head h2 {
  margin: 4px 0 0;
  font-size: 22px;
  line-height: 1.2;
  color: #17324d;
}

.research-task-history-list {
  display: grid;
  gap: 12px;
}

.research-task-history-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 40px;
  gap: 10px;
  align-items: start;
  padding: 12px;
  border-radius: 20px;
  border: 1px solid rgba(142, 160, 186, 0.24);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(244, 248, 252, 0.94)),
    rgba(255, 255, 255, 0.92);
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.06);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.research-task-history-item:hover {
  transform: translateY(-1px);
  border-color: rgba(55, 104, 204, 0.28);
  box-shadow: 0 18px 32px rgba(37, 99, 235, 0.1);
}

.research-task-history-item.active {
  border-color: rgba(37, 99, 235, 0.42);
  box-shadow:
    0 20px 34px rgba(37, 99, 235, 0.14),
    inset 0 0 0 1px rgba(96, 165, 250, 0.28);
}

.research-task-history-main {
  border: none;
  background: transparent;
  padding: 0;
  text-align: left;
  display: grid;
  gap: 8px;
  min-width: 0;
  width: 100%;
  cursor: pointer;
}

.research-task-history-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.research-task-history-top strong {
  display: block;
  flex: 1 1 auto;
  min-width: 0;
  font-size: 15px;
  line-height: 1.5;
  color: #17324d;
  word-break: break-word;
}

.research-task-history-top-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
  max-width: 100%;
}

.research-task-history-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  border: 1px solid transparent;
}

.research-task-history-status.is-queued {
  color: #7c2d12;
  background: rgba(255, 237, 213, 0.92);
  border-color: rgba(251, 146, 60, 0.28);
}

.research-task-history-status.is-running {
  color: #1d4ed8;
  background: rgba(219, 234, 254, 0.92);
  border-color: rgba(96, 165, 250, 0.28);
}

.research-task-history-status.is-completed {
  color: #0f766e;
  background: rgba(204, 251, 241, 0.92);
  border-color: rgba(45, 212, 191, 0.26);
}

.research-task-history-status.is-failed {
  color: #b42318;
  background: rgba(254, 226, 226, 0.92);
  border-color: rgba(248, 113, 113, 0.24);
}

.research-task-history-status.is-default {
  color: #4b5563;
  background: rgba(243, 244, 246, 0.96);
  border-color: rgba(156, 163, 175, 0.22);
}

.research-task-history-time {
  font-size: 12px;
  color: #7b8ba1;
  line-height: 1.4;
}

.research-task-history-sub {
  font-size: 13px;
  line-height: 1.65;
  color: #55687d;
}

.research-task-history-meta {
  font-size: 12px;
  line-height: 1.6;
  color: #73859a;
}

.research-task-history-details {
  display: grid;
  gap: 4px;
}

.research-task-history-detail-line {
  margin: 0;
  font-size: 12px;
  line-height: 1.65;
  color: #6f8298;
}

.research-task-history-delete {
  width: 40px;
  height: 40px;
  align-self: start;
  border-radius: 14px;
  border: 1px solid rgba(203, 213, 225, 0.88);
  background: rgba(255, 255, 255, 0.96);
  color: #64748b;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    color 0.18s ease,
    border-color 0.18s ease,
    background 0.18s ease,
    transform 0.18s ease;
}

.research-task-history-delete:hover:not(:disabled) {
  color: #be123c;
  border-color: rgba(244, 114, 182, 0.32);
  background: rgba(255, 241, 242, 0.96);
  transform: translateY(-1px);
}

.research-task-history-delete:disabled {
  cursor: not-allowed;
  color: #a0aec0;
  background: rgba(248, 250, 252, 0.9);
  border-color: rgba(226, 232, 240, 0.92);
}

.research-task-history-empty {
  padding: 18px 16px;
  border-radius: 18px;
  border: 1px dashed rgba(148, 163, 184, 0.34);
  background: linear-gradient(180deg, rgba(249, 251, 255, 0.92), rgba(243, 247, 252, 0.94));
  color: #70839a;
  font-size: 13px;
  line-height: 1.7;
}

@media (max-width: 640px) {
  .research-task-history-item {
    grid-template-columns: minmax(0, 1fr);
  }

  .research-task-history-delete {
    justify-self: flex-end;
  }

  .research-task-history-top {
    flex-direction: column;
  }

  .research-task-history-top-meta {
    justify-content: flex-start;
  }
}

@container (max-width: 440px) {
  .research-task-history-item {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .research-task-history-delete {
    justify-self: flex-end;
  }

  .research-task-history-top {
    flex-direction: column;
    gap: 8px;
  }

  .research-task-history-top strong {
    font-size: 14px;
    line-height: 1.6;
  }

  .research-task-history-top-meta {
    justify-content: flex-start;
  }
}
</style>
