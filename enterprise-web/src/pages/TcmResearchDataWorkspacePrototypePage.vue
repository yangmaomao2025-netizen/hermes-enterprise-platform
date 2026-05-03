<template>
  <div :class="['tcm-research-page', `theme-${resolvedThemeMode}`]">
    <div class="tcm-research-shell">
      <header class="tcm-topbar">
        <div class="tcm-topbar-main">
          <div class="tcm-topbar-eyebrow">智能体工作台原型 / 中医科研数据分析</div>
          <div class="tcm-topbar-title-row">
            <h1 class="tcm-topbar-title">中医科研数据分析工作台</h1>
            <span class="tcm-topbar-stage">{{ currentRun ? statusLabel(currentRun.status) : '待启动' }}</span>
          </div>
          <div class="tcm-topbar-meta">
            <span>当前课题：{{ currentRun?.research.projectName || '-' }}</span>
            <span>研究类型：{{ currentRun?.research.studyType || '-' }}</span>
            <span>数据集：{{ currentRun?.research.datasetName || '-' }}</span>
            <span>主要终点：{{ currentRun?.research.primaryEndpoint || '-' }}</span>
          </div>
        </div>

        <div class="tcm-topbar-actions">
          <div class="tcm-theme-switch" aria-label="风格切换">
            <button
              v-for="item in themeModes"
              :key="item.value"
              type="button"
              class="tcm-theme-button"
              :class="{ active: state.themeMode === item.value }"
              @click="setThemeMode(item.value)"
            >
              {{ item.label }}
            </button>
          </div>
          <el-button @click="resetWorkspace">重置原型</el-button>
          <el-button
            v-if="pageMode === 'workspace' && currentRun"
            type="primary"
            plain
            :disabled="currentRun.status === 'success'"
            @click="advanceCurrentRun"
          >
            推进阶段
          </el-button>
          <el-button v-if="pageMode === 'artifact_edit'" @click="closeEditorMode">返回工作台</el-button>
        </div>
      </header>

      <div class="tcm-layout">
        <aside class="tcm-left-column">
          <section class="tcm-panel tcm-function-panel">
            <div class="tcm-panel-head">
              <div>
                <div class="tcm-panel-title">智能体功能区</div>
                <div class="tcm-panel-subtitle">按智能体分组挂载科研任务入口，复用现有工作台机制。</div>
              </div>
            </div>

            <div class="tcm-agent-groups">
              <div v-for="group in groupedTemplates" :key="group.agent" class="tcm-agent-group">
                <div class="tcm-agent-name">{{ group.agent }}</div>
                <button
                  v-for="entry in group.items"
                  :key="entry.id"
                  type="button"
                  class="tcm-entry-card"
                  @click="openTaskDialog(entry)"
                >
                  <div class="tcm-entry-name-row">
                    <span class="tcm-entry-name">{{ entry.name }}</span>
                    <span v-if="entry.recommended" class="tcm-entry-badge">推荐</span>
                  </div>
                  <div class="tcm-entry-summary">{{ entry.summary }}</div>
                  <div class="tcm-entry-kinds">{{ entry.taskKinds.join(' / ') }}</div>
                </button>
              </div>
            </div>
          </section>

          <section class="tcm-panel tcm-history-panel">
            <div class="tcm-panel-head">
              <div>
                <div class="tcm-panel-title">任务历史</div>
                <div class="tcm-panel-subtitle">一次性任务沉淀分析版本，周期任务沉淀质控和周报定义。</div>
              </div>
            </div>

            <div class="tcm-history-list">
              <div class="tcm-history-group">
                <div class="tcm-history-group-title">一次性任务</div>
                <button
                  v-for="run in oneOffRuns"
                  :key="run.id"
                  type="button"
                  class="tcm-history-item"
                  :class="{ active: currentRun?.id === run.id }"
                  @click="selectRun(run.id)"
                >
                  <div class="tcm-history-main">
                    <div class="tcm-history-title">{{ run.title }}</div>
                    <div class="tcm-history-sub">{{ statusLabel(run.status) }} / {{ run.updatedAt }}</div>
                  </div>
                  <div class="tcm-history-actions">
                    <span>继续处理</span>
                    <span>再执行</span>
                  </div>
                </button>
              </div>

              <div class="tcm-history-group">
                <div class="tcm-history-group-title">周期任务</div>
                <div
                  v-for="run in recurringRuns"
                  :key="run.id"
                  class="tcm-recurring-card"
                >
                  <button
                    type="button"
                    class="tcm-history-item recurring"
                    :class="{ active: currentRun?.id === run.id }"
                    @click="selectRun(run.id)"
                  >
                    <div class="tcm-history-main">
                      <div class="tcm-history-title">{{ run.title }}</div>
                      <div class="tcm-history-sub">
                        {{ run.enabled ? '已启用' : '已暂停' }} / 下次执行：{{ run.nextRunAt || '-' }}
                      </div>
                    </div>
                    <div class="tcm-history-actions">
                      <span>编辑配置</span>
                      <span>{{ run.enabled ? '暂停' : '启用' }}</span>
                    </div>
                  </button>

                  <div class="tcm-run-history">
                    <div v-for="item in run.runHistory" :key="item.id" class="tcm-run-history-item">
                      <span>{{ item.time }}</span>
                      <span>{{ item.result }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </aside>

        <section class="tcm-center-column tcm-panel">
          <template v-if="pageMode === 'workspace'">
            <header class="tcm-center-head">
              <div>
                <div class="tcm-panel-title">研究协同区</div>
                <div class="tcm-panel-subtitle">课题澄清、系统追问、资料补充和分析过程干预都在这里完成。</div>
              </div>
              <div class="tcm-center-head-meta">
                <span>{{ currentRun?.agent || '未选择任务' }}</span>
                <span>{{ currentRun?.taskKind === 'recurring' ? '周期任务定义' : '一次性分析实例' }}</span>
              </div>
            </header>

            <div v-if="currentRun" class="tcm-center-stage">
              <section class="tcm-project-overview">
                <div class="tcm-project-card">
                  <div class="tcm-project-main">
                    <div class="tcm-project-kicker">课题概览</div>
                    <h2 class="tcm-project-name">{{ currentRun.research.projectName }}</h2>
                    <div class="tcm-project-summary">{{ currentRun.research.summary }}</div>
                    <div class="tcm-chip-row">
                      <span v-for="chip in currentRun.research.summaryTags" :key="chip" class="tcm-chip">
                        {{ chip }}
                      </span>
                    </div>
                  </div>
                  <div class="tcm-project-grid">
                    <div class="tcm-key-metric">
                      <span class="label">样本量</span>
                      <strong>{{ currentRun.research.sampleSize }}</strong>
                    </div>
                    <div class="tcm-key-metric">
                      <span class="label">数据窗口</span>
                      <strong>{{ currentRun.research.dataWindow }}</strong>
                    </div>
                    <div class="tcm-key-metric">
                      <span class="label">暴露/干预</span>
                      <strong>{{ currentRun.research.exposure }}</strong>
                    </div>
                    <div class="tcm-key-metric">
                      <span class="label">中医标准</span>
                      <strong>{{ currentRun.research.syndromeRule }}</strong>
                    </div>
                  </div>
                </div>

                <div class="tcm-briefing-grid">
                  <section class="tcm-briefing-card">
                    <div class="tcm-briefing-title">研究要素</div>
                    <div class="tcm-info-list">
                      <div class="tcm-info-row">
                        <span>研究类型</span>
                        <strong>{{ currentRun.research.studyType }}</strong>
                      </div>
                      <div class="tcm-info-row">
                        <span>数据集</span>
                        <strong>{{ currentRun.research.datasetName }}</strong>
                      </div>
                      <div class="tcm-info-row">
                        <span>研究对象</span>
                        <strong>{{ currentRun.research.targetPopulation }}</strong>
                      </div>
                      <div class="tcm-info-row">
                        <span>主要终点</span>
                        <strong>{{ currentRun.research.primaryEndpoint }}</strong>
                      </div>
                    </div>
                  </section>

                  <section class="tcm-briefing-card">
                    <div class="tcm-briefing-title">关键协变量</div>
                    <div class="tcm-chip-row muted">
                      <span
                        v-for="item in currentRun.research.covariates"
                        :key="item"
                        class="tcm-chip neutral"
                      >
                        {{ item }}
                      </span>
                    </div>
                    <div class="tcm-briefing-list-title">当前待确认</div>
                    <ul class="tcm-briefing-list">
                      <li v-for="item in currentRun.research.pendingDecisions" :key="item">{{ item }}</li>
                    </ul>
                  </section>

                  <section class="tcm-briefing-card">
                    <div class="tcm-briefing-title">分析关注点</div>
                    <ul class="tcm-briefing-list">
                      <li v-for="item in currentRun.research.focusQuestions" :key="item">{{ item }}</li>
                    </ul>
                    <div class="tcm-briefing-list-title">质量提醒</div>
                    <div class="tcm-chip-row alert">
                      <span
                        v-for="item in currentRun.research.qualityAlerts"
                        :key="item"
                        class="tcm-chip warning"
                      >
                        {{ item }}
                      </span>
                    </div>
                  </section>
                </div>
              </section>

              <div class="tcm-thread">
                <div
                  v-for="message in currentRun.messages"
                  :key="message.id"
                  class="tcm-thread-item"
                  :class="message.role === 'user' ? 'is-user' : 'is-assistant'"
                >
                  <template v-if="message.role === 'user'">
                    <div class="tcm-message-row is-user">
                      <div class="tcm-user-bubble">
                        <MessageMetaHeader variant="user" title="研究者" :time="message.time" />
                        <div v-if="message.attachments.length" class="tcm-attachments">
                          <div v-for="attachment in message.attachments" :key="attachment.id" class="tcm-attachment-chip">
                            <el-icon>
                              <PictureFilled v-if="attachment.kind === 'image'" />
                              <Document v-else />
                            </el-icon>
                            <span>{{ attachment.name }}</span>
                          </div>
                        </div>
                        <RichMessageContent class="tcm-message-content" :content="message.content" />
                      </div>
                    </div>
                  </template>

                  <template v-else>
                    <div class="tcm-message-row is-assistant">
                      <div class="tcm-avatar" :class="message.role === 'system' ? 'system' : 'assistant'">
                        {{ message.role === 'system' ? '系统' : 'AI' }}
                      </div>
                      <div class="tcm-answer-card" :class="message.role === 'system' ? 'system' : 'assistant'">
                        <MessageMetaHeader
                          :title="message.role === 'system' ? '系统提示' : currentRun.agent"
                          :time="message.time"
                          :badge-label="message.role === 'system' ? '流程节点' : selectedModel"
                          :badge-class="message.role === 'system' ? 'warning' : 'success'"
                        />
                        <RichMessageContent class="tcm-message-content" :content="message.content" />
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <div v-else class="tcm-empty-state">
              从左侧选择一个科研任务入口，或者继续已有分析任务。
            </div>

            <footer class="tcm-composer-wrap">
              <input
                ref="fileInputRef"
                type="file"
                multiple
                class="tcm-hidden-input"
                @change="onFileChange($event, 'file')"
              />
              <input
                ref="imageInputRef"
                type="file"
                accept="image/*"
                multiple
                class="tcm-hidden-input"
                @change="onFileChange($event, 'image')"
              />

              <ChatComposerPanel
                class="tcm-composer-panel"
                :model-value="composerText"
                :selected-model="selectedModel"
                :model-options="modelOptions"
                :attachments="composerAttachments"
                attachment-summary-label="本轮补充资料"
                :placeholder="composerPlaceholder"
                hint="支持补充数据字典、病例表、量表定义、统计口径和中医解释要求。"
                :disabled="!currentRun"
                :input-disabled="composerDisabled"
                :tools-disabled="composerDisabled"
                :action-disabled="composerSendDisabled"
                :sending="false"
                image-button-label="上传图像"
                file-button-label="上传资料"
                @update:modelValue="composerText = $event"
                @update:selectedModel="selectedModel = $event"
                @pick-file="fileInputRef?.click()"
                @pick-image="imageInputRef?.click()"
                @remove-attachment="removeAttachment"
                @send="sendComposerMessage"
              />
            </footer>
          </template>

          <template v-else>
            <header class="tcm-center-head">
              <div>
                <div class="tcm-panel-title">成果物编辑模式</div>
                <div class="tcm-panel-subtitle">工作台集成时可替换为在线 Office 或结构化表格编辑器。</div>
              </div>
              <div class="tcm-center-head-meta">
                <span>{{ activeArtifact?.name || '-' }}</span>
                <span v-if="activeArtifact">版本 v{{ activeArtifact.version }}</span>
              </div>
            </header>

            <div class="tcm-editor-stage">
              <div class="tcm-editor-toolbar">
                <span class="tcm-editor-chip">原型编辑区</span>
                <div class="tcm-editor-actions">
                  <el-button @click="closeEditorMode">返回工作台</el-button>
                  <el-button type="primary" @click="saveArtifactDraft">保存版本</el-button>
                </div>
              </div>

              <el-input
                v-model="artifactDraft"
                type="textarea"
                resize="none"
                :rows="24"
                class="tcm-editor-input"
              />
            </div>
          </template>
        </section>

        <aside class="tcm-right-column">
          <template v-if="pageMode === 'workspace'">
            <section class="tcm-panel tcm-steps-panel">
              <div class="tcm-panel-head">
                <div>
                  <div class="tcm-panel-title">任务步骤栏</div>
                  <div class="tcm-panel-subtitle">把科研分析拆成可追踪的工作流步骤，并允许等待用户补充。</div>
                </div>
              </div>

              <div v-if="currentRun" class="tcm-step-list">
                <div
                  v-for="(step, index) in currentRun.steps"
                  :key="step.id"
                  class="tcm-step-item"
                  :class="`is-${step.status}`"
                >
                  <div class="tcm-step-index">{{ index + 1 }}</div>
                  <div class="tcm-step-main">
                    <div class="tcm-step-title-row">
                      <div class="tcm-step-title">{{ step.title }}</div>
                      <div class="tcm-step-status">{{ stepStatusLabel(step.status) }}</div>
                    </div>
                    <div class="tcm-step-detail">{{ step.detail }}</div>
                    <div v-if="step.metrics?.length" class="tcm-step-metrics">
                      <span v-for="metric in step.metrics" :key="metric.label" class="tcm-step-metric">
                        <span>{{ metric.label }}</span>
                        <strong>{{ metric.value }}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div v-else class="tcm-empty-copy">任务启动后，这里显示科研分析执行步骤。</div>
            </section>

            <section class="tcm-panel tcm-artifacts-panel">
              <div class="tcm-panel-head">
                <div>
                  <div class="tcm-panel-title">成果物</div>
                  <div class="tcm-panel-subtitle">面向科研交付物组织，不只是文件下载列表。</div>
                </div>
              </div>

              <div v-if="currentRun?.artifacts.length" class="tcm-artifact-list">
                <div v-for="artifact in currentRun.artifacts" :key="artifact.id" class="tcm-artifact-item">
                  <div class="tcm-artifact-main">
                    <div class="tcm-artifact-title">{{ artifact.name }}</div>
                    <div class="tcm-artifact-meta">
                      <span>{{ artifact.type.toUpperCase() }}</span>
                      <span>v{{ artifact.version }}</span>
                      <span>{{ artifact.updatedAt }}</span>
                    </div>
                    <div class="tcm-artifact-summary">{{ artifact.summary }}</div>
                  </div>
                  <div class="tcm-artifact-actions">
                    <el-button text @click="openArtifact(artifact)">{{ artifact.editable ? '打开编辑' : '查看' }}</el-button>
                    <el-button text>导出</el-button>
                  </div>
                </div>
              </div>

              <div v-else class="tcm-empty-copy">任务完成后会在这里输出数据质检报告、统计表、代码和报告草稿。</div>
            </section>
          </template>

          <template v-else>
            <section class="tcm-panel">
              <div class="tcm-panel-head">
                <div>
                  <div class="tcm-panel-title">成果物信息</div>
                  <div class="tcm-panel-subtitle">保留成果物元数据、版本和来源步骤，方便后续审计。</div>
                </div>
              </div>

              <div v-if="activeArtifact" class="tcm-info-list">
                <div class="tcm-info-row"><span>名称</span><strong>{{ activeArtifact.name }}</strong></div>
                <div class="tcm-info-row"><span>类型</span><strong>{{ activeArtifact.type.toUpperCase() }}</strong></div>
                <div class="tcm-info-row"><span>版本</span><strong>v{{ activeArtifact.version }}</strong></div>
                <div class="tcm-info-row"><span>更新时间</span><strong>{{ activeArtifact.updatedAt }}</strong></div>
                <div class="tcm-info-row"><span>说明</span><strong>{{ activeArtifact.summary }}</strong></div>
              </div>
            </section>

            <section class="tcm-panel">
              <div class="tcm-panel-head">
                <div>
                  <div class="tcm-panel-title">版本与操作</div>
                  <div class="tcm-panel-subtitle">原型里保留最小闭环，工作台集成后可挂接真实导出能力。</div>
                </div>
              </div>

              <div class="tcm-side-actions">
                <button type="button" class="tcm-side-action" @click="saveArtifactDraft">保存当前版本</button>
                <button type="button" class="tcm-side-action">导出文档</button>
                <button type="button" class="tcm-side-action" @click="closeEditorMode">返回运行工作台</button>
              </div>
            </section>
          </template>
        </aside>
      </div>
    </div>

    <el-dialog v-model="taskDialogVisible" width="760px" :title="`新建科研任务：${dialogTemplate?.name || ''}`">
      <div v-if="dialogTemplate" class="tcm-dialog">
        <el-form label-position="top">
          <div class="tcm-dialog-grid double">
            <el-form-item label="课题标题">
              <el-input v-model="dialogForm.title" placeholder="例如：失眠门诊回顾性队列的针刺疗效分析" />
            </el-form-item>

            <el-form-item label="研究类型">
              <el-select v-model="dialogForm.studyType" placeholder="请选择研究类型">
                <el-option v-for="item in studyTypeOptions" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </div>

          <div class="tcm-dialog-grid double">
            <el-form-item label="数据集名称">
              <el-input v-model="dialogForm.datasetName" placeholder="例如：门诊 HIS + 随访量表" />
            </el-form-item>

            <el-form-item label="研究对象">
              <el-input v-model="dialogForm.targetPopulation" placeholder="例如：2022-2025 年失眠门诊成人患者" />
            </el-form-item>
          </div>

          <div class="tcm-dialog-grid double">
            <el-form-item label="主要终点">
              <el-input v-model="dialogForm.primaryEndpoint" placeholder="例如：PSQI 改善达到 3 分及以上" />
            </el-form-item>

            <el-form-item label="暴露 / 干预">
              <el-input v-model="dialogForm.exposure" placeholder="例如：针刺联合酸枣仁汤 vs 单纯西药" />
            </el-form-item>
          </div>

          <el-form-item label="关键协变量">
            <el-input
              v-model="dialogForm.covariatesText"
              type="textarea"
              :rows="2"
              placeholder="多个变量用中文逗号分隔，例如：年龄，性别，病程，基线 PSQI，焦虑评分"
            />
          </el-form-item>

          <div class="tcm-dialog-grid double">
            <el-form-item label="中医证候标准">
              <el-input v-model="dialogForm.syndromeRule" placeholder="例如：肝郁脾虚证统一映射到 2021 共识标准" />
            </el-form-item>

            <el-form-item label="数据时间窗">
              <el-input v-model="dialogForm.dataWindow" placeholder="例如：2022-01 至 2025-12" />
            </el-form-item>
          </div>

          <el-form-item label="分析关注点">
            <el-input
              v-model="dialogForm.focusQuestionsText"
              type="textarea"
              :rows="3"
              placeholder="每行一个，例如：是否存在证候亚组差异"
            />
          </el-form-item>

          <el-form-item label="输出要求">
            <el-input
              v-model="dialogForm.outputRequirements"
              type="textarea"
              :rows="3"
              placeholder="例如：输出基线表、logistic 回归、亚组森林图和论文结果草稿"
            />
          </el-form-item>

          <el-form-item label="固定资料">
            <div class="tcm-dialog-files">
              <el-button @click="dialogFileInputRef?.click()">上传附件</el-button>
              <input
                ref="dialogFileInputRef"
                type="file"
                multiple
                class="tcm-hidden-input"
                @change="onDialogFileChange"
              />
              <div v-if="dialogFiles.length" class="tcm-dialog-file-list">
                <span v-for="file in dialogFiles" :key="file.id" class="tcm-dialog-file-chip">{{ file.name }}</span>
              </div>
            </div>
          </el-form-item>

          <el-form-item label="启动方式">
            <el-radio-group v-model="dialogForm.taskKind">
              <el-radio label="one_off">立即执行</el-radio>
              <el-radio label="recurring">保存为周期任务</el-radio>
            </el-radio-group>
          </el-form-item>

          <template v-if="dialogForm.taskKind === 'recurring'">
            <div class="tcm-dialog-grid double">
              <el-form-item label="执行周期">
                <el-input v-model="dialogForm.schedule" placeholder="例如：每周一 08:30" />
              </el-form-item>
              <el-form-item label="是否启用">
                <el-switch v-model="dialogForm.enabled" />
              </el-form-item>
            </div>
          </template>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="taskDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCreateTask">确认创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="previewDialogVisible" width="760px" :title="previewArtifact?.name || '成果物预览'">
      <el-input
        v-if="previewArtifact"
        :model-value="previewArtifact.content"
        type="textarea"
        :rows="20"
        resize="none"
        readonly
      />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Document, PictureFilled } from '@element-plus/icons-vue'
