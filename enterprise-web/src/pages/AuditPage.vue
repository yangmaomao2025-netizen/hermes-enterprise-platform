<template>
  <PageHeader
    title="审计日志"
  >
    <el-button @click="exportAudit">导出 CSV</el-button>
  </PageHeader>

  <div class="panel">
    <div class="table-toolbar">
      <div class="filter-bar">
        <el-input v-model="keyword" placeholder="搜索操作人 / 资源" clearable />
        <el-select v-model="statusFilter" placeholder="状态" clearable>
          <el-option label="成功" value="success" />
          <el-option label="告警" value="warning" />
        </el-select>
      </div>
      <el-tag>近 24 小时 {{ filteredLogs.length }} 条</el-tag>
    </div>

    <el-table :data="filteredLogs">
      <el-table-column prop="operator" label="操作人" min-width="200" />
      <el-table-column prop="action" label="操作" min-width="160" />
      <el-table-column prop="resource" label="资源" min-width="160" />
      <el-table-column prop="createdAt" label="时间" min-width="120" />
      <el-table-column label="结果" min-width="120">
        <template #default="{ row }">
          <el-tag :type="row.status === 'success' ? 'success' : 'warning'">
            {{ row.status === 'success' ? '成功' : '告警' }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import PageHeader from '../components/PageHeader.vue';
import { usePrototypeStore } from '../mock/store';

const { state } = usePrototypeStore();

const keyword = ref('');
const statusFilter = ref('');

const filteredLogs = computed(() =>
  state.auditLogs.filter((item) => {
    const matchKeyword =
      !keyword.value ||
      item.operator.includes(keyword.value) ||
      item.resource.includes(keyword.value) ||
      item.action.includes(keyword.value);
    const matchStatus = !statusFilter.value || item.status === statusFilter.value;
    return matchKeyword && matchStatus;
  })
);

function exportAudit() {
  const rows = [
    ['操作人', '操作', '资源', '时间', '结果'],
    ...filteredLogs.value.map((item) => [item.operator, item.action, item.resource, item.createdAt, item.status === 'success' ? '成功' : '告警'])
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `audit-${new Date().toISOString().replace(/[:]/g, '-')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  ElMessage.success(`已导出 ${filteredLogs.value.length} 条审计日志`);
}
</script>
