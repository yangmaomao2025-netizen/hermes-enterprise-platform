<template>
  <div class="chat-composer-panel">
    <div class="qingchen-composer-header">
      <div v-if="title" class="qingchen-composer-title">{{ title }}</div>
      <div class="qingchen-composer-actions">
        <el-select
          v-if="showModelSelect"
          data-testid="widget-model-select"
          :model-value="selectedModel"
          :placeholder="modelPlaceholder"
          :class="selectClass"
          :disabled="disabled || toolsDisabled || modelSelectDisabled"
          @update:model-value="$emit('update:selectedModel', String($event ?? ''))"
        >
          <el-option
            v-for="option in normalizedModelOptions"
            :key="option.value"
            :label="option.label"
            :value="option.value"
            :disabled="option.enabled === false"
          />
        </el-select>
        <button
          type="button"
          class="qingchen-composer-tool"
          data-testid="widget-pick-image"
          :disabled="disabled || toolsDisabled || imageButtonDisabled"
          @click="$emit('pick-image')"
        >
          <el-icon><component :is="resolvedImageIcon" /></el-icon>
          <span>{{ imageButtonLabel }}</span>
        </button>
        <button
          type="button"
          class="qingchen-composer-tool"
          data-testid="widget-pick-file"
          :disabled="disabled || toolsDisabled"
          @click="$emit('pick-file')"
        >
          <el-icon><component :is="resolvedFileIcon" /></el-icon>
          <span>{{ fileButtonLabel }}</span>
        </button>
        <slot name="actions-extra" />
      </div>
    </div>

    <div v-if="normalizedAttachments.length" class="qingchen-composer-files is-compact qingchen-composer-attachment-sections">
      <div v-if="attachmentSummaryLabel" class="qingchen-composer-section-label">{{ attachmentSummaryLabel }}</div>
      <div
        v-for="attachment in visibleAttachments"
        :key="attachment.id"
        class="qingchen-composer-file is-compact"
      >
        <el-icon>
          <component :is="attachment.kind === 'image' ? resolvedImageIcon : resolvedFileIcon" />
        </el-icon>
        <span class="qingchen-composer-file-name" :title="attachment.name">{{ attachment.name }}</span>
        <span v-if="compactSizeLabel(attachment.sizeLabel)" class="qingchen-composer-file-size">
          {{ compactSizeLabel(attachment.sizeLabel) }}
        </span>
        <span v-if="attachment.sourceLabel" class="qingchen-composer-file-source">{{ attachment.sourceLabel }}</span>
        <button
          type="button"
          class="qingchen-composer-file-remove"
          :disabled="disabled || toolsDisabled || actionDisabled"
          @click="$emit('remove-attachment', attachment.id)"
        >
          ×
        </button>
      </div>
      <div
        v-if="hiddenAttachmentCount > 0"
        class="qingchen-composer-file is-compact is-summary"
        :title="hiddenAttachmentSummaryTitle"
      >
        <el-icon><component :is="resolvedFileIcon" /></el-icon>
        <span class="qingchen-composer-file-name">{{ hiddenAttachmentSummaryLabel }}</span>
      </div>
    </div>

    <div class="qingchen-composer-bar is-compact">
      <div class="qingchen-composer-prefix is-compact">
        <el-icon><EditPen /></el-icon>
      </div>
      <div class="qingchen-composer-field">
        <el-input
          data-testid="widget-composer-input"
          :model-value="modelValue"
          type="textarea"
          :rows="rows"
          resize="none"
          :placeholder="placeholder"
          :disabled="disabled || inputDisabled"
          @update:model-value="$emit('update:modelValue', String($event ?? ''))"
          @keydown="$emit('keydown', $event)"
        />
      </div>
      <button
        type="button"
        class="qingchen-send-button is-compact"
        data-testid="widget-send-button"
        :disabled="disabled || actionDisabled || sending"
        @click="$emit('send')"
      >
        <el-icon><component :is="sending ? Loading : Promotion" /></el-icon>
      </button>
    </div>

    <div v-if="hint" class="qingchen-composer-hint is-compact">
      {{ hint }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Document, EditPen, Loading, PictureFilled, Promotion } from '@element-plus/icons-vue';