import ChatComposerPanel from '../components/ChatComposerPanel.vue'
import MessageMetaHeader from '../components/MessageMetaHeader.vue'
import RichMessageContent from '../components/RichMessageContent.vue'
import { usePrototypeStore } from '../mock/store'

type TaskKind = 'one_off' | 'recurring'
type RunStatus = 'running' | 'waiting_input' | 'success'
type StepStatus = 'pending' | 'running' | 'waiting_input' | 'success' | 'failed'
type AttachmentKind = 'image' | 'file'
type ArtifactType = 'word' | 'excel' | 'ppt' | 'pdf' | 'text' | 'file' | 'json'
type PageMode = 'workspace' | 'artifact_edit'

type TaskTemplate = {
  id: string
  agent: string
  name: string
  summary: string
  taskKinds: string[]
  recommended?: boolean
}

type AttachmentItem = {
  id: string
  kind: AttachmentKind
  name: string
  sizeLabel?: string
}

type MessageItem = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  time: string
  attachments: AttachmentItem[]
}

type StepMetric = {
  label: string
  value: string
}

type StepItem = {
  id: string
  title: string
  detail: string
  status: StepStatus
  requiresInput?: boolean
  prompt?: string
  metrics?: StepMetric[]
}

type ArtifactItem = {
  id: string
  name: string
  type: ArtifactType
  editable: boolean
  version: number
  updatedAt: string
  summary: string
  content: string
}

