<template>
  <div class="login-page">
    <div class="login-hero">
      <h1 class="login-hero-title">
        <span>企业智能体服务平台 Hermes版</span>
        <span class="login-hero-title-sub">- 基于Hermes引擎</span>
      </h1>
      <p>
        面向企业管理员、运维人员和业务用户的统一入口，覆盖系统概览、模型配置、消息渠道、
        Agent 监控与 Web 消息接入。
      </p>
      <div class="login-highlight-grid">
        <div class="login-highlight-card">
          <div class="login-highlight-value">7</div>
          <div class="login-highlight-label">核心模块</div>
        </div>
        <div class="login-highlight-card">
          <div class="login-highlight-value">8</div>
          <div class="login-highlight-label">活跃 Agent</div>
        </div>
        <div class="login-highlight-card">
          <div class="login-highlight-value">3</div>
          <div class="login-highlight-label">在线渠道</div>
        </div>
      </div>
    </div>

    <div class="login-panel">
      <div class="login-panel-title">用户登录</div>
      <div class="login-panel-subtitle">登录后进入企业控制台</div>
      <el-form label-position="top" style="margin-top: 20px" @submit.prevent>
        <el-form-item label="邮箱">
          <el-input v-model="email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="password" type="password" show-password placeholder="请输入密码" />
        </el-form-item>
        <el-checkbox v-model="remember">记住登录状态</el-checkbox>
        <el-button type="primary" style="width: 100%; margin-top: 18px" @click="submit">
          登录
        </el-button>
      </el-form>
      <div class="subtle" style="margin-top: 14px">
        演示账号建议输入 `admin@ningtang.health`
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { usePrototypeStore } from '../mock/store';

const router = useRouter();
const { login } = usePrototypeStore();

const email = ref('admin@ningtang.health');
const password = ref('123456');
const remember = ref(true);

function submit() {
  if (!email.value.trim() || !password.value.trim()) {
    ElMessage.warning('请输入邮箱和密码');
    return;
  }
  login(email.value.trim());
  ElMessage.success(remember.value ? '登录成功，已记住状态' : '登录成功');
  router.push('/console/overview');
}
</script>
