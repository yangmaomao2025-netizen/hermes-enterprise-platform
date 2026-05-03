<template>
  <PageHeader
    title="外观配置"
  >
    <el-button type="primary" @click="save">保存修改</el-button>
  </PageHeader>

  <div class="panel">
    <div class="appearance-section">
      <div class="appearance-label">Theme</div>
      <div class="appearance-help">Choose a theme family.</div>
      <div class="appearance-grid">
        <button
          v-for="item in themeFamilies"
          :key="item.value"
          type="button"
          class="appearance-option"
          :class="[{ active: state.themeFamily === item.value }, item.value]"
          @click="setThemeFamily(item.value)"
        >
          <div class="appearance-option-icon">{{ item.icon }}</div>
          <div class="appearance-option-name">{{ item.label }}</div>
          <div class="appearance-option-check">✓</div>
        </button>
      </div>
    </div>

    <div class="appearance-section" style="margin-top: 18px">
      <div class="appearance-label">Mode</div>
      <div class="appearance-help">Choose light or dark mode for the selected theme.</div>
      <div class="appearance-grid">
        <button
          v-for="item in themeModes"
          :key="item.value"
          type="button"
          class="appearance-option"
          :class="{ active: state.themeMode === item.value }"
          @click="setThemeMode(item.value)"
        >
          <div class="appearance-option-icon">{{ item.icon }}</div>
          <div class="appearance-option-name">{{ item.label }}</div>
          <div class="appearance-option-check">✓</div>
        </button>
      </div>
    </div>
  </div>

  <div class="two-column">
    <div class="panel">
      <el-form label-position="top">
        <el-form-item label="企业名称">
          <el-input v-model="form.orgName" />
        </el-form-item>
        <el-form-item label="系统名称">
          <el-input v-model="form.systemName" />
        </el-form-item>
        <el-form-item label="系统简介">
          <el-input v-model="form.description" type="textarea" :rows="6" />
        </el-form-item>
        <el-form-item label="风险提示">
          <el-input v-model="form.notice" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
    </div>

    <div class="panel">
      <div class="card-title">预览效果</div>
      <div class="soft-card" style="margin-top: 18px">
        <div class="status-name">{{ form.orgName }}</div>
        <div class="status-detail" style="margin-top: 8px">{{ form.systemName }}</div>
        <div class="status-detail" style="margin-top: 12px; line-height: 1.7">
          {{ form.description }}
        </div>
      </div>

      <div class="soft-card" style="margin-top: 18px">
        <div class="status-name">风险提醒</div>
        <div class="status-detail" style="margin-top: 10px; line-height: 1.7">
          {{ form.notice }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { ElMessage } from 'element-plus';
import PageHeader from '../components/PageHeader.vue';
import { usePrototypeStore } from '../mock/store';

const { state, saveSettings, setThemeFamily, setThemeMode } = usePrototypeStore();

const form = reactive({
  orgName: state.orgSettings.orgName,
  systemName: state.orgSettings.systemName,
  description: state.orgSettings.description,
  notice: state.orgSettings.notice
});

const themeFamilies = [
  { value: 'claw', label: 'Claw', icon: 'C' },
  { value: 'knot', label: 'Knot', icon: 'K' },
  { value: 'dash', label: 'Dash', icon: 'D' }
];

const themeModes = [
  { value: 'system', label: 'System', icon: 'S' },
  { value: 'light', label: 'Light', icon: 'L' },
  { value: 'dark', label: 'Dark', icon: 'D' }
];

function save() {
  saveSettings({
    orgName: form.orgName,
    systemName: form.systemName,
    description: form.description,
    notice: form.notice
  });
  ElMessage.success('组织设置已保存');
}
</script>