type RunHistoryItem = {
  id: string
  time: string
  result: string
}

type ResearchContext = {
  projectName: string
  summary: string
  studyType: string
  datasetName: string
  targetPopulation: string
  primaryEndpoint: string
  exposure: string
  covariates: string[]
  syndromeRule: string
  dataWindow: string
  sampleSize: string
  summaryTags: string[]
  qualityAlerts: string[]
  focusQuestions: string[]
  pendingDecisions: string[]
}

type RunItem = {
  id: string
  templateId: string
  agent: string
  title: string
  taskKind: TaskKind
  status: RunStatus
  updatedAt: string
  enabled?: boolean
  nextRunAt?: string
  runHistory: RunHistoryItem[]
  messages: MessageItem[]
  steps: StepItem[]
  artifacts: ArtifactItem[]
  research: ResearchContext
}

const studyTypeOptions = ['回顾性队列', '前瞻性队列', '横断面研究', '病例对照', '随机对照试验', '真实世界研究']
const modelOptions = ['OpenClaw Planner', 'Qwen Max', 'DeepSeek Chat']
const themeModes = [
  { value: 'system', label: '随系统' },
  { value: 'dark', label: '深色' },
  { value: 'light', label: '浅色' }
] as const

const taskTemplates: TaskTemplate[] = [
  {
    id: 'data-quality',
    agent: '数据治理智能体',
    name: '数据质检与变量识别',
    summary: '完成脱敏检查、字段识别、字典映射和缺失异常体检。',
    taskKinds: ['一次性', '周期性'],
    recommended: true
  },
  {
    id: 'syndrome-normalization',
    agent: '数据治理智能体',
    name: '证候与方药标准化',
    summary: '统一证候、方剂、药味别名，生成标准化映射表。',
    taskKinds: ['一次性']
  },
  {
    id: 'method-plan',
    agent: '方法学智能体',
    name: '研究设计与统计路径',
    summary: '根据研究问题匹配终点定义、协变量集和统计路线。',
    taskKinds: ['一次性'],
    recommended: true
  },
  {
    id: 'regression-analysis',
    agent: '统计分析智能体',
    name: '基线分析与回归建模',
    summary: '输出描述统计、单因素、多因素模型及亚组结果。',
    taskKinds: ['一次性', '周期性'],
    recommended: true
  },
  {
    id: 'survival-analysis',
    agent: '统计分析智能体',
    name: '生存分析与复发评估',
    summary: '支持 Kaplan-Meier、Cox 回归和随访结局分析。',
    taskKinds: ['一次性']
  },
  {
    id: 'report-draft',
    agent: '科研写作智能体',
    name: '结果解释与论文初稿',
    summary: '整合统计结果、中医解释和图表，生成论文式草稿。',
    taskKinds: ['一次性', '周期性']
  }
]