type ComposerOption = string | { label: string; value: string; enabled?: boolean };
type ComposerAttachment = {
  id: string;
  kind: 'image' | 'file';
  name: string;
  sizeLabel?: string;
  storedPath?: string;
  sourceLabel?: string;
};

const props = withDefaults(
  defineProps<{
    title?: string;
    modelValue: string;
    selectedModel?: string;
    modelOptions?: ComposerOption[];
    modelPlaceholder?: string;
    selectClass?: string;
    modelSelectDisabled?: boolean;
    attachments?: ComposerAttachment[];
    attachmentSummaryLabel?: string;
    placeholder?: string;
    hint?: string;
    rows?: number;
    showModelSelect?: boolean;
    disabled?: boolean;
    inputDisabled?: boolean;
    toolsDisabled?: boolean;
    actionDisabled?: boolean;
    sending?: boolean;
    imageButtonLabel?: string;
    fileButtonLabel?: string;
    imageButtonDisabled?: boolean;
    imageIcon?: object;
    fileIcon?: object;
  }>(),
  {
    title: '消息发送窗',
    selectedModel: '',
    modelOptions: () => [],
    modelPlaceholder: '请选择模型',
    selectClass: 'qingchen-composer-select',
    modelSelectDisabled: false,
    attachments: () => [],
    attachmentSummaryLabel: '',
    placeholder: '请输入消息...',
    hint: '',
    rows: 2,
    showModelSelect: true,
    disabled: false,
    inputDisabled: false,
    toolsDisabled: false,
    actionDisabled: false,
    sending: false,
    imageButtonLabel: '上传图片',
    fileButtonLabel: '上传附件',
    imageButtonDisabled: false
  }
);

defineEmits<{
  'update:modelValue': [value: string];
  'update:selectedModel': [value: string];
  'pick-image': [];
  'pick-file': [];
  'remove-attachment': [id: string];
  keydown: [event: KeyboardEvent];
  send: [];
}>();

const resolvedImageIcon = computed(() => props.imageIcon || PictureFilled);
const resolvedFileIcon = computed(() => props.fileIcon || Document);
const normalizedModelOptions = computed(() =>
  (props.modelOptions ?? []).map((option) =>
    typeof option === 'string'
      ? {
          label: option,
          value: option,
          enabled: true
        }
      : option
  )
);
const normalizedAttachments = computed<ComposerAttachment[]>(() => props.attachments ?? []);
const visibleAttachments = computed<ComposerAttachment[]>(() => normalizedAttachments.value);
const hiddenAttachments = computed<ComposerAttachment[]>(() => []);
const hiddenAttachmentCount = computed(() => hiddenAttachments.value.length);
const hiddenAttachmentSummaryLabel = computed(() => `另 ${hiddenAttachmentCount.value} 个`);
const hiddenAttachmentSummaryTitle = computed(() => hiddenAttachments.value.map((item) => item.name).join('\n'));

function compactSizeLabel(sizeLabel?: string) {
  if (!sizeLabel) {
    return '';
  }
  return sizeLabel.replace(/\s*·\s*已落盘\s*$/u, '').trim();
}
</script>

<style scoped>
.chat-composer-panel {
  display: contents;
}

.qingchen-composer-section-label {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  min-height: 20px;
  padding: 0 6px;
  color: inherit;
  font-size: 13px !important;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0;
  white-space: nowrap;
}

.qingchen-composer-file-source {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  min-height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.qingchen-composer-attachment-sections {
  min-width: 0;
}

.qingchen-composer-file.is-compact {
  min-width: 0;
  overflow: hidden;
}

.qingchen-composer-file.is-summary {
  flex: 0 0 auto;
}

.qingchen-composer-file-name,
.qingchen-composer-file-size {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.qingchen-composer-file-name {
  flex: 1 1 auto;
}

.qingchen-composer-file-size {
  flex: 0 1 auto;
}

.qingchen-composer-file-remove {
  flex: 0 0 auto;
}
</style>
