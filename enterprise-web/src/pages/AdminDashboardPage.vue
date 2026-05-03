<template>
  <PageHeader
    title="管理后台仪表盘"
  />

  <div class="kpi-strip">
    <MetricCard
      v-for="item in dashboardMetrics"
      :key="item.label"
      :label="item.label"
      :value="item.value"
      :trend="item.subtext"
      :tone="item.tone"
    />
  </div>

  <div class="two-column">
    <div class="panel">
      <div class="card-title">业务健康度</div>
      <div class="list-stack" style="margin-top: 18px">
        <div class="soft-card status-row">
          <div class="status-meta">
            <div class="status-name">用户使用率</div>
            <div class="status-detail">本周活跃用户占比持续提升</div>
          </div>
          <el-progress :percentage="66" :stroke-width="12" />
        </div>
        <div class="soft-card status-row">
          <div class="status-meta">
            <div class="status-name">模型调用成功率</div>
            <div class="status-detail">核心模型服务已保持稳定</div>
          </div>
          <el-progress :percentage="93" status="success" :stroke-width="12" />
        </div>
        <div class="soft-card status-row">
          <div class="status-meta">
            <div class="status-name">消息桥接完成率</div>
            <div class="status-detail">受企业微信异常影响略有下降</div>
          </div>
          <el-progress :percentage="81" status="warning" :stroke-width="12" />
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="card-title">系统健康摘要</div>
      <div class="three-column" style="margin-top: 18px">
        <div class="soft-card">
          <div class="status-detail">在线服务</div>
          <div class="status-name" style="margin-top: 8px">12 / 14</div>
        </div>
        <div class="soft-card">
          <div class="status-detail">平均延迟</div>
          <div class="status-name" style="margin-top: 8px">480ms</div>
        </div>
        <div class="soft-card">
          <div class="status-detail">异常事件</div>
          <div class="status-name" style="margin-top: 8px">9</div>
        </div>
      </div>

      <div class="soft-card" style="margin-top: 18px">
        <div class="status-name">本期建议</div>
        <div class="status-detail" style="margin-top: 10px">
          建议优先恢复企业微信消息桥接，并为灰度模型网关补充可用性检查。
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import MetricCard from '../components/MetricCard.vue';
import PageHeader from '../components/PageHeader.vue';
import { dashboardMetrics } from '../mock/data';
</script>