const seedRuns: RunItem[] = [
  {
    id: 'run-insomnia',
    templateId: 'regression-analysis',
    agent: '统计分析智能体',
    title: '失眠门诊回顾性队列：针刺联合酸枣仁汤疗效分析',
    taskKind: 'one_off',
    status: 'waiting_input',
    updatedAt: '04-15 14:26',
    runHistory: [],
    research: {
      projectName: '失眠门诊回顾性队列：针刺联合酸枣仁汤疗效分析',
      summary: '基于门诊真实世界数据，比较针刺联合酸枣仁汤与常规西药治疗的睡眠改善效果，并观察不同证候分层下的差异。',
      studyType: '回顾性队列',
      datasetName: 'HIS 门诊数据 + PSQI 随访问卷 + 中医证候评分',
      targetPopulation: '2022-01 至 2025-02 失眠门诊成人患者',
      primaryEndpoint: '治疗 4 周后 PSQI 改善达到 3 分及以上',
      exposure: '针刺联合酸枣仁汤 vs 常规西药治疗',
      covariates: ['年龄', '性别', '病程', '基线 PSQI', '焦虑评分', 'BMI', '是否合并慢病'],
      syndromeRule: '肝郁脾虚证、阴虚火旺证按 2021 共识标准重映射',
      dataWindow: '2022-01 至 2025-02',
      sampleSize: 'n = 482',
      summaryTags: ['真实世界研究', '失眠', '针刺', '酸枣仁汤', '证候亚组'],
      qualityAlerts: ['主要终点字段缺少 18 例随访', '证候名存在 11 个别名', 'BMI 缺失率 7.2%'],
      focusQuestions: ['联合治疗是否优于常规西药', '不同证候亚组中疗效差异是否显著', '缺失随访样本是否会改变主结论'],
      pendingDecisions: ['主要终点是否采用 PSQI 改善 3 分阈值', 'BMI 缺失值采用多重插补还是完整病例分析']
    },
    messages: [
      {
        id: 'msg-1',
        role: 'system',
        time: '14:02',
        attachments: [],
        content: '已创建科研分析任务，系统已完成字段识别、样本去重与脱敏检查。'
      },
      {
        id: 'msg-2',
        role: 'user',
        time: '14:05',
        attachments: [
          { id: 'att-1', kind: 'file', name: '失眠门诊数据_v3.xlsx', sizeLabel: '5.4 MB' },
          { id: 'att-2', kind: 'file', name: '变量字典_研究版.xlsx', sizeLabel: '212 KB' }
        ],
        content: '请按回顾性队列来做，主要看针刺联合酸枣仁汤对 PSQI 改善的影响，同时要考虑不同证候分层。'
      },
      {
        id: 'msg-3',
        role: 'assistant',
        time: '14:11',
        attachments: [],
        content: '已识别 154 个字段，其中 128 个可直接进入分析字典。初步建议使用 `logistic 回归 + 证候亚组分析 + 缺失值敏感性分析`。'
      },
      {
        id: 'msg-4',
        role: 'system',
        time: '14:18',
        attachments: [],
        content: '当前步骤进入等待补充：请确认主要终点阈值和 BMI 缺失值处理策略。'
      }
    ],
    steps: [
      {
        id: 'step-1',
        title: '数据接入与脱敏校验',
        detail: '完成 3 份资料接入、重复病历检查和敏感字段遮蔽。',
        status: 'success',
        metrics: [
          { label: '接入表', value: '3' },
          { label: '疑似重复', value: '12 例' }
        ]
      },
      {
        id: 'step-2',
        title: '字段识别与变量映射',
        detail: '把病历字段映射到研究变量字典，并识别主要终点和协变量。',
        status: 'success',
        metrics: [
          { label: '可用字段', value: '128/154' },
          { label: '待人工确认', value: '7 项' }
        ]
      },
      {
        id: 'step-3',
        title: '终点与协变量确认',
        detail: '确认主要终点阈值、BMI 缺失值策略和协变量入模集合。',
        status: 'waiting_input',
        requiresInput: true,
        prompt: '请确认主要终点是否采用 PSQI 改善 3 分阈值，并说明 BMI 缺失值采用多重插补还是完整病例分析。',
        metrics: [
          { label: '终点候选', value: '2 套' },
          { label: 'BMI 缺失率', value: '7.2%' }
        ]
      },
      {
        id: 'step-4',
        title: '证候与方药标准化',
        detail: '统一证候别名与方药拆分规则，为亚组分析做准备。',
        status: 'pending',
        metrics: [
          { label: '证候别名', value: '11 个' },
          { label: '方药映射', value: '待执行' }
        ]
      },
      {
        id: 'step-5',
        title: '回归建模与亚组分析',
        detail: '执行基线比较、多因素模型和证候分层分析。',
        status: 'pending',
        metrics: [
          { label: '模型数', value: '0/4' },
          { label: '亚组', value: '0/3' }
        ]
      },
      {
        id: 'step-6',
        title: '结果解释与成果物生成',
        detail: '生成统计结果表、森林图、代码与论文式结果草稿。',
        status: 'pending',
        metrics: [
          { label: '成果物', value: '1/6' },
          { label: '可复现代码', value: '待生成' }
        ]
      }
    ],
    artifacts: [
      {
        id: 'artifact-1',
        name: '数据质量报告.pdf',
        type: 'pdf',
        editable: false,
        version: 1,
        updatedAt: '04-15 14:09',
        summary: '字段体检、缺失率、异常值和脱敏校验摘要。',
        content: '数据质量报告\n\n1. 纳入样本 482 例\n2. 疑似重复病例 12 例，已按门诊号去重\n3. BMI 缺失率 7.2%\n4. PSQI 4 周随访缺失 18 例\n5. 证候字段存在 11 个别名待标准化'
      },
      {
        id: 'artifact-2',
        name: '研究变量字典.xlsx',
        type: 'excel',
        editable: true,
        version: 2,
        updatedAt: '04-15 14:12',
        summary: '字段映射、变量定义和编码规则。',
        content: '变量字典（原型预览）\n\n变量\t来源字段\t类型\t说明\nprimary_endpoint\tpsqi_delta\t二分类\t改善 >= 3 分\nbmi\tbmi_value\t连续\t缺失待处理'
      }
    ]
  },
  {
    id: 'run-rhinitis',
    templateId: 'syndrome-normalization',
    agent: '数据治理智能体',
    title: '过敏性鼻炎真实世界研究：证候和方药标准化',
    taskKind: 'one_off',
    status: 'success',
    updatedAt: '04-14 18:40',
    runHistory: [],
    research: {
      projectName: '过敏性鼻炎真实世界研究：证候和方药标准化',
      summary: '对门诊病历中的证候、方剂和药味进行标准化，为后续疗效分析和规则挖掘提供统一底座。',
      studyType: '真实世界研究',
      datasetName: '门诊病历文本 + 处方明细',
      targetPopulation: '2023-01 至 2025-01 过敏性鼻炎患者',
      primaryEndpoint: '证候映射与方药结构化完成率',
      exposure: '不同治法/方药组合',
      covariates: ['年龄', '季节', '发作频次'],
      syndromeRule: '参考耳鼻喉病证候标准与院内术语库',
      dataWindow: '2023-01 至 2025-01',
      sampleSize: 'n = 913',
      summaryTags: ['过敏性鼻炎', '证候标准化', '方药拆解'],
      qualityAlerts: ['自由文本占比 64%'],
      focusQuestions: ['证候归一后是否可形成稳定分型', '高频方药组合有哪些'],
      pendingDecisions: ['已完成，无待确认项']
    },
    messages: [
      {
        id: 'msg-r1',
        role: 'system',
        time: '17:48',
        attachments: [],
        content: '任务执行完成，已输出证候映射表、方药拆解表和标准化日志。'
      }
    ],
    steps: [
      { id: 'r-step-1', title: '术语表载入', detail: '载入院内证候和方药标准词表。', status: 'success' },
      { id: 'r-step-2', title: '自由文本抽取', detail: '从病历文本中抽取证候和方药实体。', status: 'success' },
      { id: 'r-step-3', title: '标准化映射', detail: '完成别名归并和结构化输出。', status: 'success' }
    ],
    artifacts: [
      {
        id: 'artifact-r1',
        name: '证候映射表.xlsx',
        type: 'excel',
        editable: true,
        version: 1,
        updatedAt: '04-14 18:35',
        summary: '证候别名、标准名和归并规则。',
        content: '证候映射表（原型）'
      }
    ]
  },
  {
    id: 'run-recurring-qc',
    templateId: 'data-quality',
    agent: '数据治理智能体',
    title: '每周科研数据质控巡检',
    taskKind: 'recurring',
    status: 'success',
    updatedAt: '04-15 09:00',
    enabled: true,
    nextRunAt: '04-22 09:00',
    runHistory: [
      { id: 'qc-1', time: '04-15 09:00', result: '成功 / 发现 3 个高风险字段' },
      { id: 'qc-2', time: '04-08 09:00', result: '成功 / 无新增异常' },
      { id: 'qc-3', time: '04-01 09:00', result: '失败 / 量表表未同步' }
    ],
    research: {
      projectName: '每周科研数据质控巡检',
      summary: '按周检查新增数据集、字段缺失、脱敏状态和词表同步情况，为多课题共享数据池提供质控保障。',
      studyType: '周期质控',
      datasetName: '科研共享数据池',
      targetPopulation: '所有本周新增项目数据',
      primaryEndpoint: '高风险质控项数量',
      exposure: '新增数据变更',
      covariates: ['项目来源', '表类型'],
      syndromeRule: '统一走院内科研词表版本 2026Q2',
      dataWindow: '每周增量',
      sampleSize: '11 个项目',
      summaryTags: ['周期任务', '数据质控', '科研共享池'],
      qualityAlerts: ['上周新增量表表 1 张未同步'],
      focusQuestions: ['是否出现未脱敏字段', '是否出现新别名需要入词表'],
      pendingDecisions: ['周期任务定义只读，修改请走编辑配置']
    },
    messages: [
      {
        id: 'msg-q1',
        role: 'system',
        time: '09:00',
        attachments: [],
        content: '本次周期质控执行完成，已输出周度质控摘要和字段风险清单。'
      }
    ],
    steps: [
      { id: 'q-step-1', title: '载入本周新增数据', detail: '收集共享池新增项目和表结构。', status: 'success' },
      { id: 'q-step-2', title: '执行质控规则', detail: '检查脱敏、缺失率和词表同步状态。', status: 'success' },
      { id: 'q-step-3', title: '输出周度摘要', detail: '生成质控摘要和异常清单。', status: 'success' }
    ],
    artifacts: [
      {
        id: 'artifact-q1',
        name: '周度科研数据质控摘要.docx',
        type: 'word',
        editable: true,
        version: 1,
        updatedAt: '04-15 09:00',
        summary: '每周质控结果、异常字段和处理建议。',
        content: '周度科研数据质控摘要（原型）'
      }
    ]
  }
]

