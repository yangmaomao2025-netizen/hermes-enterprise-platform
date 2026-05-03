<template>
  <section class="research-agent-nav-panel" aria-label="科研智能体导航区">
    <nav class="research-agent-nav-strip" aria-label="科研智能体导航">
      <div class="research-agent-nav-strip-items">
        <button
          v-for="item in items"
          :key="item.key"
          type="button"
          class="research-agent-nav-item"
          :class="{ active: item.key === activeKey, disabled: !item.path }"
          :disabled="!item.path"
          @click="go(item.path)"
        >
          <span class="research-agent-nav-item-main">
            <span class="research-agent-nav-item-title">{{ item.title }}</span>
          </span>
        </button>
      </div>
    </nav>
  </section>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue';
import { useRouter } from 'vue-router';

const props = defineProps<{
  activeKey: string;
}>();

const router = useRouter();

const items = computed(() => [
  { key: 'hotspot', title: '研究热点推荐', path: '/webchat/literature-hotspot-recommendation' },
  { key: 'analysis', title: '文献总结提炼', path: '/webchat/literature-analysis-summary' },
  { key: 'effectiveness', title: '临床有效性分析', path: '/webchat/clinical-effectiveness-analysis' },
  { key: 'innovation', title: '科研创新性分析', path: '/webchat/research-innovation-analysis' },
  { key: 'clinical-value', title: '临床价值发现', path: '/webchat/clinical-value-analysis' },
  { key: 'topic-selection', title: '辅助科研选题', path: '/webchat/topic-selection-assistant' },
  { key: 'prospective-plan', title: '前瞻性研究方案', path: '/webchat/prospective-research-plan' },
  { key: 'paper-generation', title: '智能论文生成', path: '/webchat/paper-generation-assistant' }
]);

const activeKey = toRef(props, 'activeKey');

function go(path: string) {
  if (!path) return;
  router.push(path);
}
</script>

<style scoped>
.research-agent-nav-panel {
  margin: 0;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid rgba(31, 58, 88, 0.12);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(246, 249, 252, 0.96));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    0 6px 16px rgba(32, 45, 64, 0.05);
}

.research-agent-nav-strip {
  display: block;
}

.research-agent-nav-strip-items {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 8px;
}

.research-agent-nav-item {
  min-height: 50px;
  padding: 0 14px;
  border-radius: 14px;
  border: 1px solid rgba(32, 56, 84, 0.12);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(242, 246, 250, 0.94));
  text-align: center;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(214, 223, 233, 0.72),
    0 2px 6px rgba(24, 44, 68, 0.06);
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.research-agent-nav-item:hover:not(:disabled) {
  border-color: rgba(47, 95, 143, 0.22);
  background: linear-gradient(180deg, rgba(255, 255, 255, 1), rgba(239, 245, 250, 0.98));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    inset 0 -1px 0 rgba(201, 214, 227, 0.78),
    0 6px 14px rgba(30, 55, 84, 0.09);
  transform: translateY(-1px);
}

.research-agent-nav-item.active {
  background: linear-gradient(180deg, rgba(235, 243, 251, 0.98), rgba(214, 229, 243, 0.96));
  border-color: rgba(66, 118, 168, 0.42);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.92),
    inset 0 -1px 0 rgba(153, 182, 211, 0.78),
    0 6px 16px rgba(50, 90, 130, 0.12);
}

.research-agent-nav-item.disabled {
  cursor: default;
  opacity: 0.78;
  background: linear-gradient(180deg, rgba(249, 250, 252, 0.95), rgba(242, 245, 248, 0.92));
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.88),
    0 1px 4px rgba(24, 44, 68, 0.03);
}

.research-agent-nav-item-main {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.research-agent-nav-item-title {
  min-width: 0;
  font-size: 15px;
  font-weight: 900;
  color: #405468;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
  letter-spacing: 0.01em;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.7);
}

.research-agent-nav-item.active .research-agent-nav-item-title {
  color: #1f4463;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.88);
}

@media (max-width: 1280px) {
  .research-agent-nav-strip-items {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .research-agent-nav-panel {
    padding: 6px;
  }

  .research-agent-nav-strip-items {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
