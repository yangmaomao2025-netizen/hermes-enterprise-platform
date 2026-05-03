<template>
  <PageHeader
    title="用户管理"
  >
    <el-button type="primary" @click="openCreateDialog">创建用户</el-button>
  </PageHeader>

  <div class="panel">
    <div class="table-toolbar">
      <div class="filter-bar">
        <el-input v-model="keyword" placeholder="搜索姓名或邮箱" clearable />
        <el-select v-model="roleFilter" placeholder="角色" clearable>
          <el-option label="管理员" value="管理员" />
          <el-option label="演示用户" value="演示用户" />
          <el-option label="普通用户" value="普通用户" />
        </el-select>
        <el-select v-model="statusFilter" placeholder="状态" clearable>
          <el-option label="活跃" value="active" />
          <el-option label="停用" value="inactive" />
        </el-select>
      </div>
      <el-tag type="info">共 {{ filteredUsers.length }} 位用户</el-tag>
    </div>

    <el-table v-loading="loading" :data="filteredUsers">
      <el-table-column prop="email" label="邮箱" min-width="220" />
      <el-table-column prop="name" label="姓名" min-width="120" />
      <el-table-column prop="role" label="角色" min-width="120" />
      <el-table-column prop="createdAt" label="创建时间" min-width="140" />
      <el-table-column label="状态" min-width="120">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'info'">
            {{ row.status === 'active' ? '活跃' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" min-width="160" fixed="right">
        <template #default="{ row }">
          <el-button text @click="openEditDialog(row)">编辑</el-button>
          <el-button text @click="toggle(row.id)">
            {{ row.status === 'active' ? '停用' : '启用' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <el-dialog v-model="dialogVisible" :title="editingId ? '编辑用户' : '创建新用户'" width="560px">
    <el-form label-position="top">
      <el-form-item label="邮箱">
        <el-input v-model="form.email" :disabled="Boolean(editingId)" />
      </el-form-item>
      <el-form-item label="姓名">
        <el-input v-model="form.name" />
      </el-form-item>
      <el-form-item label="角色">
        <el-select v-model="form.role">
          <el-option label="管理员" value="管理员" />
          <el-option label="演示用户" value="演示用户" />
          <el-option label="普通用户" value="普通用户" />
        </el-select>
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button type="primary" @click="save">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import PageHeader from '../components/PageHeader.vue';
import type { UserItem } from '../mock/data';
import { usePrototypeStore } from '../mock/store';
import {
  fetchPlatformUsers,
  savePlatformUser,
  togglePlatformUserStatus
} from '../services/openclawLocalApi';

const { state, uid, replaceUsers } = usePrototypeStore();

const keyword = ref('');
const roleFilter = ref('');
const statusFilter = ref('');
const dialogVisible = ref(false);
const editingId = ref('');
const loading = ref(false);
const users = ref<UserItem[]>(state.users.map((item) => ({ ...item })));

const form = reactive({
  email: '',
  name: '',
  role: '普通用户'
});

const filteredUsers = computed(() =>
  users.value.filter((item) => {
    const matchKeyword =
      !keyword.value || item.name.includes(keyword.value) || item.email.includes(keyword.value);
    const matchRole = !roleFilter.value || item.role === roleFilter.value;
    const matchStatus = !statusFilter.value || item.status === statusFilter.value;
    return matchKeyword && matchRole && matchStatus;
  })
);

function resetForm() {
  editingId.value = '';
  form.email = '';
  form.name = '';
  form.role = '普通用户';
}

function openCreateDialog() {
  resetForm();
  dialogVisible.value = true;
}

function openEditDialog(item: UserItem) {
  editingId.value = item.id;
  form.email = item.email;
  form.name = item.name;
  form.role = item.role;
  dialogVisible.value = true;
}

function applyUsers(nextUsers: UserItem[]) {
  users.value = nextUsers.map((item) => ({ ...item }));
  replaceUsers(users.value);
}

async function loadUsers(showMessage = false) {
  loading.value = true;
  try {
    const payload = await fetchPlatformUsers();
    applyUsers(payload.items);
    if (showMessage) {
      ElMessage.success(`已同步 ${payload.items.length} 位平台用户`);
    }
  } finally {
    loading.value = false;
  }
}

async function toggle(id: string) {
  loading.value = true;
  try {
    const result = await togglePlatformUserStatus({ id });
    applyUsers(result.items);
    ElMessage.success(result.message);
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!form.email.trim() || !form.name.trim()) {
    ElMessage.warning('请填写邮箱和姓名');
    return;
  }

  loading.value = true;
  try {
    const result = await savePlatformUser({
      user: {
        id: editingId.value || uid('user'),
        email: form.email.trim(),
        name: form.name.trim(),
        role: form.role,
        status:
          users.value.find((item) => item.id === editingId.value)?.status ?? 'active',
        createdAt: editingId.value
          ? users.value.find((item) => item.id === editingId.value)?.createdAt ??
            new Date().toLocaleDateString('zh-CN')
          : new Date().toLocaleDateString('zh-CN')
      }
    });
    applyUsers(result.items);
    dialogVisible.value = false;
    ElMessage.success(result.message);
    resetForm();
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  loadUsers().catch((error) => {
    ElMessage.error(error instanceof Error ? error.message : '平台用户读取失败');
  });
});
</script>