const { state, setThemeMode } = usePrototypeStore()

const resolvedThemeMode = computed(() => {
  if (state.themeMode !== 'system') {
    return state.themeMode
  }
  if (typeof window === 'undefined') {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
})

const pageMode = ref<PageMode>('workspace')
const selectedModel = ref(modelOptions[0])
const composerText = ref('')
const composerAttachments = ref<AttachmentItem[]>([])
const currentRunId = ref('run-insomnia')
const activeArtifactId = ref('')
const artifactDraft = ref('')
const taskDialogVisible = ref(false)
const previewDialogVisible = ref(false)
const dialogTemplate = ref<TaskTemplate | null>(null)
const previewArtifactId = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const imageInputRef = ref<HTMLInputElement | null>(null)
const dialogFileInputRef = ref<HTMLInputElement | null>(null)
const dialogFiles = ref<AttachmentItem[]>([])
const workspaceRuns = ref<RunItem[]>(clone(seedRuns))

const dialogForm = ref({
  title: '脾胃病门诊真实世界研究：健脾方对疲乏评分的影响',
  studyType: studyTypeOptions[5],
  datasetName: '门诊 HIS + 随访量表',
  targetPopulation: '2023-01 至 2025-03 脾胃病门诊成年患者',
  primaryEndpoint: '疲乏评分下降达到 30%',
  exposure: '健脾方加减治疗 vs 常规治疗',
  covariatesText: '年龄，性别，病程，基线疲乏评分，睡眠质量，合并慢病',
  syndromeRule: '脾虚湿困证按院内共识映射',
  dataWindow: '2023-01 至 2025-03',
  focusQuestionsText: '治疗组是否优于常规治疗\n不同证候亚组中是否存在显著差异\n缺失随访是否改变结论方向',
  outputRequirements: '输出基线表、回归结果、亚组森林图、代码和论文结果草稿',
  taskKind: 'one_off' as TaskKind,
  schedule: '每周一 08:30',
  enabled: true
})

const groupedTemplates = computed(() => {
  const map = new Map<string, TaskTemplate[]>()
  taskTemplates.forEach((item) => {
    const list = map.get(item.agent) || []
    list.push(item)
    map.set(item.agent, list)
  })
  return Array.from(map.entries()).map(([agent, items]) => ({ agent, items }))
})

const oneOffRuns = computed(() => workspaceRuns.value.filter((item) => item.taskKind === 'one_off'))
const recurringRuns = computed(() => workspaceRuns.value.filter((item) => item.taskKind === 'recurring'))
const currentRun = computed(() => workspaceRuns.value.find((item) => item.id === currentRunId.value) || null)
const activeArtifact = computed(() => currentRun.value?.artifacts.find((item) => item.id === activeArtifactId.value) || null)
const previewArtifact = computed(() => currentRun.value?.artifacts.find((item) => item.id === previewArtifactId.value) || null)

const composerDisabled = computed(() => {
  if (!currentRun.value) {
    return true
  }
  if (currentRun.value.taskKind === 'recurring') {
    return true
  }
  return currentRun.value.status === 'success'
})

const composerSendDisabled = computed(() => !composerText.value.trim() && !composerAttachments.value.length)
const composerPlaceholder = computed(() => {
  if (!currentRun.value) {
    return '请先选择科研任务'
  }
  if (currentRun.value.taskKind === 'recurring') {
    return '周期任务实例默认只读，如需调整请编辑任务定义'
  }
  if (currentRun.value.status === 'waiting_input') {
    return '请回答系统追问，或上传数据字典、终点定义和统计口径说明'
  }
  if (currentRun.value.status === 'success') {
    return '任务已完成，可查看成果物或再次执行'
  }
  return '补充研究问题、上传资料、修正变量定义或追加统计要求'
})

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

function nowLabel() {
  return new Date().toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function nowTime() {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function formatFileSize(size: number) {
  if (size >= 1024 * 1024) {
    return `${(size / 1024 / 1024).toFixed(1)} MB`
  }
  if (size >= 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`
  }
  return `${size} B`
}

function parseTagInput(input: string) {
  return input
    .split(/[，,、/\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function statusLabel(status: RunStatus) {
  const map: Record<RunStatus, string> = {
    running: '执行中',
    waiting_input: '等待补充',
    success: '已完成'
  }
  return map[status]
}

function stepStatusLabel(status: StepStatus) {
  const map: Record<StepStatus, string> = {
    pending: '待执行',
    running: '执行中',
    waiting_input: '待确认',
    success: '已完成',
    failed: '失败'
  }
  return map[status]
}

function selectRun(id: string) {
  currentRunId.value = id
  pageMode.value = 'workspace'
  activeArtifactId.value = ''
  previewArtifactId.value = ''
}

function resetWorkspace() {
  workspaceRuns.value = clone(seedRuns)
  currentRunId.value = 'run-insomnia'
  pageMode.value = 'workspace'
  composerText.value = ''
  composerAttachments.value = []
  activeArtifactId.value = ''
  previewArtifactId.value = ''
  dialogFiles.value = []
  ElMessage.success('已恢复中医科研工作台原型初始状态')
}

function openTaskDialog(template: TaskTemplate) {
  dialogTemplate.value = template
  taskDialogVisible.value = true
}

function confirmCreateTask() {
  if (!dialogTemplate.value) {
    return
  }

  const covariates = parseTagInput(dialogForm.value.covariatesText)
  const focusQuestions = dialogForm.value.focusQuestionsText
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)

  const newRun: RunItem = {
    id: uid('run'),
    templateId: dialogTemplate.value.id,
    agent: dialogTemplate.value.agent,
    title: dialogForm.value.title || dialogTemplate.value.name,
    taskKind: dialogForm.value.taskKind,
    status: 'running',
    updatedAt: nowLabel(),
    enabled: dialogForm.value.taskKind === 'recurring' ? dialogForm.value.enabled : undefined,
    nextRunAt: dialogForm.value.taskKind === 'recurring' ? dialogForm.value.schedule : undefined,
    runHistory: dialogForm.value.taskKind === 'recurring' ? [] : [],
    research: {
      projectName: dialogForm.value.title || dialogTemplate.value.name,
      summary: '原型任务已创建，后续工作台集成时可将这里替换为真实的课题简介、数据说明和分析目标。',
      studyType: dialogForm.value.studyType,
      datasetName: dialogForm.value.datasetName,
      targetPopulation: dialogForm.value.targetPopulation,
      primaryEndpoint: dialogForm.value.primaryEndpoint,
      exposure: dialogForm.value.exposure,
      covariates,
      syndromeRule: dialogForm.value.syndromeRule,
      dataWindow: dialogForm.value.dataWindow,
      sampleSize: '待识别',
      summaryTags: [dialogForm.value.studyType, '中医科研', '新建任务'],
      qualityAlerts: ['待接入数据后生成质量提醒'],
      focusQuestions,
      pendingDecisions: ['待系统识别数据字段并生成追问']
    },
    messages: [
      {
        id: uid('msg'),
        role: 'system',
        time: nowTime(),
        attachments: [],
        content: '已创建科研任务，等待载入数据与固定资料。'
      },
      {
        id: uid('msg'),
        role: 'assistant',
        time: nowTime(),
        attachments: [],
        content: `已收到任务目标：${dialogForm.value.outputRequirements || '请输出标准科研分析成果物'}。接下来会先执行数据接入、变量识别和研究设计检查。`
      }
    ],
    steps: [
      {
        id: uid('step'),
        title: '数据接入与脱敏校验',
        detail: '检查字段、样本去重和敏感信息遮蔽。',
        status: 'running',
        metrics: [{ label: '资料数', value: String(dialogFiles.value.length) }]
      },
      {
        id: uid('step'),
        title: '字段识别与变量映射',
        detail: '把原始字段映射到研究变量字典。',
        status: 'pending'
      },
      {
        id: uid('step'),
        title: '终点与协变量确认',
        detail: '根据研究设计确认终点阈值和入模变量。',
        status: 'pending',
        requiresInput: true,
        prompt: '请确认主要终点定义和关键协变量清单。'
      },
      {
        id: uid('step'),
        title: '统计建模与结果输出',
        detail: '执行模型并生成科研成果物。',
        status: 'pending'
      }
    ],
    artifacts: dialogFiles.value.length
      ? [
          {
            id: uid('artifact'),
            name: '固定资料清单.txt',
            type: 'text',
            editable: false,
            version: 1,
            updatedAt: nowLabel(),
            summary: '任务创建时上传的固定资料清单。',
            content: dialogFiles.value.map((item) => `- ${item.name}`).join('\n')
          }
        ]
      : []
  }

  workspaceRuns.value.unshift(newRun)
  currentRunId.value = newRun.id
  taskDialogVisible.value = false
  dialogFiles.value = []
  pageMode.value = 'workspace'
  ElMessage.success(dialogForm.value.taskKind === 'recurring' ? '已创建周期科研任务定义' : '已创建科研分析任务')
}

function appendMessage(run: RunItem, message: MessageItem) {
  run.messages.push(message)
  run.updatedAt = nowLabel()
}

function sendComposerMessage() {
  if (!currentRun.value || composerSendDisabled.value) {
    return
  }

  const run = currentRun.value
  const userMessage: MessageItem = {
    id: uid('msg'),
    role: 'user',
    time: nowTime(),
    attachments: clone(composerAttachments.value),
    content: composerText.value.trim() || '已补充资料，请继续分析。'
  }
  appendMessage(run, userMessage)

  const waitingStep = run.steps.find((item) => item.status === 'waiting_input')
  if (waitingStep) {
    waitingStep.status = 'success'
    waitingStep.detail = '已收到研究者确认，进入下一阶段执行。'
    waitingStep.metrics = [
      ...(waitingStep.metrics || []),
      { label: '补充时间', value: nowTime() }
    ]
    run.status = 'running'
    const nextStep = run.steps.find((item) => item.status === 'pending')
    if (nextStep) {
      nextStep.status = 'running'
    }
    run.research.pendingDecisions = ['已记录本轮补充说明']
    appendMessage(run, {
      id: uid('msg'),
      role: 'assistant',
      time: nowTime(),
      attachments: [],
      content: '已记录本轮补充说明。系统将按你确认的终点和缺失值策略继续执行标准化与建模步骤。'
    })
  } else {
    appendMessage(run, {
      id: uid('msg'),
      role: 'assistant',
      time: nowTime(),
      attachments: [],
      content: '已收到补充要求，本轮信息会并入当前研究上下文，并在后续步骤和成果物中体现。'
    })
  }

  composerText.value = ''
  composerAttachments.value = []
}

function advanceCurrentRun() {
  if (!currentRun.value) {
    return
  }

  const run = currentRun.value
  if (run.status === 'waiting_input') {
    const waitingStep = run.steps.find((item) => item.status === 'waiting_input')
    appendMessage(run, {
      id: uid('msg'),
      role: 'system',
      time: nowTime(),
      attachments: [],
      content: waitingStep?.prompt || '当前步骤等待用户补充，请在下方发送窗回答后继续。'
    })
    return
  }

  const runningStep = run.steps.find((item) => item.status === 'running')
  if (runningStep) {
    runningStep.status = 'success'
    runningStep.detail = `${runningStep.detail} 已完成并写入阶段结果。`
  }

  const nextStep = run.steps.find((item) => item.status === 'pending')
  if (!nextStep) {
    run.status = 'success'
    ensureFinalArtifacts(run)
    appendMessage(run, {
      id: uid('msg'),
      role: 'assistant',
      time: nowTime(),
      attachments: [],
      content: '科研分析流程已完成，右侧已生成统计表、代码、审计日志和论文式结果草稿。'
    })
    return
  }

  if (nextStep.requiresInput) {
    nextStep.status = 'waiting_input'
    run.status = 'waiting_input'
    appendMessage(run, {
      id: uid('msg'),
      role: 'system',
      time: nowTime(),
      attachments: [],
      content: nextStep.prompt || '当前步骤等待补充。'
    })
    return
  }

  nextStep.status = 'running'
  run.status = 'running'
  hydrateStepMetrics(nextStep)
  appendMessage(run, {
    id: uid('msg'),
    role: 'assistant',
    time: nowTime(),
    attachments: [],
    content: `已进入「${nextStep.title}」阶段，系统将自动刷新右侧步骤进度和成果物。`
  })

  if (nextStep.title.includes('统计建模')) {
    ensureAnalysisArtifacts(run)
  }
}

function hydrateStepMetrics(step: StepItem) {
  if (step.title.includes('字段识别')) {
    step.metrics = [
      { label: '变量识别', value: '132/156' },
      { label: '人工确认', value: '6 项' }
    ]
  }
  if (step.title.includes('统计建模')) {
    step.metrics = [
      { label: '模型', value: '2/4' },
      { label: '亚组', value: '1/3' }
    ]
  }
  if (step.title.includes('证候')) {
    step.metrics = [
      { label: '证候别名', value: '11 -> 4' },
      { label: '药味映射', value: '完成' }
    ]
  }
}

function ensureAnalysisArtifacts(run: RunItem) {
  const names = new Set(run.artifacts.map((item) => item.name))
  if (!names.has('统计结果总表.xlsx')) {
    run.artifacts.push({
      id: uid('artifact'),
      name: '统计结果总表.xlsx',
      type: 'excel',
      editable: true,
      version: 1,
      updatedAt: nowLabel(),
      summary: '基线表、回归结果和亚组分析结果。',
      content: '统计结果总表（原型）'
    })
  }
  if (!names.has('分析脚本与参数说明.txt')) {
    run.artifacts.push({
      id: uid('artifact'),
      name: '分析脚本与参数说明.txt',
      type: 'text',
      editable: false,
      version: 1,
      updatedAt: nowLabel(),
      summary: '记录模型、参数和可复现说明。',
      content: '分析脚本与参数说明\n\nmodel: logistic regression\nsensitivity: complete case vs MI'
    })
  }
}

function ensureFinalArtifacts(run: RunItem) {
  ensureAnalysisArtifacts(run)
  const names = new Set(run.artifacts.map((item) => item.name))
  if (!names.has('论文结果草稿.docx')) {
    run.artifacts.push({
      id: uid('artifact'),
      name: '论文结果草稿.docx',
      type: 'word',
      editable: true,
      version: 1,
      updatedAt: nowLabel(),
      summary: '论文式结果表述，包含主要结论、图表说明和局限性。',
      content: '论文结果草稿（原型）\n\n联合治疗组在调整混杂因素后仍显示更高的 PSQI 改善概率。'
    })
  }
  if (!names.has('审计日志.json')) {
    run.artifacts.push({
      id: uid('artifact'),
      name: '审计日志.json',
      type: 'json',
      editable: false,
      version: 1,
      updatedAt: nowLabel(),
      summary: '记录步骤、参数、补充说明和成果物版本。',
      content: '{\n  "task": "research-analysis",\n  "status": "success",\n  "version": 1\n}'
    })
  }
}

function openArtifact(artifact: ArtifactItem) {
  if (artifact.editable) {
    activeArtifactId.value = artifact.id
    artifactDraft.value = artifact.content
    pageMode.value = 'artifact_edit'
    return
  }
  previewArtifactId.value = artifact.id
  previewDialogVisible.value = true
}

function saveArtifactDraft() {
  if (!activeArtifact.value) {
    return
  }
  activeArtifact.value.content = artifactDraft.value
  activeArtifact.value.version += 1
  activeArtifact.value.updatedAt = nowLabel()
  ElMessage.success('成果物新版本已保存')
}

function closeEditorMode() {
  pageMode.value = 'workspace'
  activeArtifactId.value = ''
}

function removeAttachment(id: string) {
  composerAttachments.value = composerAttachments.value.filter((item) => item.id !== id)
}

function onFileChange(event: Event, kind: AttachmentKind) {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files || [])
  if (!files.length) {
    return
  }

  composerAttachments.value = [
    ...composerAttachments.value,
    ...files.map((file) => ({
      id: uid('upload'),
      kind,
      name: file.name,
      sizeLabel: formatFileSize(file.size)
    }))
  ]
  target.value = ''
}

function onDialogFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files || [])
  if (!files.length) {
    return
  }

  dialogFiles.value = [
    ...dialogFiles.value,
    ...files.map((file) => ({
      id: uid('dialog-file'),
      kind: 'file' as const,
      name: file.name,
      sizeLabel: formatFileSize(file.size)
    }))
  ]
  target.value = ''
}
</script>

<style scoped>
.tcm-research-page {
  min-height: 100vh;
  color: #2d261d;
  background:
    radial-gradient(circle at top left, rgba(173, 91, 46, 0.18), transparent 28%),
    linear-gradient(180deg, #f6efe2 0%, #efe4d3 100%);
}

.tcm-research-page.theme-dark {
  color: #ede4d4;
  background:
    radial-gradient(circle at top left, rgba(181, 112, 58, 0.22), transparent 26%),
    linear-gradient(180deg, #15120f 0%, #1e1814 100%);
}

.tcm-research-shell {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 100vh;
  padding: 20px;
}

.tcm-topbar,
.tcm-panel {
  border: 1px solid rgba(120, 84, 51, 0.16);
  border-radius: 24px;
  background: rgba(255, 250, 242, 0.86);
  box-shadow: 0 18px 42px rgba(77, 53, 30, 0.08);
  backdrop-filter: blur(14px);
}

.theme-dark .tcm-topbar,
.theme-dark .tcm-panel {
  border-color: rgba(224, 193, 150, 0.12);
  background: rgba(32, 25, 20, 0.88);
  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.32);
}

.tcm-topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 20px 22px;
}

.tcm-topbar-eyebrow {
  color: #9d6e43;
  font-size: 12px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.theme-dark .tcm-topbar-eyebrow {
  color: #d7af79;
}

.tcm-topbar-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
}

.tcm-topbar-title {
  margin: 0;
  font-family: 'STZhongsong', 'Songti SC', 'Noto Serif SC', serif;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.tcm-topbar-stage,
.tcm-entry-badge,
.tcm-chip,
.tcm-step-status,
.tcm-editor-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(184, 111, 66, 0.12);
  color: #8d532d;
  font-size: 12px;
  font-weight: 700;
}

.theme-dark .tcm-topbar-stage,
.theme-dark .tcm-entry-badge,
.theme-dark .tcm-chip,
.theme-dark .tcm-step-status,
.theme-dark .tcm-editor-chip {
  background: rgba(212, 156, 95, 0.16);
  color: #f2c489;
}

.tcm-topbar-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin-top: 12px;
  color: #6f6051;
  font-size: 13px;
}

.theme-dark .tcm-topbar-meta {
  color: #cdb9a0;
}

.tcm-topbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.tcm-theme-switch {
  display: inline-flex;
  gap: 6px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(133, 93, 53, 0.08);
}

.theme-dark .tcm-theme-switch {
  background: rgba(255, 234, 208, 0.08);
}

.tcm-theme-button {
  border: none;
  border-radius: 999px;
  padding: 8px 12px;
  color: inherit;
  background: transparent;
  cursor: pointer;
}

.tcm-theme-button.active {
  background: rgba(173, 91, 46, 0.16);
  color: #8c4e28;
}

.theme-dark .tcm-theme-button.active {
  background: rgba(220, 162, 98, 0.18);
  color: #ffd5a1;
}

.tcm-layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr) 380px;
  gap: 18px;
  min-height: calc(100vh - 130px);
}

.tcm-left-column,
.tcm-right-column {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.tcm-center-column {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 18px;
}

.tcm-panel {
  min-height: 0;
  padding: 18px;
}

.tcm-panel-head,
.tcm-center-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.tcm-panel-title {
  font-size: 16px;
  font-weight: 700;
}

.tcm-panel-subtitle {
  margin-top: 4px;
  color: #81705c;
  font-size: 12px;
  line-height: 1.5;
}

.theme-dark .tcm-panel-subtitle {
  color: #baa891;
}

.tcm-center-head-meta {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  color: #8a5c37;
  font-size: 12px;
}

.theme-dark .tcm-center-head-meta {
  color: #d2b186;
}

.tcm-function-panel,
.tcm-history-panel,
.tcm-steps-panel,
.tcm-artifacts-panel {
  overflow: hidden;
}

.tcm-function-panel {
  flex: 0 0 44%;
}

.tcm-history-panel {
  flex: 1 1 auto;
}

.tcm-agent-groups,
.tcm-history-list,
.tcm-step-list,
.tcm-artifact-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tcm-agent-group,
.tcm-history-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tcm-agent-name,
.tcm-history-group-title,
.tcm-briefing-title,
.tcm-project-kicker,
.tcm-briefing-list-title {
  color: #9a6137;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.theme-dark .tcm-agent-name,
.theme-dark .tcm-history-group-title,
.theme-dark .tcm-briefing-title,
.theme-dark .tcm-project-kicker,
.theme-dark .tcm-briefing-list-title {
  color: #d9ac78;
}

.tcm-entry-card,
.tcm-history-item,
.tcm-side-action {
  width: 100%;
  border: 1px solid rgba(130, 92, 56, 0.12);
  border-radius: 18px;
  padding: 14px;
  color: inherit;
  background: rgba(255, 255, 255, 0.55);
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.theme-dark .tcm-entry-card,
.theme-dark .tcm-history-item,
.theme-dark .tcm-side-action {
  border-color: rgba(238, 204, 164, 0.1);
  background: rgba(255, 255, 255, 0.03);
}

.tcm-entry-card:hover,
.tcm-history-item:hover,
.tcm-side-action:hover {
  transform: translateY(-1px);
  border-color: rgba(173, 91, 46, 0.3);
  box-shadow: 0 12px 26px rgba(97, 61, 32, 0.08);
}

.tcm-history-item.active {
  border-color: rgba(173, 91, 46, 0.44);
  background: rgba(184, 111, 66, 0.12);
}

.theme-dark .tcm-history-item.active {
  background: rgba(220, 162, 98, 0.12);
}

.tcm-entry-name-row,
.tcm-history-main,
.tcm-step-title-row,
.tcm-editor-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.tcm-entry-name,
.tcm-history-title,
.tcm-step-title,
.tcm-artifact-title {
  font-size: 14px;
  font-weight: 700;
}

.tcm-entry-summary,
.tcm-entry-kinds,
.tcm-history-sub,
.tcm-step-detail,
.tcm-artifact-summary,
.tcm-artifact-meta {
  margin-top: 6px;
  color: #7c6a56;
  font-size: 12px;
  line-height: 1.6;
}

.theme-dark .tcm-entry-summary,
.theme-dark .tcm-entry-kinds,
.theme-dark .tcm-history-sub,
.theme-dark .tcm-step-detail,
.theme-dark .tcm-artifact-summary,
.theme-dark .tcm-artifact-meta {
  color: #b9a58c;
}

.tcm-history-actions,
.tcm-artifact-actions {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  color: #9b6940;
  font-size: 12px;
}

.theme-dark .tcm-history-actions,
.theme-dark .tcm-artifact-actions {
  color: #d4ad7c;
}

.tcm-recurring-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tcm-run-history {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 10px 6px;
}

.tcm-run-history-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #7f6b56;
  font-size: 12px;
}

.theme-dark .tcm-run-history-item {
  color: #baa489;
}

.tcm-center-stage {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

.tcm-project-overview {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.tcm-project-card,
.tcm-briefing-card {
  border: 1px solid rgba(140, 104, 68, 0.12);
  border-radius: 22px;
  padding: 18px;
  background:
    linear-gradient(135deg, rgba(210, 156, 98, 0.16), rgba(255, 255, 255, 0.38)),
    rgba(255, 255, 255, 0.56);
}

.theme-dark .tcm-project-card,
.theme-dark .tcm-briefing-card {
  border-color: rgba(239, 212, 179, 0.08);
  background:
    linear-gradient(135deg, rgba(212, 156, 95, 0.14), rgba(255, 255, 255, 0.03)),
    rgba(255, 255, 255, 0.02);
}

.tcm-project-card {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(300px, 0.95fr);
  gap: 18px;
}

.tcm-project-name {
  margin: 6px 0 8px;
  font-family: 'STZhongsong', 'Songti SC', 'Noto Serif SC', serif;
  font-size: 24px;
  line-height: 1.35;
}

.tcm-project-summary {
  color: #6f5f4d;
  line-height: 1.7;
}

.theme-dark .tcm-project-summary {
  color: #cfbba0;
}

.tcm-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.tcm-chip.neutral {
  background: rgba(111, 91, 66, 0.08);
  color: inherit;
}

.tcm-chip.warning {
  background: rgba(199, 117, 52, 0.15);
}

.tcm-project-grid,
.tcm-briefing-grid {
  display: grid;
  gap: 12px;
}

.tcm-project-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.tcm-briefing-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.tcm-key-metric {
  border-radius: 18px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.46);
}

.theme-dark .tcm-key-metric {
  background: rgba(255, 255, 255, 0.04);
}

.tcm-key-metric .label {
  display: block;
  color: #7b6c59;
  font-size: 12px;
}

.theme-dark .tcm-key-metric .label {
  color: #bda990;
}

.tcm-key-metric strong {
  display: block;
  margin-top: 6px;
  font-size: 15px;
  line-height: 1.5;
}

.tcm-info-list,
.tcm-side-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tcm-info-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 10px;
  border-bottom: 1px dashed rgba(133, 93, 53, 0.18);
  font-size: 13px;
}

.tcm-info-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.tcm-info-row span {
  color: #7c6b57;
}

.theme-dark .tcm-info-row span {
  color: #baa68d;
}

.tcm-briefing-list {
  margin: 10px 0 0;
  padding-left: 18px;
  line-height: 1.7;
}

.tcm-thread {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 14px;
  min-height: 260px;
  overflow: auto;
  padding-right: 4px;
}

.tcm-message-row {
  display: flex;
  gap: 12px;
}

.tcm-message-row.is-user {
  justify-content: flex-end;
}

.tcm-user-bubble,
.tcm-answer-card {
  max-width: min(88%, 760px);
  border-radius: 20px;
  padding: 14px;
}

.tcm-user-bubble {
  border: 1px solid rgba(173, 91, 46, 0.16);
  background: rgba(199, 126, 75, 0.12);
}

.tcm-answer-card.assistant {
  border: 1px solid rgba(41, 101, 86, 0.14);
  background: rgba(100, 155, 136, 0.08);
}

.tcm-answer-card.system {
  border: 1px solid rgba(176, 123, 60, 0.16);
  background: rgba(214, 171, 115, 0.1);
}

.theme-dark .tcm-user-bubble {
  background: rgba(184, 111, 66, 0.14);
}

.theme-dark .tcm-answer-card.assistant {
  background: rgba(59, 127, 111, 0.14);
}

.theme-dark .tcm-answer-card.system {
  background: rgba(188, 143, 76, 0.12);
}

.tcm-avatar {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
}

.tcm-avatar.assistant {
  background: rgba(64, 125, 110, 0.14);
  color: #2e7563;
}

.tcm-avatar.system {
  background: rgba(184, 120, 60, 0.14);
  color: #9c6128;
}

.theme-dark .tcm-avatar.assistant {
  color: #9ed7c9;
}

.theme-dark .tcm-avatar.system {
  color: #e6bc89;
}

.tcm-message-content {
  margin-top: 8px;
  line-height: 1.75;
}

.tcm-attachments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.tcm-attachment-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.52);
  font-size: 12px;
}

.theme-dark .tcm-attachment-chip {
  background: rgba(255, 255, 255, 0.06);
}

.tcm-composer-wrap {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid rgba(138, 98, 60, 0.16);
}

.tcm-hidden-input {
  display: none;
}

.tcm-step-item,
.tcm-artifact-item {
  border: 1px solid rgba(130, 92, 56, 0.12);
  border-radius: 20px;
  padding: 14px;
  background: rgba(255, 255, 255, 0.5);
}

.theme-dark .tcm-step-item,
.theme-dark .tcm-artifact-item {
  border-color: rgba(238, 204, 164, 0.1);
  background: rgba(255, 255, 255, 0.03);
}

.tcm-step-item {
  display: flex;
  gap: 12px;
}

.tcm-step-item.is-running {
  border-color: rgba(45, 125, 103, 0.24);
}

.tcm-step-item.is-waiting_input {
  border-color: rgba(184, 120, 60, 0.3);
}

.tcm-step-index {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  background: rgba(173, 91, 46, 0.12);
  color: #8d532d;
  font-weight: 700;
}

.theme-dark .tcm-step-index {
  color: #f2c489;
}

.tcm-step-main,
.tcm-artifact-main {
  min-width: 0;
}

.tcm-step-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.tcm-step-metric {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(132, 106, 76, 0.08);
  font-size: 12px;
}

.theme-dark .tcm-step-metric {
  background: rgba(255, 255, 255, 0.05);
}

.tcm-artifact-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.tcm-editor-stage {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 14px;
}

.tcm-editor-actions {
  display: flex;
  gap: 10px;
}

.tcm-empty-state,
.tcm-empty-copy {
  display: grid;
  place-items: center;
  min-height: 180px;
  border: 1px dashed rgba(146, 106, 68, 0.22);
  border-radius: 20px;
  color: #8a765f;
  font-size: 13px;
  text-align: center;
  padding: 20px;
}

.theme-dark .tcm-empty-state,
.theme-dark .tcm-empty-copy {
  color: #b7a38a;
}

.tcm-dialog-grid {
  display: grid;
  gap: 12px;
}

.tcm-dialog-grid.double {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.tcm-dialog-files,
.tcm-dialog-file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tcm-dialog-file-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(179, 117, 67, 0.12);
  color: #8d532d;
  font-size: 12px;
}

@media (max-width: 1320px) {
  .tcm-layout {
    grid-template-columns: 280px minmax(0, 1fr) 340px;
  }

  .tcm-project-card {
    grid-template-columns: 1fr;
  }

  .tcm-briefing-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 1080px) {
  .tcm-layout {
    grid-template-columns: 1fr;
  }

  .tcm-left-column,
  .tcm-right-column {
    order: 2;
  }

  .tcm-center-column {
    order: 1;
  }

  .tcm-function-panel {
    flex: 1 1 auto;
  }
}

@media (max-width: 720px) {
  .tcm-research-shell {
    padding: 12px;
  }

  .tcm-topbar {
    flex-direction: column;
  }

  .tcm-topbar-title {
    font-size: 24px;
  }

  .tcm-dialog-grid.double,
  .tcm-project-grid {
    grid-template-columns: 1fr;
  }

  .tcm-user-bubble,
  .tcm-answer-card {
    max-width: 100%;
  }
}
</style>
