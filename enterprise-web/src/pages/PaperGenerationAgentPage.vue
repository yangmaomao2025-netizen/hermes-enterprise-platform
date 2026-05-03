<template>
  <div class="paper-agent-page">
    <div class="paper-agent-shell">
      <header class="paper-agent-topbar panel light">
        <div class="paper-agent-topbar-main">
          <div class="paper-agent-eyebrow">智能体工作台 / 智能论文生成智能体</div>
          <h1>智能论文生成智能体</h1>
        </div>

        <div class="paper-agent-topbar-actions">
          <el-button plain @click="router.push('/webchat/research-agents')">
            <el-icon><ArrowLeft /></el-icon>
            返回导航首页
          </el-button>
          <el-button @click="resetWorkspace">
            <el-icon><RefreshRight /></el-icon>
            恢复默认
          </el-button>
        </div>
      </header>

      <ResearchAgentNavStrip active-key="paper-generation" />

      <section class="paper-agent-layout">
        <aside class="panel light paper-agent-sidebar">
          <div class="paper-agent-sidebar-head">
            <div>
              <div class="paper-agent-section-eyebrow">操作流程</div>
              <h2>论文生成任务</h2>
            </div>
          </div>

          <section class="paper-agent-intake-card">
            <div class="paper-agent-step-label">第一步：输入研究课题与数据文件</div>
            <div class="paper-agent-intake-block">
              <div class="paper-agent-block-title">研究课题</div>
              <el-input
                v-model="researchTitle"
                type="textarea"
                :rows="4"
                resize="none"
                placeholder="请输入研究课题"
              />
              <div class="paper-agent-topic-note">
                默认题目来自你提供的模板课题，可直接修改为新的病种、证型或研究对象。
              </div>
            </div>

            <div class="paper-agent-intake-block">
              <div class="paper-agent-block-title">上传数据文件</div>
              <div class="paper-agent-topic-note">
                支持一次上传多个 Excel、CSV、Word 方案说明或数据字典文件，单个文件不超过 50 MB。
              </div>
              <div class="paper-agent-upload-actions">
                <el-button type="primary" plain @click="fileInputRef?.click()">
                  <el-icon><UploadFilled /></el-icon>
                  选择文件
                </el-button>
                <el-button :disabled="!uploadedFiles.length" @click="clearUploads">清空文件</el-button>
              </div>

              <input
                ref="fileInputRef"
                type="file"
                multiple
                class="paper-agent-hidden-input"
                @change="onFileChange"
              />

              <div v-if="uploadedFiles.length" class="paper-agent-upload-list">
                <div v-for="item in uploadedFiles" :key="item.id" class="paper-agent-upload-item">
                  <div class="paper-agent-upload-item-main">
                    <strong>{{ item.name }}</strong>
                    <span>{{ item.sizeLabel }}</span>
                  </div>
                  <button type="button" class="paper-agent-upload-remove" @click="removeUpload(item.id)">
                    <el-icon><Delete /></el-icon>
                  </button>
                </div>
              </div>
              <div v-else class="paper-agent-empty-copy">还没有上传数据文件。</div>
            </div>

            <div class="paper-agent-intake-block">
              <div class="paper-agent-block-title">生成统计分析方法和图表规划</div>
              <el-button
                type="primary"
                class="paper-agent-run-button"
                :loading="planLoading"
                @click="runPlanAnalysis"
              >
                统计分析方法和图表规划
              </el-button>
              <div class="paper-agent-task-note">
                {{ planStatusMessage }}
              </div>
            </div>
          </section>

          <section class="paper-agent-run-card">
            <div class="paper-agent-step-label">第二步：智能论文生成</div>
            <div v-if="planGenerated" class="paper-agent-insert-block">
              <div class="paper-agent-block-title">待插入图表与统计表</div>
              <div class="paper-agent-insert-grid">
                <div class="paper-agent-insert-summary">
                  <div class="paper-agent-insert-summary-top">
                    <strong>图表 {{ selectedCharts.length }} 张</strong>
                    <el-button text size="small" @click="planWorkspaceTab = 'figure'">核对图表</el-button>
                  </div>
                  <div v-if="selectedCharts.length" class="paper-agent-chip-row soft">
                    <span
                      v-for="item in selectedCharts"
                      :key="`selected-chart-${item.key}`"
                      class="paper-agent-chip soft"
                    >
                      {{ item.code }} {{ item.name }}
                    </span>
                  </div>
                  <div v-else class="paper-agent-empty-copy">
                    当前还没有选中待插入图表，请在右侧“图表核对”里统一勾选。
                  </div>
                </div>

                <div class="paper-agent-insert-summary">
                  <div class="paper-agent-insert-summary-top">
                    <strong>统计表 {{ selectedTables.length }} 张</strong>
                    <el-button text size="small" @click="planWorkspaceTab = 'table'">核对统计表</el-button>
                  </div>
                  <div v-if="selectedTables.length" class="paper-agent-chip-row soft">
                    <span
                      v-for="item in selectedTables"
                      :key="`selected-table-${item.key}`"
                      class="paper-agent-chip soft"
                    >
                      {{ item.code }} {{ item.name }}
                    </span>
                  </div>
                  <div v-else class="paper-agent-empty-copy">
                    当前还没有选中待插入统计表，请在右侧“统计表核对”里统一勾选。
                  </div>
                </div>
              </div>
            </div>
            <el-button
              type="primary"
              class="paper-agent-run-button"
              :loading="paperLoading"
              :disabled="!planGenerated"
              @click="runPaperGeneration"
            >
              智能论文生成
            </el-button>
            <div class="paper-agent-task-note">
              {{ paperStatusMessage }}
            </div>
          </section>

          <section class="paper-agent-status-card">
            <div class="paper-agent-block-title">当前任务摘要</div>
            <div class="paper-agent-summary-copy">{{ taskSummary }}</div>
            <div class="paper-agent-chip-row">
              <span v-for="chip in summaryChips" :key="chip" class="paper-agent-chip">{{ chip }}</span>
            </div>
          </section>

          <section class="paper-agent-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              :loading="historyLoading"
              empty-text="暂无历史任务。"
              @open="openHistoryTaskById($event.taskId)"
              @delete-task="removeHistoryTaskById($event.taskId)"
            />
          </section>

          <section class="paper-agent-template-card">
            <div class="paper-agent-block-title">模板对齐依据</div>
            <div class="paper-agent-template-list">
              <article v-for="item in templateReferences" :key="item.name" class="paper-agent-template-item">
                <strong>{{ item.name }}</strong>
                <p>{{ item.note }}</p>
              </article>
            </div>
          </section>
        </aside>

        <main class="panel light paper-agent-results-panel">
          <div class="paper-agent-results-head">
            <div>
              <div class="paper-agent-section-eyebrow">输出成果</div>
              <h2>{{ currentResultStage === 'paper' ? '智能论文生成结果' : '统计分析方法和图表规划' }}</h2>
            </div>
            <div class="paper-agent-results-actions">
              <template v-if="currentResultStage === 'paper'">
                <el-button :disabled="!paperGenerated" @click="downloadCurrentDraft">
                  <el-icon><Download /></el-icon>
                  下载当前稿件
                </el-button>
              </template>
              <template v-else>
                <el-button :disabled="!planGenerated" @click="copyPlanText">
                  <el-icon><CopyDocument /></el-icon>
                  复制方案
                </el-button>
                <el-button :disabled="!planGenerated" @click="downloadPlanDoc">
                  <el-icon><Download /></el-icon>
                  下载方案
                </el-button>
              </template>
            </div>
          </div>

          <section v-if="planLoading || paperLoading" class="paper-agent-pending-card">
            <div class="paper-agent-section-eyebrow">任务执行中</div>
            <h3>{{ planLoading ? '正在生成统计分析方法和图表规划' : '正在生成论文初稿' }}</h3>
            <p>{{ planLoading ? planStatusMessage : paperStatusMessage }}</p>
          </section>

          <section v-else-if="!planGenerated" class="paper-agent-pending-card">
            <div class="paper-agent-section-eyebrow">等待执行</div>
            <h3>先完成统计分析方法和图表规划</h3>
            <p>请先输入研究课题并上传数据文件，再点击“统计分析方法和图表规划”，系统会先生成统计规划结果。</p>
          </section>

          <template v-else-if="currentResultStage === 'plan' || !paperGenerated">
            <section class="paper-agent-plan-overview">
              <section class="paper-agent-plan-summary-card">
                <div class="paper-agent-advice-kicker">题目适配性建议</div>
                <div class="paper-agent-plan-summary-body">
                  <h3>{{ adaptedTitle }}</h3>
                  <p class="paper-agent-plan-summary-note">{{ titleSuggestion }}</p>
                </div>
                <div class="paper-agent-plan-summary-footer">
                  <div class="paper-agent-plan-summary-methods">
                    <span class="paper-agent-plan-summary-method-label">统计方法</span>
                    <div v-if="selectedMethods.length" class="paper-agent-chip-row paper-agent-chip-row-compact">
                      <span
                        v-for="item in selectedMethods"
                        :key="`selected-method-${item.key}`"
                        class="paper-agent-chip paper-agent-chip-method"
                      >
                        {{ item.name }}
                      </span>
                    </div>
                    <div v-else class="paper-agent-empty-copy">
                      当前还没有纳入统计方法，请到“规划预览”中勾选需要的方法。
                    </div>
                  </div>
                </div>
              </section>

            </section>

            <el-tabs v-model="planWorkspaceTab" class="paper-agent-plan-tabs">
              <el-tab-pane label="图表核对" name="figure">
                <section class="paper-agent-report-section">
                  <div class="paper-agent-plan-style-head">
                    <div>
                      <div class="paper-agent-section-title">推荐图表</div>
                      <div class="paper-agent-pick-head compact">
                        <p>这里统一按论文插图版预览，可在中文和英文图注之间切换，并支持点击放大核对细节。</p>
                        <span class="paper-agent-inline-tag">{{ selectedCharts.length }}/{{ allChartLibrary.length }} 已选</span>
                      </div>
                    </div>
                    <div class="paper-agent-style-stack">
                      <div class="paper-agent-style-row">
                        <span class="paper-agent-style-label">图注语言</span>
                        <el-radio-group v-model="chartPreviewStyle" class="paper-agent-style-switch">
                          <el-radio-button label="cn">中文</el-radio-button>
                          <el-radio-button label="sci">英文</el-radio-button>
                        </el-radio-group>
                      </div>
                    </div>
                  </div>
                  <section class="paper-agent-custom-chart-card">
                    <div class="paper-agent-custom-chart-head">
                      <div>
                        <div class="paper-agent-section-title paper-agent-section-title-compact">新增自定义图表</div>
                        <p>除推荐图表外，可按统计方法、图表类型和分析维度新增图表，并用自然语言补充你的图形需求。</p>
                      </div>
                    </div>
                    <div class="paper-agent-custom-chart-grid">
                      <div class="paper-agent-custom-chart-field">
                        <span class="paper-agent-style-label">统计方法</span>
                        <el-select v-model="customChartDraft.methodKey" placeholder="选择统计方法">
                          <el-option
                            v-for="item in methodLibrary"
                            :key="item.key"
                            :label="item.name"
                            :value="item.key"
                          />
                        </el-select>
                      </div>
                      <div class="paper-agent-custom-chart-field">
                        <span class="paper-agent-style-label">图表类型</span>
                        <el-select v-model="customChartDraft.chartType" placeholder="选择图表类型">
                          <el-option
                            v-for="item in customChartTypeOptions"
                            :key="item.value"
                            :label="item.label"
                            :value="item.value"
                          />
                        </el-select>
                      </div>
                      <div class="paper-agent-custom-chart-field">
                        <span class="paper-agent-style-label">图表维度</span>
                        <el-select v-model="customChartDraft.dimensionKey" placeholder="选择图表维度">
                          <el-option
                            v-for="item in customChartDimensionOptions"
                            :key="item.value"
                            :label="`${item.label}（${item.statusLabel}）`"
                            :value="item.value"
                          />
                        </el-select>
                      </div>
                    </div>
                    <div class="paper-agent-custom-chart-field">
                      <span class="paper-agent-style-label">维度补充说明</span>
                      <el-input
                        v-model="customChartDraft.dimensionLabel"
                        placeholder="可补充具体字段名或维度表达，如：年龄分层、EASI评分、费用区间。"
                      />
                    </div>
                    <div class="paper-agent-custom-chart-field">
                      <span class="paper-agent-style-label">自然语言描述</span>
                      <el-input
                        v-model="customChartDraft.requestNote"
                        type="textarea"
                        :rows="3"
                        resize="none"
                        placeholder="例如：按年龄分层展示不同证候人数，优先显示前5组；或展示EASI评分的分布情况。"
                      />
                    </div>
                    <div class="paper-agent-custom-chart-actions">
                      <el-button
                        type="primary"
                        :loading="customChartSubmitting"
                        :disabled="!planGenerated"
                        @click="createCustomChart"
                      >
                        新增自定义图表
                      </el-button>
                    </div>
                  </section>
                  <div class="paper-agent-figure-review-list">
                    <article
                      v-for="item in chartReviewItems"
                      :key="item.key"
                      class="paper-agent-figure-review-card"
                      :class="{ selected: selectedChartKeys.includes(item.key), recommended: item.recommended }"
                      @click="toggleChart(item.key)"
                    >
                      <div class="paper-agent-figure-review-head">
                        <div class="paper-agent-compact-main">
                          <div class="paper-agent-compact-title-row">
                            <span class="paper-agent-pick-badge">{{ item.code }}</span>
                            <h3>{{ item.name }}</h3>
                          </div>
                          <p>{{ item.purpose }}</p>
                          <div class="paper-agent-pick-fit">核心变量：{{ item.coreVariables }}</div>
                        </div>
                        <div class="paper-agent-compact-side">
                          <span class="paper-agent-pick-state">{{ selectedChartKeys.includes(item.key) ? '已纳入' : '待选择' }}</span>
                        </div>
                      </div>

                      <div class="paper-agent-figure-review-meta">
                        <article class="paper-agent-figure-review-meta-item">
                          <strong>{{ chartPreviewStyle === 'sci' ? 'Statistical method' : '统计方法介绍' }}</strong>
                          <p>{{ buildChartMethodIntro(item) }}</p>
                        </article>
                        <article class="paper-agent-figure-review-meta-item">
                          <strong>{{ chartPreviewStyle === 'sci' ? 'Why recommended' : '推荐理由' }}</strong>
                          <p>{{ buildChartRecommendationReason(item) }}</p>
                        </article>
                      </div>

                      <div class="paper-agent-chart-scope-panel" @click.stop>
                        <div class="paper-agent-chart-scope-head">
                          <strong>{{ chartPreviewStyle === 'sci' ? 'Data scope' : '图表生成数据口径' }}</strong>
                          <span v-if="item.preview?.lastRegeneratedAt" class="paper-agent-chart-scope-time">
                            {{ chartPreviewStyle === 'sci' ? `Last regenerated: ${item.preview.lastRegeneratedAt}` : `最近重生成：${item.preview.lastRegeneratedAt}` }}
                          </span>
                        </div>
                        <div class="paper-agent-chart-scope-current">
                          <span class="paper-agent-chart-scope-current-label">{{ chartPreviewStyle === 'sci' ? 'Current scope' : '当前口径' }}</span>
                          <p>{{ displayChartCurrentDataScope(item) }}</p>
                        </div>
                        <el-input
                          :model-value="chartDataScopeDrafts[item.key] || ''"
                          type="textarea"
                          :rows="3"
                          resize="none"
                          class="paper-agent-chart-scope-input"
                          :placeholder="chartPreviewStyle === 'sci' ? 'Edit the scope and regenerate this figure.' : '在此修改口径，如：显示前8位、仅统计有证候记录。'"
                          @update:model-value="updateChartDataScopeDraft(item.key, String($event ?? ''))"
                        />
                        <div class="paper-agent-chart-scope-actions">
                          <el-button
                            size="small"
                            :disabled="isChartRegenerationUnavailable(item)"
                            :loading="Boolean(chartRegeneratingMap[item.key])"
                            @click.stop="regenerateChartPreview(item)"
                          >
                            {{ chartPreviewStyle === 'sci' ? 'Regenerate figure' : '重新生成图表' }}
                          </el-button>
                        </div>
                        <div v-if="resolveChartAvailabilityMessage(item)" class="paper-agent-chart-regeneration-error">
                          {{ resolveChartAvailabilityMessage(item) }}
                        </div>
                        <div v-if="item.preview?.regenerationError" class="paper-agent-chart-regeneration-error">
                          {{ item.preview.regenerationError }}
                        </div>
                      </div>

                      <div class="paper-agent-figure-review-preview">
                        <div
                          class="paper-agent-chart-preview-canvas embedded"
                          :class="{ 'paper-layout': true, sci: chartPreviewStyle === 'sci' }"
                          @click.stop="openChartPreviewDialog(item)"
                        >
                          <template v-if="resolveChartPreviewImage(item.preview)">
                            <img
                              :src="resolveChartPreviewImage(item.preview)"
                              :alt="`${item.code}${item.name}`"
                              class="paper-agent-chart-preview-image"
                            />
                            <div class="paper-agent-chart-preview-zoom-hint">点击放大</div>
                            <div class="paper-agent-figure-paper-caption">
                              <strong>{{ buildChartPreviewCaption(item.code, item.name) }}</strong>
                              <p>{{ buildChartPreviewLegend(item.preview?.description || item.purpose, item.preview?.dataScopeNote) }}</p>
                            </div>
                          </template>
                          <div v-else class="paper-agent-chart-preview-empty compact">
                            <strong>暂未生成真实图</strong>
                            <span>{{ resolveChartPreviewEmptyMessage(item) }}</span>
                          </div>
                        </div>
                        <div class="paper-agent-figure-review-copy">
                          <strong>{{ chartPreviewStyle === 'sci' ? 'Figure note' : '图表文字说明' }}</strong>
                          <p>{{ buildChartNarrative(item) }}</p>
                          <div v-if="item.preview?.footnotes?.length" class="paper-agent-chart-footnotes">
                            <span v-for="note in item.preview.footnotes" :key="note">{{ formatChartFootnote(note) }}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  </div>
                </section>
              </el-tab-pane>

              <el-tab-pane label="统计表核对" name="table">
                <section class="paper-agent-report-section">
                  <div class="paper-agent-plan-style-head">
                    <div>
                      <div class="paper-agent-section-title">推荐统计表</div>
                      <div class="paper-agent-pick-head compact">
                        <p>这里统一核对真实统计表内容、数据口径和正文插入状态。</p>
                        <span class="paper-agent-inline-tag">{{ selectedTables.length }}/{{ displayTableLibrary.length }} 已选</span>
                      </div>
                    </div>
                  </div>
                  <div class="paper-agent-figure-review-list">
                    <article
                      v-for="item in tableReviewItems"
                      :key="item.key"
                      class="paper-agent-figure-review-card"
                      :class="{ selected: selectedTableKeys.includes(item.key), recommended: item.recommended }"
                    >
                      <div class="paper-agent-figure-review-head">
                        <div class="paper-agent-compact-main">
                          <div class="paper-agent-compact-title-row">
                            <span class="paper-agent-pick-badge">{{ item.code }}</span>
                            <h3>{{ item.name }}</h3>
                          </div>
                          <p>{{ item.content }}</p>
                        </div>
                        <div class="paper-agent-compact-side">
                          <el-button size="small" @click="toggleTable(item.key)">
                            {{ selectedTableKeys.includes(item.key) ? '不插入正文' : '插入正文' }}
                          </el-button>
                        </div>
                      </div>

                      <div class="paper-agent-figure-review-meta">
                        <article class="paper-agent-figure-review-meta-item">
                          <strong>推荐说明</strong>
                          <p>{{ buildTableMethodIntro(item) }}</p>
                        </article>
                        <article class="paper-agent-figure-review-meta-item">
                          <strong>推荐理由</strong>
                          <p>{{ buildTableRecommendationReason(item) }}</p>
                        </article>
                      </div>

                      <div class="paper-agent-chart-scope-panel">
                        <div class="paper-agent-chart-scope-head">
                          <strong>统计表数据口径</strong>
                          <span v-if="item.preview?.lastRegeneratedAt" class="paper-agent-chart-scope-time">
                            最近重生成：{{ item.preview.lastRegeneratedAt }}
                          </span>
                        </div>
                        <div class="paper-agent-chart-scope-current">
                          <span class="paper-agent-chart-scope-current-label">当前口径</span>
                          <p>{{ resolveTableCurrentDataScope(item) }}</p>
                        </div>
                        <el-input
                          :model-value="tableDataScopeDrafts[item.key] || ''"
                          type="textarea"
                          :rows="3"
                          resize="none"
                          class="paper-agent-chart-scope-input"
                          placeholder="在此修改统计表口径，如：显示前5条、仅保留高频药物。"
                          @update:model-value="updateTableDataScopeDraft(item.key, String($event ?? ''))"
                        />
                        <div class="paper-agent-chart-scope-actions">
                          <el-button
                            size="small"
                            :loading="Boolean(tableRegeneratingMap[item.key])"
                            @click="regenerateTablePreview(item)"
                          >
                            重新生成统计表
                          </el-button>
                        </div>
                        <div v-if="item.preview?.regenerationError" class="paper-agent-chart-regeneration-error">
                          {{ item.preview.regenerationError }}
                        </div>
                      </div>

                      <div class="paper-agent-table-preview-panel">
                        <div v-if="item.preview?.rows?.length" class="paper-agent-table-preview-shell">
                          <table class="paper-agent-table-preview-table">
                            <thead>
                              <tr>
                                <th v-for="column in item.preview.columns" :key="`${item.key}-${column}`">{{ column }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="(row, rowIndex) in item.preview.rows" :key="`${item.key}-${rowIndex}`">
                                <td v-for="(cell, cellIndex) in row.cells" :key="`${item.key}-${rowIndex}-${cellIndex}`">{{ cell }}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                        <div v-else class="paper-agent-chart-preview-empty compact">
                          <strong>暂未生成真实统计表</strong>
                          <span>该表当前只有推荐信息，还没有对应的真实统计表输出。</span>
                        </div>
                        <div class="paper-agent-figure-review-copy">
                          <strong>统计表说明</strong>
                          <p>{{ buildTableNarrative(item) }}</p>
                          <div v-if="item.preview?.footnotes?.length" class="paper-agent-chart-footnotes">
                            <span v-for="note in item.preview.footnotes" :key="note">{{ note }}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  </div>
                </section>
              </el-tab-pane>

              <el-tab-pane label="规划预览" name="preview">
                <section class="paper-agent-output-section">
                  <div class="paper-agent-section-title">规划方案预览</div>
                  <article v-for="section in planSections" :key="section.title" class="paper-agent-plan-section">
                    <h3>{{ section.title }}</h3>
                    <p v-for="paragraph in section.paragraphs" :key="`${section.title}-${paragraph}`">{{ paragraph }}</p>
                  </article>
                </section>
              </el-tab-pane>
            </el-tabs>
          </template>

          <template v-else>
            <div class="paper-agent-results-shell">
            <div class="paper-agent-results-side-tools">
              <div class="paper-agent-draft-switch paper-agent-draft-switch-inline">
                <el-radio-group v-model="activeDraftTab">
                  <el-radio-button label="cn">中文稿</el-radio-button>
                  <el-radio-button label="sci">英文稿</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <el-tabs v-model="paperResultView" class="paper-agent-results-tabs">
              <el-tab-pane label="正文预览" name="word">
                <div class="paper-agent-word-document">
                  <div class="paper-agent-word-document-title">{{ draftDocumentLabel }}</div>
                  <div class="paper-agent-word-document-meta">研究课题：{{ researchTitle.trim() || defaultResearchTitle }}</div>
                  <div class="paper-agent-word-document-meta">生成时间：{{ lastGeneratedAt }}</div>
                  <p class="paper-agent-word-document-name">{{ draftPreviewTitle }}</p>

                <div class="paper-agent-word-preview">
                  <article v-for="section in displayedDraftSections" :key="`${activeDraftTab}-${section.title}`" class="paper-agent-word-section">
                    <h3>{{ section.title }}</h3>
                    <template v-for="paragraph in section.paragraphs" :key="`${section.title}-${paragraph}`">
                      <p>{{ paragraph }}</p>
                      <div
                        v-if="isDraftResultsSection(section.title) && draftPreviewTableGroups[figureSlotKey(paragraph)]?.length"
                        class="paper-agent-word-table-list"
                      >
                        <section
                          v-for="item in draftPreviewTableGroups[figureSlotKey(paragraph)]"
                          :key="`${activeDraftTab}-${figureSlotKey(paragraph)}-${item.tableKey}`"
                          class="paper-agent-word-table"
                        >
                          <div class="paper-agent-word-table-caption">
                            <strong>{{ buildDraftTableCaption(item) }}</strong>
                            <span>{{ buildDraftTableLegend(item) }}</span>
                          </div>
                          <div class="paper-agent-word-table-shell">
                            <table class="paper-agent-word-table-preview">
                              <thead>
                                <tr>
                                  <th v-for="column in resolveDraftTableColumns(item)" :key="`${activeDraftTab}-${item.tableKey}-${column}`">{{ column }}</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr v-for="(row, rowIndex) in resolveDraftTableRows(item)" :key="`${activeDraftTab}-${item.tableKey}-${rowIndex}`">
                                  <td v-for="(cell, cellIndex) in row.cells" :key="`${activeDraftTab}-${item.tableKey}-${rowIndex}-${cellIndex}`">{{ cell }}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                          <div v-if="item.footnotes?.length" class="paper-agent-word-table-footnotes">
                            <span v-for="note in resolveDraftTableFootnotes(item)" :key="`${activeDraftTab}-${item.tableKey}-${note}`">{{ note }}</span>
                          </div>
                        </section>
                      </div>
                      <div
                        v-if="isDraftResultsSection(section.title) && draftPreviewFigureGroups[figureSlotKey(paragraph)]?.length"
                        class="paper-agent-word-figure-list"
                      >
                        <p class="paper-agent-word-insert-note">{{ buildDraftFigureInsertionLead() }}</p>
                        <figure
                          v-for="item in draftPreviewFigureGroups[figureSlotKey(paragraph)]"
                          :key="`${activeDraftTab}-${figureSlotKey(paragraph)}-${item.chartKey}`"
                          class="paper-agent-word-figure"
                        >
                          <div class="paper-agent-word-figure-canvas">
                            <img
                              :src="resolveDraftPreviewImage(item)"
                              :alt="buildDraftFigureCaption(item)"
                              class="paper-agent-word-figure-image"
                            />
                          </div>
                          <figcaption class="paper-agent-word-figure-caption">
                            <strong>{{ buildDraftFigureCaption(item) }}</strong>
                            <span>{{ buildDraftFigureLegend(item) }}</span>
                          </figcaption>
                        </figure>
                      </div>
                    </template>
                    <div
                      v-if="isDraftResultsSection(section.title) && draftPreviewTableGroups.default?.length"
                      class="paper-agent-word-table-list"
                    >
                      <section
                        v-for="item in draftPreviewTableGroups.default"
                        :key="`${activeDraftTab}-default-${item.tableKey}`"
                        class="paper-agent-word-table"
                      >
                        <div class="paper-agent-word-table-caption">
                          <strong>{{ buildDraftTableCaption(item) }}</strong>
                          <span>{{ buildDraftTableLegend(item) }}</span>
                        </div>
                        <div class="paper-agent-word-table-shell">
                          <table class="paper-agent-word-table-preview">
                            <thead>
                              <tr>
                                <th v-for="column in resolveDraftTableColumns(item)" :key="`${activeDraftTab}-default-${item.tableKey}-${column}`">{{ column }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr v-for="(row, rowIndex) in resolveDraftTableRows(item)" :key="`${activeDraftTab}-default-${item.tableKey}-${rowIndex}`">
                                <td v-for="(cell, cellIndex) in row.cells" :key="`${activeDraftTab}-default-${item.tableKey}-${rowIndex}-${cellIndex}`">{{ cell }}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                        <div v-if="item.footnotes?.length" class="paper-agent-word-table-footnotes">
                          <span v-for="note in resolveDraftTableFootnotes(item)" :key="`${activeDraftTab}-default-${item.tableKey}-${note}`">{{ note }}</span>
                        </div>
                      </section>
                    </div>
                    <div
                      v-if="isDraftResultsSection(section.title) && draftPreviewFigureGroups.default?.length"
                      class="paper-agent-word-figure-list"
                    >
                      <p class="paper-agent-word-insert-note">{{ buildDraftFigureInsertionLead() }}</p>
                      <figure
                        v-for="item in draftPreviewFigureGroups.default"
                        :key="`${activeDraftTab}-default-${item.chartKey}`"
                        class="paper-agent-word-figure"
                      >
                        <div class="paper-agent-word-figure-canvas">
                          <img
                            :src="resolveDraftPreviewImage(item)"
                            :alt="buildDraftFigureCaption(item)"
                            class="paper-agent-word-figure-image"
                          />
                        </div>
                        <figcaption class="paper-agent-word-figure-caption">
                          <strong>{{ buildDraftFigureCaption(item) }}</strong>
                          <span>{{ buildDraftFigureLegend(item) }}</span>
                        </figcaption>
                      </figure>
                    </div>
                  </article>

                </div>
                </div>
              </el-tab-pane>

              <el-tab-pane label="结构化分析" name="report">
                <div class="paper-agent-generated-note">
                  当前稿件已按已选统计方法、图表和统计表自动组织。最近生成时间：{{ lastGeneratedAt }}
                </div>

                <section class="paper-agent-draft-meta">
                  <article class="paper-agent-meta-card">
                    <span>{{ activeDraftTab === 'cn' ? '拟用题目' : 'Manuscript Title' }}</span>
                    <strong>{{ activeDraftTab === 'cn' ? adaptedTitle : sciTitle }}</strong>
                  </article>
                  <article class="paper-agent-meta-card">
                    <span>{{ activeDraftTab === 'cn' ? '已选统计方法' : 'Selected Methods' }}</span>
                    <strong>{{ selectedMethods.length }}</strong>
                  </article>
                  <article class="paper-agent-meta-card">
                    <span>{{ activeDraftTab === 'cn' ? '图表与统计表' : 'Figures and Tables' }}</span>
                    <strong>{{ selectedCharts.length + selectedTables.length }}</strong>
                  </article>
                </section>

                <article v-for="section in displayedDraftSections" :key="section.title" class="paper-agent-draft-section">
                  <h3>{{ section.title }}</h3>
                  <template v-for="paragraph in section.paragraphs" :key="`${section.title}-${paragraph}`">
                    <p>{{ paragraph }}</p>
                    <div
                      v-if="isDraftResultsSection(section.title) && draftPreviewTableGroups[figureSlotKey(paragraph)]?.length"
                      class="paper-agent-word-table-list"
                    >
                      <section
                        v-for="item in draftPreviewTableGroups[figureSlotKey(paragraph)]"
                        :key="`report-${activeDraftTab}-${figureSlotKey(paragraph)}-${item.tableKey}`"
                        class="paper-agent-word-table"
                      >
                        <div class="paper-agent-word-table-caption">
                          <strong>{{ buildDraftTableCaption(item) }}</strong>
                          <span>{{ buildDraftTableLegend(item) }}</span>
                        </div>
                        <div class="paper-agent-word-table-shell">
                        <table class="paper-agent-word-table-preview">
                          <thead>
                            <tr>
                              <th v-for="column in resolveDraftTableColumns(item)" :key="`report-${activeDraftTab}-${item.tableKey}-${column}`">{{ column }}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="(row, rowIndex) in resolveDraftTableRows(item)" :key="`report-${activeDraftTab}-${item.tableKey}-${rowIndex}`">
                              <td v-for="(cell, cellIndex) in row.cells" :key="`report-${activeDraftTab}-${item.tableKey}-${rowIndex}-${cellIndex}`">{{ cell }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div v-if="item.footnotes?.length" class="paper-agent-word-table-footnotes">
                        <span v-for="note in resolveDraftTableFootnotes(item)" :key="`report-${activeDraftTab}-${item.tableKey}-${note}`">{{ note }}</span>
                      </div>
                    </section>
                    </div>
                    <div
                      v-if="isDraftResultsSection(section.title) && draftPreviewFigureGroups[figureSlotKey(paragraph)]?.length"
                      class="paper-agent-word-figure-list"
                    >
                      <figure
                        v-for="item in draftPreviewFigureGroups[figureSlotKey(paragraph)]"
                        :key="`report-${activeDraftTab}-${figureSlotKey(paragraph)}-${item.chartKey}`"
                        class="paper-agent-word-figure"
                      >
                        <div class="paper-agent-word-figure-canvas">
                          <img
                            :src="resolveDraftPreviewImage(item)"
                            :alt="buildDraftFigureCaption(item)"
                            class="paper-agent-word-figure-image"
                          />
                        </div>
                        <figcaption class="paper-agent-word-figure-caption">
                          <strong>{{ buildDraftFigureCaption(item) }}</strong>
                          <span>{{ buildDraftFigureLegend(item) }}</span>
                        </figcaption>
                      </figure>
                    </div>
                  </template>
                  <div
                    v-if="isDraftResultsSection(section.title) && draftPreviewTableGroups.default?.length"
                    class="paper-agent-word-table-list"
                  >
                    <section
                      v-for="item in draftPreviewTableGroups.default"
                      :key="`report-${activeDraftTab}-default-${item.tableKey}`"
                      class="paper-agent-word-table"
                    >
                      <div class="paper-agent-word-table-caption">
                        <strong>{{ buildDraftTableCaption(item) }}</strong>
                        <span>{{ buildDraftTableLegend(item) }}</span>
                      </div>
                      <div class="paper-agent-word-table-shell">
                        <table class="paper-agent-word-table-preview">
                          <thead>
                            <tr>
                              <th v-for="column in resolveDraftTableColumns(item)" :key="`report-${activeDraftTab}-default-${item.tableKey}-${column}`">{{ column }}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="(row, rowIndex) in resolveDraftTableRows(item)" :key="`report-${activeDraftTab}-default-${item.tableKey}-${rowIndex}`">
                              <td v-for="(cell, cellIndex) in row.cells" :key="`report-${activeDraftTab}-default-${item.tableKey}-${rowIndex}-${cellIndex}`">{{ cell }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div v-if="item.footnotes?.length" class="paper-agent-word-table-footnotes">
                        <span v-for="note in resolveDraftTableFootnotes(item)" :key="`report-${activeDraftTab}-default-${item.tableKey}-${note}`">{{ note }}</span>
                      </div>
                    </section>
                  </div>
                  <div
                    v-if="isDraftResultsSection(section.title) && draftPreviewFigureGroups.default?.length"
                    class="paper-agent-word-figure-list"
                  >
                    <figure
                      v-for="item in draftPreviewFigureGroups.default"
                      :key="`report-${activeDraftTab}-default-${item.chartKey}`"
                      class="paper-agent-word-figure"
                    >
                      <div class="paper-agent-word-figure-canvas">
                        <img
                          :src="resolveDraftPreviewImage(item)"
                          :alt="buildDraftFigureCaption(item)"
                          class="paper-agent-word-figure-image"
                        />
                      </div>
                      <figcaption class="paper-agent-word-figure-caption">
                        <strong>{{ buildDraftFigureCaption(item) }}</strong>
                        <span>{{ buildDraftFigureLegend(item) }}</span>
                      </figcaption>
                    </figure>
                  </div>
                </article>

                <section
                  v-if="shouldShowDraftAppendix && (selectedDraftPreviewTables.length || selectedDraftPreviewCharts.length)"
                  class="paper-agent-output-section"
                >
                  <div class="paper-agent-section-title">相关统计图与统计表</div>

                  <div v-if="selectedDraftPreviewTables.length" class="paper-agent-word-table-list">
                    <section
                      v-for="item in selectedDraftPreviewTables"
                      :key="`appendix-report-${activeDraftTab}-${item.tableKey}`"
                      class="paper-agent-word-table"
                    >
                      <div class="paper-agent-word-table-caption">
                        <strong>{{ buildDraftTableCaption(item) }}</strong>
                        <span>{{ buildDraftTableLegend(item) }}</span>
                      </div>
                      <div class="paper-agent-word-table-shell">
                        <table class="paper-agent-word-table-preview">
                          <thead>
                            <tr>
                              <th v-for="column in resolveDraftTableColumns(item)" :key="`appendix-report-${activeDraftTab}-${item.tableKey}-${column}`">{{ column }}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="(row, rowIndex) in resolveDraftTableRows(item)" :key="`appendix-report-${activeDraftTab}-${item.tableKey}-${rowIndex}`">
                              <td v-for="(cell, cellIndex) in row.cells" :key="`appendix-report-${activeDraftTab}-${item.tableKey}-${rowIndex}-${cellIndex}`">{{ cell }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div v-if="item.footnotes?.length" class="paper-agent-word-table-footnotes">
                        <span v-for="note in resolveDraftTableFootnotes(item)" :key="`appendix-report-${activeDraftTab}-${item.tableKey}-${note}`">{{ note }}</span>
                      </div>
                    </section>
                  </div>

                  <div v-if="selectedDraftPreviewCharts.length" class="paper-agent-word-figure-list">
                    <figure
                      v-for="item in selectedDraftPreviewCharts"
                      :key="`appendix-report-${activeDraftTab}-${item.chartKey}`"
                      class="paper-agent-word-figure"
                    >
                      <div class="paper-agent-word-figure-canvas">
                        <img
                          :src="resolveDraftPreviewImage(item)"
                          :alt="buildDraftFigureCaption(item)"
                          class="paper-agent-word-figure-image"
                        />
                      </div>
                      <figcaption class="paper-agent-word-figure-caption">
                        <strong>{{ buildDraftFigureCaption(item) }}</strong>
                        <span>{{ buildDraftFigureLegend(item) }}</span>
                      </figcaption>
                    </figure>
                  </div>
                </section>

                <section class="paper-agent-output-section">
                  <div class="paper-agent-section-title">导出清单</div>
                  <div class="paper-agent-deliverable-list">
                    <article class="paper-agent-deliverable-item">
                      <div>
                        <strong>统计分析与图表规划方案</strong>
                        <span>模板对齐 / 结构化方案</span>
                      </div>
                      <el-button size="small" @click="downloadPlanDoc">下载</el-button>
                    </article>
                    <article class="paper-agent-deliverable-item">
                      <div>
                        <strong>中文期刊论文初稿</strong>
                        <span>标题、摘要、引言、方法、结果、讨论、结论</span>
                      </div>
                      <el-button size="small" @click="downloadChineseDraft">下载</el-button>
                    </article>
                    <article class="paper-agent-deliverable-item">
                      <div>
                        <strong>SCI 论文初稿</strong>
                        <span>Abstract, Introduction, Methods, Results, Discussion, Conclusion</span>
                      </div>
                      <el-button size="small" @click="downloadSciDraft">下载</el-button>
                    </article>
                  </div>
                </section>
              </el-tab-pane>
            </el-tabs>
            </div>
          </template>
        </main>
      </section>
    </div>

    <el-dialog
      v-model="chartPreviewDialogVisible"
      width="min(1180px, 92vw)"
      top="4vh"
      class="paper-agent-chart-dialog"
      destroy-on-close
    >
      <template #header>
        <div class="paper-agent-chart-dialog-head">
          <div>
            <strong>{{ chartPreviewDialogItem?.code }} {{ chartPreviewDialogItem?.name }}</strong>
            <p>{{ buildChartPreviewLegend(chartPreviewDialogItem?.preview?.description || chartPreviewDialogItem?.purpose || '', chartPreviewDialogItem?.preview?.dataScopeNote) }}</p>
          </div>
          <el-radio-group v-model="chartPreviewStyle" class="paper-agent-style-switch">
            <el-radio-button label="cn">中文</el-radio-button>
            <el-radio-button label="sci">英文</el-radio-button>
          </el-radio-group>
        </div>
      </template>

      <div class="paper-agent-chart-dialog-body">
        <div
          class="paper-agent-chart-preview-canvas paper-layout paper-agent-chart-preview-canvas-dialog"
          :class="{ sci: chartPreviewStyle === 'sci' }"
        >
          <template v-if="resolveChartPreviewImage(chartPreviewDialogItem?.preview)">
            <img
              :src="resolveChartPreviewImage(chartPreviewDialogItem?.preview)"
              :alt="chartPreviewDialogItem ? `${chartPreviewDialogItem.code}${chartPreviewDialogItem.name}` : '论文插图预览'"
              class="paper-agent-chart-preview-image dialog"
            />
            <div class="paper-agent-figure-paper-caption dialog">
              <strong>{{ buildChartPreviewCaption(chartPreviewDialogItem?.code || '', chartPreviewDialogItem?.name || '') }}</strong>
              <p>{{ buildChartPreviewLegend(chartPreviewDialogItem?.preview?.description || chartPreviewDialogItem?.purpose || '', chartPreviewDialogItem?.preview?.dataScopeNote) }}</p>
            </div>
          </template>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowLeft, CopyDocument, Delete, Download, RefreshRight, UploadFilled } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import {
  buildResearchUploadLimitMessage,
  formatResearchUploadFileSize,
  splitResearchUploadFilesBySize
} from '../utils/researchUpload';
import {
  createPaperGenerationPlanCustomChart,
  deletePaperGenerationTask,
  exportPaperGenerationDraftDocx,
  exportPaperGenerationPlanDocx,
  fetchPaperGenerationTasks,
  fetchPaperGenerationDraftTask,
  fetchPaperGenerationPlanTask,
  regeneratePaperGenerationPlanChart,
  regeneratePaperGenerationPlanTable,
  submitPaperGenerationDraftTask,
  submitPaperGenerationPlanTask,
  type PaperGenerationCustomChartRequest,
  type PaperGenerationChartPreview,
  type PaperGenerationDraftResult,
  type PaperGenerationFieldAnalysisItem,
  type PaperGenerationPlanResult,
  type PaperGenerationTablePreview,
  type PaperGenerationTaskHistoryItem
} from '../services/paperGenerationApi';

type UploadItem = {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
};

type MethodOption = {
  key: string;
  name: string;
  summary: string;
  fit: string;
  outputs: string[];
  recommended: boolean;
  defaultSelected: boolean;
};

type ChartOption = {
  key: string;
  code: string;
  name: string;
  coreVariables: string;
  purpose: string;
  recommended: boolean;
  defaultSelected: boolean;
  methodKey?: string;
  dimensionKey?: string;
  dimensionLabel?: string;
  chartTypeLabel?: string;
  customRequestNote?: string;
};

type TableOption = {
  key: string;
  code: string;
  name: string;
  content: string;
  defaultSelected: boolean;
};

type SectionItem = {
  title: string;
  paragraphs: string[];
};

type CustomChartTypeOption = {
  value: NonNullable<PaperGenerationCustomChartRequest['chartType']>;
  label: string;
};

type CustomChartDimensionOption = {
  value: string;
  label: string;
  status: string;
  statusLabel: string;
  note: string;
};

type PaperHistoryItem = PaperGenerationTaskHistoryItem & {
  deleteDisabled?: boolean;
  detailLines?: string[];
};

const router = useRouter();
const defaultResearchTitle = '不同证候的特应性皮炎患者的组方规律研究';
const LAST_OPENED_PAPER_TASK_KEY = 'paper-generation:last-opened-task-id';

const methodLibrary: MethodOption[] = [
  {
    key: 'descriptive',
    name: '描述性统计',
    summary: '对一般资料、证候分布、年龄和处方数先做 n(%)、均数±标准差或中位数（四分位数）描述。',
    fit: '适合论文的表 1、图 2、图 3、图 4 起始呈现。',
    outputs: ['表1', '图2', '图3', '图4'],
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'syndrome_compare',
    name: '证候比较（Fisher / 卡方）',
    summary: '在主证候与其他证候样本允许时，探索构成比差异并报告 P 值。',
    fit: '适合“脾虚湿蕴证 vs 其他证候”的探索性比较。',
    outputs: ['表1', '结果段'],
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'formula_pattern',
    name: '组方规律挖掘',
    summary: '统计高频药物、药对和三联组，形成组方规律主结果。',
    fit: '适合形成表 2、表 3、图 5 的主体内容。',
    outputs: ['表2', '表3', '图5'],
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'association_network',
    name: '关联规则与复杂网络分析',
    summary: '对核心药对和药组三联组进一步计算 support、confidence、lift，并展示共现关系。',
    fit: '适合图 6、图 7 等高价值图表与 SCI 稿结果段。',
    outputs: ['图6', '图7'],
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'core_coverage',
    name: '核心药组覆盖分析',
    summary: '定义核心药组和达标处方，计算完整覆盖、达标覆盖及分层覆盖情况。',
    fit: '适合形成表 4、图 8，强化核心组方稳定性结论。',
    outputs: ['表4', '图8'],
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'sensitivity',
    name: '敏感性分析',
    summary: '按年龄层或处方阶段进行分层，验证核心药物和药对是否稳定。',
    fit: '适合作为补充分析和讨论部分的稳健性支撑。',
    outputs: ['补充表', '补充图'],
    recommended: false,
    defaultSelected: false
  }
];

const chartLibrary: ChartOption[] = [
  {
    key: 'flow',
    code: '图1',
    name: '纳入流程图',
    coreVariables: '病例筛选、纳入排除、最终分析样本',
    purpose: '展示数据清洗路径和最终分析队列，适合作为全文开篇图。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'syndrome_bar',
    code: '图2',
    name: '证候分布柱状图',
    coreVariables: '证候类别、例数、占比',
    purpose: '直观呈现主导证候及样本不平衡情况，为题目适配和方法选择提供依据。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'age_distribution',
    code: '图3',
    name: '年龄分布图',
    coreVariables: '年龄、年龄分层、人数',
    purpose: '展示研究对象年龄构成，可与一般资料表互相印证。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'prescription_distribution',
    code: '图4',
    name: '处方数分布图',
    coreVariables: '每位患者处方数、频数',
    purpose: '体现真实世界就诊和处方重复情况，适合作为处方层级分析前的过渡图。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'herb_frequency',
    code: '图5',
    name: '高频药物条形图',
    coreVariables: '药物名称、使用频次',
    purpose: '作为组方规律结果段的第一张核心图，支持高频药物排序叙述。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'pair_network',
    code: '图6',
    name: '药对共现网络图',
    coreVariables: '药对节点、边权、共现频次',
    purpose: '突出核心药对结构，是中文稿和 SCI 稿都适合保留的主图。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'triplet_rules',
    code: '图7',
    name: '药组三联图或关联规则图',
    coreVariables: '三联组、support、confidence、lift',
    purpose: '适合把复杂网络结果转化为可读性较高的规则图或气泡图。',
    recommended: true,
    defaultSelected: true
  },
  {
    key: 'core_coverage',
    code: '图8',
    name: '核心药组覆盖图',
    coreVariables: '核心药组、完整覆盖、达标覆盖、部分覆盖',
    purpose: '用于总结核心组方稳定性，也是讨论部分的重要支撑图。',
    recommended: true,
    defaultSelected: true
  }
];

const tableLibrary: TableOption[] = [
  {
    key: 'baseline',
    code: '表1',
    name: '一般资料与诊断/证候分布',
    content: '纳入病例数、年龄、性别、证候构成及相关基线指标。',
    defaultSelected: true
  },
  {
    key: 'herb_frequency',
    code: '表2',
    name: '高频药物频次表',
    content: '前 20 位高频药物及其频次、占比或出现率。',
    defaultSelected: true
  },
  {
    key: 'pair_triplet',
    code: '表3',
    name: '高频药对与三联组',
    content: '药对 15 组、三联组 10 组及其频数、支持度等指标。',
    defaultSelected: true
  },
  {
    key: 'core_coverage',
    code: '表4',
    name: '核心药组覆盖情况',
    content: '核心药组、完整覆盖率、达标覆盖率及分层覆盖指标。',
    defaultSelected: true
  }
];

const customChartTypeOptions: CustomChartTypeOption[] = [
  { value: 'bar', label: '柱状图' },
  { value: 'histogram', label: '直方图' },
  { value: 'bubble', label: '气泡图' },
  { value: 'flow', label: '流程图' }
];

const customChartDimensionBaseOptions = [
  { key: 'syndrome', label: '证候/辨证' },
  { key: 'age', label: '年龄' },
  { key: 'prescription', label: '处方编号/处方次数' },
  { key: 'herb', label: '处方/用药明细' },
  { key: 'outcome', label: '疗效/结局' },
  { key: 'visit_time', label: '时间轴/就诊时间' },
  { key: 'cost', label: '费用/成本' }
] as const;

const templateReferences = [
  {
    name: '统计分析图表规划模版.docx',
    note: '对齐“建议的统计分析框架、推荐图表清单、推荐统计表清单、题目适配性建议”四个模块。'
  },
  {
    name: '中文期刊模版.docx',
    note: '对齐“摘要、关键词、引言、资料与方法、结果、讨论、结论”的中文写作结构。'
  },
  {
    name: 'SCI模版.docx',
    note: '对齐 “Abstract, Introduction, Materials and Methods, Results, Discussion, Conclusion” 的英文结构。'
  },
  {
    name: '常用的统计方法及其适用场景.docx',
    note: '补充 Fisher 精确检验、卡方检验、回归分析、相关分析等方法适用边界。'
  }
];

const researchTitle = ref(defaultResearchTitle);
const uploadedFiles = ref<UploadItem[]>([]);
const historyUploadedFileCount = ref(0);
const selectedMethodKeys = ref(methodLibrary.filter((item) => item.defaultSelected).map((item) => item.key));
const selectedChartKeys = ref(chartLibrary.filter((item) => item.defaultSelected).map((item) => item.key));
const selectedTableKeys = ref(tableLibrary.filter((item) => item.defaultSelected).map((item) => item.key));
const activeDraftTab = ref<'cn' | 'sci'>('cn');
const paperResultView = ref<'report' | 'word'>('word');
const planWorkspaceTab = ref<'figure' | 'table' | 'preview'>('figure');
const chartPreviewStyle = ref<'cn' | 'sci'>('cn');
const chartPreviewDialogVisible = ref(false);
const chartPreviewDialogItem = ref<(ChartOption & { preview: PaperGenerationChartPreview | null }) | null>(null);
const chartDataScopeDrafts = ref<Record<string, string>>({});
const chartRegeneratingMap = ref<Record<string, boolean>>({});
const customChartSubmitting = ref(false);
const customChartDraft = ref<PaperGenerationCustomChartRequest>({
  methodKey: 'descriptive',
  chartType: 'bar',
  dimensionKey: 'syndrome',
  dimensionLabel: '',
  requestNote: ''
});
const tableDataScopeDrafts = ref<Record<string, string>>({});
const tableRegeneratingMap = ref<Record<string, boolean>>({});
const lastGeneratedAt = ref(formatDateTime(new Date()));
const fileInputRef = ref<HTMLInputElement | null>(null);
const planLoading = ref(false);
const paperLoading = ref(false);
const planGenerated = ref(false);
const paperGenerated = ref(false);
const currentResultStage = ref<'plan' | 'paper'>('plan');
const planStatusMessage = ref('请先输入研究课题并上传数据文件，再生成统计分析方法和图表规划。');
const paperStatusMessage = ref('请先完成统计分析方法和图表规划，再点击“智能论文生成”。');
const planTaskId = ref('');
const draftTaskId = ref('');
const planResult = ref<PaperGenerationPlanResult | null>(null);
const draftResult = ref<PaperGenerationDraftResult | null>(null);
const historyLoading = ref(false);
const historyTasks = ref<PaperHistoryItem[]>([]);
const selectedHistoryTaskId = ref('');
const suppressResearchTitleWatch = ref(false);

let uploadCounter = 0;

const selectedMethods = computed(() => methodLibrary.filter((item) => selectedMethodKeys.value.includes(item.key)));
const selectedTables = computed(() => tableLibrary.filter((item) => selectedTableKeys.value.includes(item.key)));
const displayMethodLibrary = computed(() => {
  const recommendedKeys = new Set(planResult.value?.recommendedMethodKeys ?? methodLibrary.filter((item) => item.recommended).map((item) => item.key));
  return methodLibrary.map((item) => ({
    ...item,
    recommended: recommendedKeys.has(item.key)
  }));
});
const displayChartLibrary = computed(() => {
  const recommendedKeys = new Set(planResult.value?.recommendedChartKeys ?? chartLibrary.filter((item) => item.recommended).map((item) => item.key));
  return chartLibrary.map((item) => ({
    ...item,
    recommended: recommendedKeys.has(item.key)
  }));
});
const customChartLibrary = computed<ChartOption[]>(() => {
  const existingKeys = new Set(chartLibrary.map((item) => item.key));
  const recommendedKeys = new Set(planResult.value?.recommendedChartKeys ?? []);
  return (planResult.value?.chartPreviews || [])
    .filter((preview) => preview?.chartKey && !existingKeys.has(preview.chartKey))
    .map((preview) => ({
      key: preview.chartKey,
      code: preview.code || '自定义图',
      name: preview.title || '自定义图表',
      coreVariables: preview.dimensionLabel || '自定义维度',
      purpose: preview.customRequestNote?.trim() || preview.description || '根据当前数据和自定义配置生成的图表。',
      recommended: recommendedKeys.has(preview.chartKey),
      defaultSelected: recommendedKeys.has(preview.chartKey),
      methodKey: preview.methodKey || '',
      dimensionKey: preview.dimensionKey || '',
      dimensionLabel: preview.dimensionLabel || '',
      chartTypeLabel: preview.chartTypeLabel || '',
      customRequestNote: preview.customRequestNote || ''
    }));
});
const allChartLibrary = computed<ChartOption[]>(() => [...displayChartLibrary.value, ...customChartLibrary.value]);
const selectedCharts = computed(() => allChartLibrary.value.filter((item) => selectedChartKeys.value.includes(item.key)));
const displayTableLibrary = computed(() => {
  const recommendedKeys = new Set(planResult.value?.recommendedTableKeys ?? tableLibrary.filter((item) => item.defaultSelected).map((item) => item.key));
  return tableLibrary.map((item) => ({
    ...item,
    recommended: recommendedKeys.has(item.key)
  }));
});
const availableChartPreviews = computed<PaperGenerationChartPreview[]>(() => planResult.value?.chartPreviews ?? []);
const availableTablePreviews = computed<PaperGenerationTablePreview[]>(() => planResult.value?.tablePreviews ?? []);
const orderedChartPreviews = computed<PaperGenerationChartPreview[]>(() => {
  if (!availableChartPreviews.value.length) {
    return [];
  }
  const selectedSet = new Set(selectedChartKeys.value);
  return [...availableChartPreviews.value].sort((left, right) => {
    const leftSelected = selectedSet.has(left.chartKey) ? 1 : 0;
    const rightSelected = selectedSet.has(right.chartKey) ? 1 : 0;
    if (leftSelected !== rightSelected) {
      return rightSelected - leftSelected;
    }
    return left.code.localeCompare(right.code, 'zh-CN');
  });
});
const chartReviewItems = computed(() => {
  const previewMap = new Map(orderedChartPreviews.value.map((item) => [item.chartKey, item] as const));
  const selectedSet = new Set(selectedChartKeys.value);
  return [...allChartLibrary.value]
    .map((item) => ({
      ...item,
      preview: previewMap.get(item.key) ?? null
    }))
    .sort((left, right) => {
      const leftSelected = selectedSet.has(left.key) ? 1 : 0;
      const rightSelected = selectedSet.has(right.key) ? 1 : 0;
      if (leftSelected !== rightSelected) {
        return rightSelected - leftSelected;
      }
      const leftHasPreview = left.preview ? 1 : 0;
      const rightHasPreview = right.preview ? 1 : 0;
      if (leftHasPreview !== rightHasPreview) {
        return rightHasPreview - leftHasPreview;
      }
      return left.code.localeCompare(right.code, 'zh-CN');
    });
});
const chartDimensionFieldMap = computed(() => {
  const map = new Map<string, PaperGenerationFieldAnalysisItem>();
  for (const item of planResult.value?.fieldAnalyses || []) {
    map.set(item.fieldKey, item);
  }
  return map;
});
const customChartDimensionOptions = computed<CustomChartDimensionOption[]>(() =>
  customChartDimensionBaseOptions.map((item) => {
    const field = chartDimensionFieldMap.value.get(item.key);
    const status = field?.status || 'missing';
    const statusLabel = status === 'detected' ? '已识别' : status === 'derived' ? '可衍生' : '待补充';
    return {
      value: item.key,
      label: item.label,
      status,
      statusLabel,
      note: field?.note || '当前任务暂未识别该维度，可尝试用文本补充。'
    };
  })
);

const tableReviewItems = computed(() => {
  const previewMap = new Map(availableTablePreviews.value.map((item) => [item.tableKey, item] as const));
  const selectedSet = new Set(selectedTableKeys.value);
  return [...displayTableLibrary.value]
    .map((item) => ({
      ...item,
      preview: previewMap.get(item.key) ?? null
    }))
    .sort((left, right) => {
      const leftSelected = selectedSet.has(left.key) ? 1 : 0;
      const rightSelected = selectedSet.has(right.key) ? 1 : 0;
      if (leftSelected !== rightSelected) {
        return rightSelected - leftSelected;
      }
      const leftHasPreview = left.preview ? 1 : 0;
      const rightHasPreview = right.preview ? 1 : 0;
      if (leftHasPreview !== rightHasPreview) {
        return rightHasPreview - leftHasPreview;
      }
      return left.code.localeCompare(right.code, 'zh-CN');
    });
});

watch(
  availableChartPreviews,
  (previews) => {
    const nextDrafts = { ...chartDataScopeDrafts.value };
    previews.forEach((preview) => {
      nextDrafts[preview.chartKey] = preview.dataScopeNote || nextDrafts[preview.chartKey] || buildDefaultChartDataScopeNote(preview.chartKey);
    });
    chartDataScopeDrafts.value = nextDrafts;
  },
  { immediate: true }
);

watch(
  availableTablePreviews,
  (previews) => {
    const nextDrafts = { ...tableDataScopeDrafts.value };
    previews.forEach((preview) => {
      nextDrafts[preview.tableKey] = preview.dataScopeNote || nextDrafts[preview.tableKey] || buildDefaultTableDataScopeNote(preview.tableKey);
    });
    tableDataScopeDrafts.value = nextDrafts;
  },
  { immediate: true }
);

function openChartPreviewDialog(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  if (!resolveChartPreviewImage(item.preview)) {
    return;
  }
  chartPreviewDialogItem.value = item;
  chartPreviewDialogVisible.value = true;
}

function updateChartDataScopeDraft(chartKey: string, value: string) {
  chartDataScopeDrafts.value = {
    ...chartDataScopeDrafts.value,
    [chartKey]: value
  };
}

function updateTableDataScopeDraft(tableKey: string, value: string) {
  tableDataScopeDrafts.value = {
    ...tableDataScopeDrafts.value,
    [tableKey]: value
  };
}

function buildDefaultChartDataScopeNote(chartKey: string) {
  const mapping: Record<string, string> = {
    flow: '按上传文件全部可识别记录汇总，流程节点展示总记录、含证候记录和可做组方分析记录。',
    syndrome_bar: '按证候字段或诊断信息中可识别证候汇总，默认展示样本量最高的前 6 个证候。',
    age_distribution: '按可识别年龄记录分箱统计，年龄缺失记录自动剔除；若缺少年龄字段则尝试由出生日期推算。',
    prescription_distribution: '按患者层面统计处方数分布，优先使用处方次数字段；若缺失则由患者编号和处方编号自动聚合。',
    herb_frequency: '按处方中药物出现频次汇总，默认展示频次最高的前 8 味药物。',
    pair_network: '按处方药物共现关系构建药对网络，默认展示共现频次最高的前 8 组药对。',
    triplet_rules: '按三联药组支持度和置信度生成规则图，默认展示支持度最高的前 6 组。',
    core_coverage: '按真实频次最高的核心药组计算完整覆盖、达标覆盖、部分覆盖和低覆盖情况；当核心药不足 9 味时不建议生成该图。'
  };
  return mapping[chartKey] || '按当前已上传数据的可识别记录自动汇总生成。';
}

function resolveChartCurrentDataScope(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  return item.preview?.dataScopeNote?.trim() || buildDefaultChartDataScopeNote(item.key);
}

function displayChartCurrentDataScope(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  const value = resolveChartCurrentDataScope(item);
  return chartPreviewStyle.value === 'sci' ? translateChartDataScopeNoteForSci(value) : value;
}

function resolveChartAvailabilityMessage(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  if (item.preview?.regenerationError?.trim()) {
    return '';
  }
  const recommendedKeys = new Set(planResult.value?.recommendedChartKeys ?? []);
  if (item.key === 'core_coverage' && planResult.value && !recommendedKeys.has(item.key) && !item.preview) {
    return '当前任务未产出图8：核心药不足 9 味，暂不支持生成核心药组覆盖图。';
  }
  return '';
}

function isChartRegenerationUnavailable(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  return Boolean(resolveChartAvailabilityMessage(item));
}

function resolveChartPreviewEmptyMessage(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  return resolveChartAvailabilityMessage(item) || '该图当前只有推荐信息，还没有对应的真实图表输出。';
}

function buildDefaultTableDataScopeNote(tableKey: string) {
  const mapping: Record<string, string> = {
    baseline: '按全部纳入记录汇总一般资料，优先展示总记录数、患者数、年龄记录数和主导证候。',
    herb_frequency: '按处方药物出现频次汇总，默认展示频次最高的前 10 味药物。',
    pair_triplet: '按高频药对和三联药组联合展示，默认展示前 10 条组合结果。',
    core_coverage: '按核心药组覆盖情况展示完整覆盖、达标覆盖、部分覆盖和低覆盖的处方数与占比。'
  };
  return mapping[tableKey] || '按当前已上传数据的可识别记录自动汇总生成。';
}

function resolveTableCurrentDataScope(item: TableOption & { preview: PaperGenerationTablePreview | null }) {
  return item.preview?.dataScopeNote?.trim() || buildDefaultTableDataScopeNote(item.key);
}

function patchPlanTablePreview(updatedPreview: PaperGenerationTablePreview) {
  if (!planResult.value) {
    return;
  }
  const nextPreviews = [...(planResult.value.tablePreviews || [])];
  const index = nextPreviews.findIndex((item) => item.tableKey === updatedPreview.tableKey);
  if (index >= 0) {
    nextPreviews.splice(index, 1, updatedPreview);
  } else {
    nextPreviews.push(updatedPreview);
  }
  planResult.value = {
    ...planResult.value,
    tablePreviews: nextPreviews
  };
}

async function regenerateTablePreview(item: TableOption & { preview: PaperGenerationTablePreview | null }) {
  if (!planTaskId.value) {
    ElMessage.warning('请先完成统计分析方法和图表规划。');
    return;
  }
  tableRegeneratingMap.value = {
    ...tableRegeneratingMap.value,
    [item.key]: true
  };
  try {
    const response = await regeneratePaperGenerationPlanTable(planTaskId.value, item.key, {
      dataScopeNote: (tableDataScopeDrafts.value[item.key] || '').trim()
    });
    patchPlanTablePreview(response.tablePreview);
    planStatusMessage.value = response.message || planStatusMessage.value;
    await loadHistoryTasks();
    if (response.tablePreview.regenerationError) {
      ElMessage.error(response.tablePreview.regenerationError);
      return;
    }
    ElMessage.success(response.message || `${item.code}已重新生成`);
  } catch (error) {
    const message = error instanceof Error ? error.message : '统计表重新生成失败';
    ElMessage.error(message);
  } finally {
    tableRegeneratingMap.value = {
      ...tableRegeneratingMap.value,
      [item.key]: false
    };
  }
}

function patchPlanChartPreview(updatedPreview: PaperGenerationChartPreview) {
  if (!planResult.value) {
    return;
  }
  const nextPreviews = [...(planResult.value.chartPreviews || [])];
  const index = nextPreviews.findIndex((item) => item.chartKey === updatedPreview.chartKey);
  if (index >= 0) {
    nextPreviews.splice(index, 1, updatedPreview);
  } else {
    nextPreviews.push(updatedPreview);
  }
  planResult.value = {
    ...planResult.value,
    chartPreviews: nextPreviews
  };
  if (chartPreviewDialogItem.value?.key === updatedPreview.chartKey) {
    chartPreviewDialogItem.value = {
      ...chartPreviewDialogItem.value,
      preview: updatedPreview
    };
  }
}

async function regenerateChartPreview(item: ChartOption & { preview: PaperGenerationChartPreview | null }) {
  if (!planTaskId.value) {
    ElMessage.warning('请先完成统计分析方法和图表规划。');
    return;
  }
  chartRegeneratingMap.value = {
    ...chartRegeneratingMap.value,
    [item.key]: true
  };
  try {
    const response = await regeneratePaperGenerationPlanChart(planTaskId.value, item.key, {
      dataScopeNote: (chartDataScopeDrafts.value[item.key] || '').trim()
    });
    patchPlanChartPreview(response.chartPreview);
    planStatusMessage.value = response.message || planStatusMessage.value;
    await loadHistoryTasks();
    if (response.chartPreview.regenerationError) {
      ElMessage.error(response.chartPreview.regenerationError);
      return;
    }
    ElMessage.success(response.message || `${item.code}已重新生成`);
  } catch (error) {
    const message = error instanceof Error ? error.message : '图表重新生成失败';
    ElMessage.error(message);
  } finally {
    chartRegeneratingMap.value = {
      ...chartRegeneratingMap.value,
      [item.key]: false
    };
  }
}

async function createCustomChart() {
  if (!planTaskId.value || !planGenerated.value) {
    ElMessage.warning('请先完成统计分析方法和图表规划。');
    return;
  }
  if (!customChartDraft.value.methodKey) {
    ElMessage.warning('请先选择统计方法。');
    return;
  }
  if (!customChartDraft.value.chartType) {
    ElMessage.warning('请先选择图表类型。');
    return;
  }
  if (!customChartDraft.value.dimensionKey && !(customChartDraft.value.dimensionLabel || '').trim()) {
    ElMessage.warning('请至少选择一个图表维度或补充维度说明。');
    return;
  }
  customChartSubmitting.value = true;
  try {
    const response = await createPaperGenerationPlanCustomChart(planTaskId.value, {
      methodKey: customChartDraft.value.methodKey,
      chartType: customChartDraft.value.chartType,
      dimensionKey: customChartDraft.value.dimensionKey || '',
      dimensionLabel: (customChartDraft.value.dimensionLabel || '').trim(),
      requestNote: (customChartDraft.value.requestNote || '').trim()
    });
    patchPlanChartPreview(response.chartPreview);
    if (planResult.value) {
      const nextRecommendedKeys = new Set(planResult.value.recommendedChartKeys || []);
      nextRecommendedKeys.add(response.chartPreview.chartKey);
      planResult.value = {
        ...planResult.value,
        recommendedChartKeys: [...nextRecommendedKeys]
      };
    }
    if (!selectedChartKeys.value.includes(response.chartPreview.chartKey)) {
      selectedChartKeys.value = [...selectedChartKeys.value, response.chartPreview.chartKey];
    }
    if (response.chartPreview.methodKey && !selectedMethodKeys.value.includes(response.chartPreview.methodKey)) {
      selectedMethodKeys.value = [...selectedMethodKeys.value, response.chartPreview.methodKey];
    }
    chartDataScopeDrafts.value = {
      ...chartDataScopeDrafts.value,
      [response.chartPreview.chartKey]: response.chartPreview.dataScopeNote || ''
    };
    const refreshedTask = await fetchPaperGenerationPlanTask(planTaskId.value);
    if (refreshedTask.result) {
      planResult.value = refreshedTask.result;
    }
    planStatusMessage.value = response.message || '自定义图表已生成。';
    markPaperDirty('统计规划已新增自定义图表，请重新点击“智能论文生成”。');
    await loadHistoryTasks();
    customChartDraft.value = {
      methodKey: customChartDraft.value.methodKey,
      chartType: 'bar',
      dimensionKey: customChartDraft.value.dimensionKey || 'syndrome',
      dimensionLabel: '',
      requestNote: ''
    };
    ElMessage.success(response.message || '自定义图表已生成');
  } catch (error) {
    const message = error instanceof Error ? error.message : '新增自定义图表失败';
    ElMessage.error(message);
  } finally {
    customChartSubmitting.value = false;
  }
}

function resolveChartPreviewImage(item: PaperGenerationChartPreview | null | undefined) {
  if (!item) {
    return '';
  }
  if (chartPreviewStyle.value === 'sci') {
    return item.sciImageDataUrl || item.imageDataUrl || item.cnImageDataUrl || '';
  }
  return item.cnImageDataUrl || item.imageDataUrl || item.sciImageDataUrl || '';
}

function buildChartPreviewCaption(code: string, title: string) {
  if (chartPreviewStyle.value === 'sci') {
    const figureNo = code.match(/\d+/)?.[0] || '';
    return `Figure ${figureNo}. ${translateChartTitleForSci(title)}`;
  }
  return `${code} ${title}`;
}

function buildChartPreviewLegend(text: string, dataScopeNote?: string) {
  const normalizedText = text?.trim() || '';
  const normalizedNote = dataScopeNote?.trim() || '';
  const base = normalizedText
    ? (chartPreviewStyle.value === 'sci' ? translateChartDescriptionForSci(normalizedText) : normalizedText)
    : (chartPreviewStyle.value === 'sci'
      ? 'Generated from the uploaded dataset and formatted for manuscript-ready figure review.'
      : '基于本次上传数据自动生成，供论文插图版式核对。');
  if (!normalizedNote) {
    return base;
  }
  return chartPreviewStyle.value === 'sci'
    ? `${base} Data scope: ${translateChartDataScopeNoteForSci(normalizedNote)}`
    : `${base} 数据口径：${normalizedNote}`;
}

function translateChartTitleForSci(title: string) {
  const normalized = title.replace(/\s+/g, '');
  const dynamicCoverageMatch = normalized.match(/^核心(\d+)味药覆盖图$/);
  if (dynamicCoverageMatch) {
    return `Coverage of the ${dynamicCoverageMatch[1]} core herbs`;
  }
  const customBarMatch = normalized.match(/^(.+?)(柱状图|直方图|气泡图|流程图|网络图)$/);
  if (customBarMatch) {
    const dimension = translateCustomDimensionLabelForSci(customBarMatch[1] || 'Custom');
    const chartTypeMap: Record<string, string> = {
      柱状图: 'bar chart',
      直方图: 'histogram',
      气泡图: 'bubble chart',
      流程图: 'flowchart',
      网络图: 'network plot'
    };
    return `${dimension} ${chartTypeMap[customBarMatch[2]] || 'chart'}`;
  }
  const mapping: Record<string, string> = {
    纳入流程图: 'Study flowchart',
    证候分布柱状图: 'Distribution of TCM syndromes',
    年龄分布图: 'Age distribution',
    处方数分布图: 'Distribution of prescription counts',
    高频药物条形图: 'High-frequency herbs',
    药对共现网络图: 'Herb pair co-occurrence network',
    药组三联图或关联规则图: 'Herb triplet and association rules',
    核心药组覆盖图: 'Coverage of the core herb group'
  };
  return mapping[title] || title;
}

function translateCustomDimensionLabelForSci(text: string) {
  const mapping: Array<[RegExp, string]> = [
    [/证候\/辨证|证候|辨证/g, 'Syndrome'],
    [/年龄/g, 'Age'],
    [/处方编号\/处方次数|处方次数|处方编号/g, 'Prescription count'],
    [/处方\/用药明细|用药明细|处方/g, 'Herb composition'],
    [/疗效\/结局|疗效|结局/g, 'Outcome'],
    [/时间轴\/就诊时间|时间轴|就诊时间/g, 'Visit time'],
    [/费用\/成本|费用|成本/g, 'Cost']
  ];
  return mapping.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text).trim();
}

function translateChartDescriptionForSci(text: string) {
  const mapping: Array<[RegExp, string]> = [
    [/展示数据清洗路径和最终分析队列，适合作为全文开篇图。/g, 'This figure presents the data-cleaning process and the final analytic cohort as the opening figure of the manuscript.'],
    [/直观呈现主导证候及样本不平衡情况，为题目适配和方法选择提供依据。/g, 'This figure visualizes the dominant syndromes and sample imbalance to support title adaptation and method selection.'],
    [/按照上传数据中的真实证候字段汇总，展示样本量最高的证候分布。/g, 'This figure summarizes the actual syndrome fields identified in the uploaded dataset and presents the syndromes with the highest sample counts.'],
    [/展示研究对象年龄构成，可与一般资料表互相印证。/g, 'This figure summarizes the age structure of the study population and can be cross-checked with the baseline table.'],
    [/根据上传数据中的真实年龄字段生成年龄段分布。/g, 'This figure presents age-group distribution based on the actual age fields identified in the uploaded dataset.'],
    [/体现真实世界就诊和处方重复情况，适合作为处方层级分析前的过渡图。/g, 'This figure reflects real-world visit frequency and prescription repetition before prescription-level analysis.'],
    [/按患者层面汇总每位患者对应的处方条数，反映真实就诊和开方密度。/g, 'This figure summarizes the number of prescriptions per patient to reflect real-world visit intensity and prescribing density.'],
    [/作为组方规律结果段的第一张核心图，支持高频药物排序叙述。/g, 'This figure serves as the leading result figure for prescription-pattern findings and supports the ranking of high-frequency herbs.'],
    [/基于真实处方中的药物出现频次统计，展示高频药物排序。/g, 'This figure ranks high-frequency herbs based on the observed frequency of use in real prescriptions.'],
    [/突出核心药对结构，是中文稿和 SCI 稿都适合保留的主图。/g, 'This figure highlights the core herb-pair structure and is suitable as a main figure for both Chinese and SCI manuscripts.'],
    [/根据真实处方中的高频药对生成节点与连边，边权代表共现次数。/g, 'This figure generates nodes and edges from high-frequency herb pairs in real prescriptions, with edge weights indicating co-occurrence frequency.'],
    [/适合把复杂网络结果转化为可读性较高的规则图或气泡图。/g, 'This figure converts complex network results into readable rule plots or bubble plots.'],
    [/基于真实三联药组的支持度和置信度生成规则气泡图。/g, 'This figure generates a rule-based bubble plot from the support and confidence of real herb triplets.'],
    [/用于总结核心组方稳定性，也是讨论部分的重要支撑图。/g, 'This figure summarizes the stability of the core prescription pattern and supports the discussion section.']
  ];
  return mapping.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
}

function translateChartDataScopeNoteForSci(text: string) {
  const mapping: Array<[RegExp, string]> = [
    [/按上传文件全部可识别记录汇总，流程节点展示总记录、含证候记录和可做组方分析记录。/g, 'All identifiable records from the uploaded files are summarized, and the flow nodes display total records, records with syndrome information, and records eligible for prescription-pattern analysis.'],
    [/按上传文件全部可识别记录汇总，流程节点分别展示总记录、含证候记录和可做组方分析记录。/g, 'All identifiable records from the uploaded files are summarized, and the flow nodes display total records, records with syndrome information, and records eligible for prescription-pattern analysis.'],
    [/按证候字段或诊断信息中可识别证候汇总，默认展示样本量最高的前 6 个证候。/g, 'Syndromes identified from syndrome fields or diagnostic text are summarized, and the top 6 syndromes by sample size are displayed by default.'],
    [/按可识别年龄记录分箱统计，年龄缺失记录自动剔除；若缺少年龄字段则尝试由出生日期推算。/g, 'Recognizable age records are grouped into bins, records with missing age are excluded, and age is derived from date of birth when necessary.'],
    [/按患者层面统计处方数分布，优先使用处方次数字段；若缺失则由患者编号和处方编号自动聚合。/g, 'Prescription-count distribution is summarized at the patient level, preferably using prescription-count fields; otherwise, patient and prescription identifiers are used for aggregation.'],
    [/按处方中药物出现频次汇总，默认展示频次最高的前 8 味药物。/g, 'Herb occurrence frequency is summarized from prescriptions, and the top 8 herbs by frequency are displayed by default.'],
    [/按处方药物共现关系构建药对网络，默认展示共现频次最高的前 8 组药对。/g, 'A herb-pair co-occurrence network is constructed from prescription-level co-occurrence, and the top 8 pairs by co-occurrence frequency are displayed by default.'],
    [/按三联药组支持度和置信度生成规则图，默认展示支持度最高的前 6 组。/g, 'A rule plot is generated from herb-triplet support and confidence, and the top 6 triplets by support are displayed by default.'],
    [/按真实频次最高的核心药组计算完整覆盖、达标覆盖、部分覆盖和低覆盖情况；当核心药不足 9 味时不建议生成该图。/g, 'The core herb set is evaluated by full coverage, target coverage, partial coverage, and low coverage using the most frequent herbs; this figure is not recommended when fewer than 9 core herbs are available.']
  ];
  return mapping.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
}

function resolveChartMethodKeys(chartKey: string) {
  const mapping: Record<string, string[]> = {
    flow: ['descriptive'],
    syndrome_bar: ['descriptive', 'syndrome_compare'],
    age_distribution: ['descriptive'],
    prescription_distribution: ['descriptive'],
    herb_frequency: ['formula_pattern'],
    pair_network: ['formula_pattern', 'association_network'],
    triplet_rules: ['association_network'],
    core_coverage: ['core_coverage']
  };
  return mapping[chartKey] || [];
}

function translateMethodSummary(key: string) {
  const mapping: Record<string, string> = {
    descriptive: 'Descriptive statistics are used to summarize baseline characteristics, syndrome distribution, age structure, and prescription frequency.',
    syndrome_compare: 'Fisher exact test or chi-square test is used for exploratory comparison of syndrome composition when sample size allows.',
    formula_pattern: 'Prescription-pattern mining is used to identify high-frequency herbs, herb pairs, and triplet combinations.',
    association_network: 'Association-rule mining and network analysis are used to quantify support, confidence, lift, and co-occurrence structure.',
    core_coverage: 'Core-formula coverage analysis is used to evaluate full coverage and qualified coverage of the core herb set.',
    sensitivity: 'Sensitivity analysis is used to validate the robustness of the main findings across strata.'
  };
  return mapping[key] || key;
}

function buildChartMethodIntro(item: ChartOption & { preview?: PaperGenerationChartPreview | null }) {
  const methodKeys = item.methodKey ? [item.methodKey] : resolveChartMethodKeys(item.key);
  const methods = methodKeys
    .map((key) => methodLibrary.find((method) => method.key === key))
    .filter((method): method is MethodOption => Boolean(method));
  if (!methods.length) {
    return chartPreviewStyle.value === 'sci'
      ? 'This figure is retained as a manuscript-supporting visual and should be interpreted together with the results narrative.'
      : '该图作为论文结果支撑图使用，建议结合结果段文字共同解读。';
  }
  if (chartPreviewStyle.value === 'sci') {
    return methods.map((method) => `${translateMethod(method.key)}: ${translateMethodSummary(method.key)}`).join(' ');
  }
  return methods.map((method) => `${method.name}：${method.summary}`).join('；');
}

function buildChartRecommendationReason(item: ChartOption & { preview?: PaperGenerationChartPreview | null }) {
  const customReason = item.customRequestNote?.trim();
  if (chartPreviewStyle.value === 'sci') {
    return customReason ? translateChartDescriptionForSci(customReason) : translateChartDescriptionForSci(item.purpose);
  }
  return `${customReason || item.purpose}该图与“${item.coreVariables}”直接对应，适合作为结果段的核心证据图。`;
}

function buildChartNarrative(item: ChartOption & { preview?: PaperGenerationChartPreview | null }) {
  const customLead = item.customRequestNote?.trim();
  const baseText = customLead || item.preview?.description || item.purpose;
  const dataScopeNote = item.preview?.dataScopeNote?.trim();
  if (chartPreviewStyle.value === 'sci') {
    const scopeText = dataScopeNote ? ` Data scope: ${translateChartDataScopeNoteForSci(dataScopeNote)}.` : '';
    return `${translateChartDescriptionForSci(baseText)}${scopeText} The key variables include ${translateCoreVariablesForSci(item.coreVariables)}, which should be described in the main results text with the corresponding counts, proportions, or rule-mining metrics.`;
  }
  return `${baseText}${dataScopeNote ? `当前数据口径为“${dataScopeNote}”。` : ''}正文撰写时，建议围绕“${item.coreVariables}”依次说明主要结果、关键数值以及该图支持的结论，保持图文一一对应。`;
}

function formatChartFootnote(note: string) {
  const normalized = (note || '').trim();
  if (chartPreviewStyle.value !== 'sci') {
    return normalized;
  }
  const mapping: Array<[RegExp, string]> = [
    [/已汇总\s*(\d+)\s*条可识别记录。/g, 'A total of $1 identifiable records were summarized.'],
    [/共识别\s*(\d+)\s*个证候类别。/g, '$1 syndrome categories were identified.'],
    [/已纳入\s*(\d+)\s*条年龄记录。/g, '$1 age records were included.'],
    [/已纳入\s*(\d+)\s*位患者的处方计数。/g, 'Prescription counts from $1 patients were included.'],
    [/共识别\s*(\d+)\s*味药物。/g, '$1 herbs were identified in total.'],
    [/已展示高频药对\s*(\d+)\s*组。/g, '$1 high-frequency herb pairs are displayed.'],
    [/气泡大小按支持度近似展示，纵轴对应置信度。/g, 'Bubble size approximates support, and the vertical axis represents confidence.']
  ];
  return mapping.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), normalized);
}

function resolveTableMethodKeys(tableKey: string) {
  const mapping: Record<string, string[]> = {
    baseline: ['descriptive', 'syndrome_compare'],
    herb_frequency: ['formula_pattern'],
    pair_triplet: ['formula_pattern', 'association_network'],
    core_coverage: ['core_coverage']
  };
  return mapping[tableKey] || [];
}

function buildTableMethodIntro(item: TableOption) {
  const methods = resolveTableMethodKeys(item.key)
    .map((key) => methodLibrary.find((method) => method.key === key))
    .filter((method): method is MethodOption => Boolean(method));
  if (!methods.length) {
    return '该统计表用于承接结果段数据表达，建议结合正文表述统一口径。';
  }
  return methods.map((method) => `${method.name}：${method.summary}`).join('；');
}

function buildTableRecommendationReason(item: TableOption) {
  const mapping: Record<string, string> = {
    baseline: '用于承接一般资料和证候分布，是结果段开篇最稳定的基础统计表。',
    herb_frequency: '用于系统展示高频药物排序，便于和图5互相印证。',
    pair_triplet: '用于把高频药对与三联组集中展示，便于和图6、图7交叉核对。',
    core_coverage: '用于量化核心药组的稳定性，是图8的文字化证据表。'
  };
  return mapping[item.key] || item.content;
}

function buildTableNarrative(item: TableOption & { preview?: PaperGenerationTablePreview | null }) {
  const base = item.preview?.description || item.content;
  const scope = item.preview?.dataScopeNote?.trim();
  return `${base}${scope ? `当前数据口径为“${scope}”。` : ''}建议在正文中引用表内核心数值，并和对应图表保持一致。`;
}

function translateCoreVariablesForSci(text: string) {
  const mapping: Array<[RegExp, string]> = [
    [/病例筛选、纳入排除、最终分析样本/g, 'record screening, eligibility, exclusions, and the final analytic sample'],
    [/证候类别、例数、占比/g, 'syndrome categories, counts, and proportions'],
    [/年龄、年龄分层、人数/g, 'age, age strata, and patient counts'],
    [/每位患者处方数、频数/g, 'prescription counts per patient and their distribution'],
    [/药物名称、使用频次/g, 'herb names and frequency of use'],
    [/药对节点、边权、共现频次/g, 'pairwise herb nodes, edge weights, and co-occurrence frequency'],
    [/三联组、support、confidence、lift/g, 'triplet combinations, support, confidence, and lift'],
    [/核心药组、完整覆盖、达标覆盖/g, 'core herb set, full coverage, and qualified coverage']
  ];
  return mapping.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
}

function parseHistoryUploadedFileCount(meta?: string) {
  const matched = (meta ?? '').match(/数据文件\s*(\d+)\s*份/);
  return matched ? Number.parseInt(matched[1], 10) || 0 : 0;
}

const effectiveUploadedFileCount = computed(() =>
  uploadedFiles.value.length || historyUploadedFileCount.value
);

const summaryChips = computed(() => {
  const chips = [`${effectiveUploadedFileCount.value} 份数据文件`];
  if (planGenerated.value) {
    chips.push(`${selectedMethods.value.length} 个统计方法`);
    chips.push(`${selectedCharts.value.length} 张图`);
    chips.push(`${selectedTables.value.length} 张表`);
  }
  return chips;
});

const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => {
    const planStatus = normalizeTaskStatus(task.planStatus);
    const draftStatus = normalizeTaskStatus(task.draftStatus);
    const detailLines = [
      `第一阶段：统计分析方法和图表规划 · ${statusText(planStatus)}`,
      `第二阶段：智能论文生成 · ${statusText(draftStatus || (task.draftTaskId ? task.status : undefined))}`
    ];
    return {
      ...task,
      detailLines,
      deleteDisabled: task.status === 'queued' || task.status === 'running'
    };
  })
);

const taskSummary = computed(() => {
  const fileCopy = effectiveUploadedFileCount.value
    ? `当前已上传 ${effectiveUploadedFileCount.value} 份数据文件，可继续生成统计分析方法和图表规划。`
    : '当前尚未上传数据文件，请先完成第一步输入与上传。';
  const stageCopy = paperGenerated.value
    ? '已完成论文生成，可在右侧查看结构化分析与正文预览。'
    : planGenerated.value
      ? '统计规划已生成，请调整方法、图表和统计表后继续智能论文生成。'
      : '当前尚未生成统计规划。';
  return `${researchTitle.value.trim() || defaultResearchTitle}。${fileCopy}${stageCopy}`;
});

const adaptedTitle = computed(() => {
  if (draftResult.value?.adaptedTitle) {
    return draftResult.value.adaptedTitle;
  }
  if (planResult.value?.adaptedTitle) {
    return planResult.value.adaptedTitle;
  }
  const normalized = researchTitle.value.trim();
  if (!normalized) return '以脾虚湿蕴证为主的特应性皮炎患者组方规律研究';
  if (normalized.includes('不同证候') && normalized.includes('特应性皮炎')) {
    return '以脾虚湿蕴证为主的特应性皮炎患者组方规律研究';
  }
  return normalized;
});

const titleSuggestion = computed(() => {
  if (planResult.value?.titleSuggestion) {
    return planResult.value.titleSuggestion;
  }
  if (researchTitle.value.includes('不同证候') && researchTitle.value.includes('特应性皮炎')) {
    return '若真实数据中非主证候样本量明显偏少，建议在题目、摘要与方法中明确“不同证候”的比较仅作探索性描述，并优先收敛为主导证候的组方规律研究。';
  }
  return '当前题目可以直接沿用；若后续发现组间样本不平衡，建议在摘要和方法中补充“探索性分析”限定语。';
});

const displayedDraftSections = computed(() => {
  if (draftResult.value) {
    if (activeDraftTab.value === 'cn') {
      return paperResultView.value === 'word'
        ? draftResult.value.cnWordPreviewSections
        : draftResult.value.cnStructuredSections;
    }
    return paperResultView.value === 'word'
      ? draftResult.value.sciWordPreviewSections
      : draftResult.value.sciStructuredSections;
  }
  return activeDraftTab.value === 'cn' ? chineseDraftSections.value : sciDraftSections.value;
});

const selectedMethodLines = computed(() => {
  if (!selectedMethods.value.length) {
    return ['请先至少勾选 1 个统计方法。'];
  }
  return selectedMethods.value.map((item, index) => `${index + 1}. ${item.name}：${item.summary} 适用场景：${item.fit}`);
});

const selectedChartLines = computed(() => {
  if (!selectedCharts.value.length) {
    return ['请先至少勾选 1 张图表。'];
  }
  return selectedCharts.value.map(
    (item) => `${item.code} ${item.name}：核心变量为${item.coreVariables}；用途为${item.purpose}`
  );
});

const selectedTableLines = computed(() => {
  if (!selectedTables.value.length) {
    return ['当前未勾选统计表，建议至少保留表 1 至表 4。'];
  }
  return selectedTables.value.map((item) => `${item.code} ${item.name}：${item.content}`);
});

const selectedMethodSummaryZh = computed(() => joinLabels(selectedMethods.value.map((item) => item.name), '待选择统计方法'));
const selectedMethodSummaryEn = computed(() => joinLabels(selectedMethods.value.map((item) => translateMethod(item.key)), 'selected methods'));
const selectedFigureSummary = computed(() => joinLabels(selectedCharts.value.map((item) => item.code), '待选择图表'));
const selectedTableSummary = computed(() => joinLabels(selectedTables.value.map((item) => item.code), '待选择统计表'));
const selectedDraftPreviewCharts = computed(() => {
  const previewMap = new Map(availableChartPreviews.value.map((item) => [item.chartKey, item] as const));
  const keys = draftResult.value?.selectedChartKeys?.length ? draftResult.value.selectedChartKeys : selectedChartKeys.value;
  return keys
    .map((key) => previewMap.get(key))
    .filter((item): item is PaperGenerationChartPreview => Boolean(item) && Boolean(resolveDraftPreviewImage(item)));
});
const draftHasInlineResultSlots = computed(() =>
  displayedDraftSections.value.some(
    (section) =>
      isDraftResultsSection(section.title)
      && section.paragraphs.some((paragraph) => figureSlotKey(paragraph) !== 'default')
  )
);
const draftPreviewFigureGroups = computed<Record<string, PaperGenerationChartPreview[]>>(() =>
  groupDraftPreviewCharts(selectedDraftPreviewCharts.value, draftHasInlineResultSlots.value)
);
const selectedDraftPreviewTables = computed(() => {
  const previewMap = new Map(availableTablePreviews.value.map((item) => [item.tableKey, item] as const));
  const keys = draftResult.value?.selectedTableKeys?.length ? draftResult.value.selectedTableKeys : selectedTableKeys.value;
  return keys
    .map((key) => previewMap.get(key))
    .filter((item): item is PaperGenerationTablePreview => Boolean(item && item.columns?.length && item.rows?.length));
});
const draftPreviewTableGroups = computed<Record<string, PaperGenerationTablePreview[]>>(() =>
  groupDraftPreviewTables(selectedDraftPreviewTables.value, draftHasInlineResultSlots.value)
);

const planSections = computed<SectionItem[]>(() => {
  if (planResult.value?.structuredSections?.length) {
    return planResult.value.structuredSections;
  }
  return [
    {
      title: '一、研究课题与题目适配',
      paragraphs: [
        `当前课题：${researchTitle.value.trim() || defaultResearchTitle}`,
        `建议题目：${adaptedTitle.value}`,
        titleSuggestion.value
      ]
    },
    {
      title: '二、建议的统计分析框架',
      paragraphs: selectedMethodLines.value
    },
    {
      title: '三、推荐图表清单',
      paragraphs: selectedChartLines.value
    },
    {
      title: '四、推荐统计表清单',
      paragraphs: selectedTableLines.value
    },
    {
      title: '五、写作落点与风险提示',
      paragraphs: [
        `中文稿结果段建议重点围绕 ${selectedFigureSummary.value} 与 ${selectedTableSummary.value} 展开，先写一般资料，再写组方规律与核心药组稳定性。`,
        `SCI 稿方法段建议明确：本研究当前采用 ${selectedMethodSummaryEn.value}，若组间样本不平衡，则把比较结论限定为 exploratory findings。`,
        uploadedFiles.value.length
          ? `已上传文件：${uploadedFiles.value.map((item) => item.name).join('、')}。后续可据此自动回填样本量、P 值、support、confidence、lift 等具体结果。`
          : '当前未上传数据文件，因此样本量、P 值、support、confidence、lift 等结果参数仍需在接入真实数据后自动回填。'
      ]
    }
  ];
});

const draftFileSummary = computed(() =>
  uploadedFiles.value.length ? uploadedFiles.value.map((item) => item.name).join('、') : '待补充数据文件'
);

const chineseDraftSections = computed<SectionItem[]>(() => [
  {
    title: '题目',
    paragraphs: [adaptedTitle.value]
  },
  {
    title: '摘要',
    paragraphs: [
      `目的：基于真实世界临床数据，探讨特应性皮炎相关处方的配伍特征与核心组方规律，为中医辨证论治的规律总结提供结构化证据。`,
      `方法：依托上传文件（${draftFileSummary.value}），采用${selectedMethodSummaryZh.value}开展分析，并以${selectedFigureSummary.value}和${selectedTableSummary.value}作为结果段主要呈现路径。`,
      '结果：正文将按一般资料、证候分布、高频药物、药对与三联组、关联规则及核心药组覆盖等模块自动回填真实数值结果。',
      '结论：本工作流有助于提高论文生成效率，并增强统计结果、图表输出与正文叙述之间的对应性。'
    ]
  },
  {
    title: '关键词',
    paragraphs: ['特应性皮炎；中医；组方规律；真实世界研究；药物配伍']
  },
  {
    title: '1 引言',
    paragraphs: [
      '特应性皮炎病程迁延、复发性强，中医临床多从健脾化湿、祛风止痒等思路辨证施治。基于处方数据开展组方规律研究，不仅能够揭示常用药物及配伍结构，也有助于总结临床经验并深化后续选题。',
      '与传统“先统计、后写作”的割裂流程相比，当前工作流将统计规划、图表设计与论文生成联动推进，可更好地保持分析设计与正文表达的一致性。'
    ]
  },
  {
    title: '2 资料与方法',
    paragraphs: [
      `2.1 数据来源：研究数据来自${draftFileSummary.value}。`,
      '2.2 纳入标准：优先纳入诊断、证候及处方组成信息可识别的病例记录。',
      '2.3 研究对象与变量：以患者为分析单元提取一般资料、证候信息及处方次数，以处方为分析单元统计高频药物、药对、三联组、关联规则及核心药组覆盖情况。',
      '2.4 关键定义：围绕处方层级、药物共现关系及核心药组覆盖阈值进行统一定义，以保证图表与统计表口径一致。',
      `2.5 统计学方法：采用${selectedMethodSummaryZh.value}，并与${selectedFigureSummary.value}及${selectedTableSummary.value}逐项对应。`
    ]
  },
  {
    title: '3 结果',
    paragraphs: [
      '3.1 一般资料与证候分布：报告纳入病例数、年龄结构、处方负荷及主要证候构成。',
      '3.2 高频药物分析：呈现高频药物排序及主要药物组合特征。',
      '3.3 药对、三联组与关联规则：结合频次、支持度、置信度和提升度识别稳定配伍。',
      '3.4 核心药组覆盖情况：报告完整覆盖、达标覆盖及分层覆盖指标。',
      '3.5 补充分析：如数据结构允许，可进一步纳入分层或敏感性分析结果。'
    ]
  },
  {
    title: '4 讨论',
    paragraphs: [
      '讨论部分将围绕核心药组所体现的治法特点、配伍逻辑与临床适用性展开，同时兼顾真实世界证据的优势与局限。',
      '若存在样本不平衡、字段缺失或时间轴不完整等问题，应在讨论中说明其对结果解释强度的影响。'
    ]
  },
  {
    title: '5 结论',
    paragraphs: [
      '本研究通过“统计规划先行 + 智能论文生成”的工作流，为特应性皮炎组方规律研究提供了更接近正式论文风格的底稿框架。'
    ]
  }
]);

const sciTitle = computed(() => {
  if (draftResult.value?.sciTitle) {
    return draftResult.value.sciTitle;
  }
  if (researchTitle.value.includes('特应性皮炎')) {
    return 'Prescription Pattern Study in Patients with Atopic Dermatitis Across Different TCM Syndromes';
  }
  return `${adaptedTitle.value} - Draft SCI Manuscript`;
});

const sciDraftSections = computed<SectionItem[]>(() => [
  {
    title: 'Title',
    paragraphs: [sciTitle.value]
  },
  {
    title: 'Abstract',
    paragraphs: [
      'Background: Atopic dermatitis is a chronic relapsing inflammatory dermatosis. In traditional Chinese medicine, prescription patterns may reflect stable syndrome-oriented treatment strategies, but manuscript-ready real-world summaries remain limited.',
      `Methods: Uploaded data files (${draftFileSummary.value}) were used to define the analytical route, including ${selectedMethodSummaryEn.value}. Planned outputs include ${selectedFigureSummary.value} and ${selectedTableSummary.value}.`,
      'Results: Placeholder values in the manuscript will be replaced by actual sample size, syndrome composition, herb-frequency rankings, herb-pair patterns, and core-herb coverage indicators after task execution.',
      'Conclusion: A staged workflow linking analysis planning and manuscript drafting may improve reproducibility, presentation consistency, and publication readiness in prescription-pattern studies.'
    ]
  },
  {
    title: 'Keywords',
    paragraphs: ['atopic dermatitis; traditional Chinese medicine; syndrome differentiation; prescription pattern; real-world study']
  },
  {
    title: '1. Introduction',
    paragraphs: [
      'Prescription-pattern research in atopic dermatitis can provide clinically meaningful evidence by revealing stable herb combinations and dominant treatment pathways from routine practice.',
      'Compared with a disconnected writing workflow, a task-driven manuscript generator can better preserve the alignment between analytical design, figure production, table reporting, and textual interpretation.'
    ]
  },
  {
    title: '2. Materials and Methods',
    paragraphs: [
      `2.1 Data source: ${draftFileSummary.value}.`,
      '2.2 Inclusion criteria: records with identifiable diagnosis, syndrome, and prescription composition were prioritized for the present analysis.',
      '2.3 Variables and endpoints: baseline profile, syndrome distribution, prescription composition, herb-frequency features, herb-pair structure, association rules, and coverage of the core herb set.',
      '2.4 Key definitions: qualified coverage thresholds and prescription-level pattern units were defined in advance to keep figures, tables, and narrative output consistent.',
      `2.5 Statistical workflow: ${selectedMethodSummaryEn.value}, synchronized with ${selectedFigureSummary.value} and ${selectedTableSummary.value}.`
    ]
  },
  {
    title: '3. Results',
    paragraphs: [
      '3.1 Baseline profile and syndrome distribution.',
      '3.2 High-frequency herbs and dominant prescription patterns.',
      '3.3 Herb pairs, triplets, and association rules.',
      '3.4 Core-herb coverage analysis.',
      '3.5 Optional stratified or sensitivity analyses, if supported by the data.'
    ]
  },
  {
    title: '4. Discussion',
    paragraphs: [
      'The discussion should focus on the clinical meaning of the dominant herb combinations, the interpretability of the core herb set, and the real-world nature of the data source.',
      'Data limitations, including missing fields, incomplete temporal information, and severe syndrome imbalance, should be explicitly discussed when confirmatory interpretation is inappropriate.'
    ]
  },
  {
    title: '5. Conclusion',
    paragraphs: [
      'The current manuscript generator provides a structured basis for drafting both Chinese and SCI-style papers from the same analytical backbone.'
    ]
  }
]);

const currentChineseDraftSections = computed<SectionItem[]>(() =>
  draftResult.value
    ? (paperResultView.value === 'word' ? draftResult.value.cnWordPreviewSections : draftResult.value.cnStructuredSections)
    : chineseDraftSections.value
);

const currentSciDraftSections = computed<SectionItem[]>(() =>
  draftResult.value
    ? (paperResultView.value === 'word' ? draftResult.value.sciWordPreviewSections : draftResult.value.sciStructuredSections)
    : sciDraftSections.value
);

const shouldShowDraftAppendix = computed(() => !displayedDraftSections.value.some((section) => isDraftResultsSection(section.title)));
const draftDocumentLabel = computed(() => (activeDraftTab.value === 'sci' ? 'SCI 论文初稿' : '中文期刊论文初稿'));
const draftPreviewTitle = computed(() => (activeDraftTab.value === 'sci' ? sciTitle.value : adaptedTitle.value));

const draftHerbTranslations: Record<string, string> = {
  '炒白术': 'bran-fried Atractylodes macrocephala',
  '生白术': 'raw Atractylodes macrocephala',
  '白术': 'Atractylodes macrocephala',
  '茯苓': 'Poria cocos',
  '生甘草': 'raw Glycyrrhiza uralensis',
  '甘草': 'Glycyrrhiza uralensis',
  '黄芪': 'Astragalus membranaceus',
  '生黄芪': 'raw Astragalus membranaceus',
  '白鲜皮': 'Dictamni Cortex',
  '地肤子': 'Kochiae Fructus',
  '蝉蜕': 'Cicada slough',
  '蝉衣': 'Cicada slough',
  '防风': 'Saposhnikovia divaricata',
  '当归': 'Angelica sinensis',
  '金银花': 'Lonicera japonica',
  '苦参': 'Sophora flavescens',
  '苍术': 'Atractylodes lancea',
  '薏苡仁': 'Coix seed',
  '土茯苓': 'Smilax glabra',
  '陈皮': 'Citri Reticulatae Pericarpium',
  '泽泻': 'Alisma orientale',
  '荆芥': 'Schizonepeta tenuifolia',
  '丹参': 'Salvia miltiorrhiza',
  '连翘': 'Forsythia suspensa',
  '山药': 'Chinese yam',
  '温山药': 'prepared Chinese yam',
  '白扁豆': 'Dolichos lablab',
  '炒白扁豆': 'fried Dolichos lablab',
  '蚕砂': 'Bombyx batryticatus residue',
  '麦芽': 'Malt',
  '炒麦芽': 'stir-fried Malt',
  '稻芽': 'rice sprout',
  '炒稻芽': 'stir-fried rice sprout',
  '鸡内金': 'Endothelium Corneum Gigeriae Galli',
  '炒鸡内金': 'stir-fried Endothelium Corneum Gigeriae Galli',
  '大枣': 'Jujube',
  '党参': 'Codonopsis pilosula',
  '生地黄': 'raw Rehmannia root',
  '千里光': 'Senecio scandens',
  '妙麦芽': 'stir-fried Malt',
  '妙麦芽(炒麦芽)': 'stir-fried Malt'
};

const draftSyndromeTranslations: Record<string, string> = {
  '脾虚湿蕴肌肤证': 'Spleen deficiency with damp retention in the skin syndrome',
  '脾虚湿蕴证': 'Spleen deficiency with damp retention syndrome',
  '脾虚湿蕴型': 'Spleen deficiency with damp retention type',
  '脾虚湿困证': 'Spleen deficiency with damp encumbrance syndrome',
  '脾虚湿困型': 'Spleen deficiency with damp encumbrance type',
  '湿热蕴肤证': 'Damp-heat accumulating in the skin syndrome',
  '湿热蕴肤型': 'Damp-heat accumulating in the skin type',
  '风热蕴肤证': 'Wind-heat accumulating in the skin syndrome',
  '风热蕴肤型': 'Wind-heat accumulating in the skin type',
  '风热外袭证': 'External wind-heat invasion syndrome',
  '血虚风燥证': 'Blood deficiency with wind-dryness syndrome',
  '血虚风燥型': 'Blood deficiency with wind-dryness type',
  '血热风盛证': 'Blood-heat with exuberant wind syndrome',
  '血热风盛型': 'Blood-heat with exuberant wind type',
  '阴虚血燥证': 'Yin deficiency with blood dryness syndrome',
  '阴虚血燥型': 'Yin deficiency with blood dryness type'
};

const draftTableTermTranslations: Record<string, string> = {
  '年龄分层：0-18岁': 'Age group: 0-18 years',
  '年龄分层：19-40岁': 'Age group: 19-40 years',
  '年龄分层：41-60岁': 'Age group: 41-60 years',
  '年龄分层：>60岁': 'Age group: >60 years',
  '每位患者处方数：1-2首': 'Prescriptions per patient: 1-2',
  '每位患者处方数：3-5首': 'Prescriptions per patient: 3-5',
  '每位患者处方数：≥6首': 'Prescriptions per patient: >=6',
  '主证候：': 'Primary syndrome: ',
  '样本量': 'Patients',
  '研究时间窗': 'Study period',
  '年龄中位数': 'Age, median',
  '年龄': 'Age, mean ± SD',
  '处方数中位数': 'Median prescriptions per patient',
  '覆盖层级': 'Coverage level',
  '处方数': 'Prescription count',
  '占全部处方比例': 'Rate among prescriptions',
  '构成比': 'Percentage',
  '占比': 'Proportion',
  '频次': 'Frequency',
  '药物': 'Herb',
  '药对': 'Herb pair',
  '三联组': 'Herb triplet',
  '支持度': 'Support',
  '置信度': 'Confidence',
  '提升度': 'Lift',
  '完整覆盖': 'Full coverage',
  '达标覆盖': 'Qualified coverage',
  '部分覆盖': 'Partial coverage',
  '低覆盖': 'Low coverage',
  '高频共现': 'High co-occurrence',
  '首/人': 'prescriptions/patient',
  '岁': 'years',
  '首': 'n'
};

function isDraftResultsSection(title: string) {
  const normalized = (title || '').trim().toLowerCase();
  return normalized.includes('结果') || normalized.includes('results');
}

function resolveDraftPreviewImage(item: PaperGenerationChartPreview | null | undefined) {
  if (!item) {
    return '';
  }
  if (activeDraftTab.value === 'sci') {
    return item.sciImageDataUrl || item.imageDataUrl || item.cnImageDataUrl || '';
  }
  return item.cnImageDataUrl || item.imageDataUrl || item.sciImageDataUrl || '';
}

function buildDraftFigureCaption(item: PaperGenerationChartPreview) {
  if (activeDraftTab.value === 'sci') {
    return buildChartPreviewCaption(item.code, item.title);
  }
  return `${item.code} ${item.title}`;
}

function buildDraftFigureLegend(item: PaperGenerationChartPreview) {
  if (activeDraftTab.value === 'sci') {
    const base = translateDraftFigureDescription(item.description || '') || 'Generated from the uploaded dataset and inserted in manuscript-ready figure format.';
    const scope = item.dataScopeNote?.trim();
    return scope ? `${base} Data scope: ${translateDraftNarrativeText(scope)}` : base;
  }
  return buildChartPreviewLegend(item.description || '', item.dataScopeNote);
}

function buildDraftTableCaption(item: PaperGenerationTablePreview) {
  if (activeDraftTab.value === 'sci') {
    const number = item.code.replace(/[^0-9]/g, '') || '1';
    return `Table ${number}. ${translateDraftTableTitle(item.title)}`;
  }
  return `${item.code} ${item.title}`;
}

function buildDraftTableLegend(item: PaperGenerationTablePreview) {
  const base = activeDraftTab.value === 'sci'
    ? translateDraftTableDescription(item.description || '')
    : item.description || '基于本次上传数据自动生成，已按论文表格版式插入正文。';
  const scope = item.dataScopeNote?.trim();
  if (!scope) {
    return base;
  }
  return activeDraftTab.value === 'sci' ? `${base} Data scope: ${translateDraftNarrativeText(scope)}` : `${base} 数据口径：${scope}`;
}

function buildDraftFigureInsertionLead() {
  return activeDraftTab.value === 'sci'
    ? 'The selected manuscript figures are inserted below to keep the Results narrative aligned with the actual analytical output.'
    : '以下插入本次选定的真实图表，用于保持结果文字与图像证据一致。';
}

function figureSlotKey(paragraph: string) {
  const normalized = (paragraph || '').trim();
  if (normalized.startsWith('3.1')) return '3.1';
  if (normalized.startsWith('3.2')) return '3.2';
  if (normalized.startsWith('3.3')) return '3.3';
  if (normalized.startsWith('3.4')) return '3.4';
  return 'default';
}

function groupDraftPreviewCharts(charts: PaperGenerationChartPreview[], useInlineSlots: boolean) {
  const groups: Record<string, PaperGenerationChartPreview[]> = {
    '3.1': [],
    '3.2': [],
    '3.3': [],
    '3.4': [],
    default: []
  };
  charts.forEach((item) => {
    const key = useInlineSlots ? chartGroupKey(item.chartKey) : 'default';
    groups[key].push(item);
  });
  return groups;
}

function groupDraftPreviewTables(tables: PaperGenerationTablePreview[], useInlineSlots: boolean) {
  const groups: Record<string, PaperGenerationTablePreview[]> = {
    '3.1': [],
    '3.2': [],
    '3.3': [],
    '3.4': [],
    default: []
  };
  tables.forEach((item) => {
    const key = useInlineSlots ? tableGroupKey(item.tableKey) : 'default';
    groups[key].push(item);
  });
  return groups;
}

function chartGroupKey(chartKey: string) {
  if (['flow', 'syndrome_bar', 'age_distribution', 'prescription_distribution'].includes(chartKey)) {
    return '3.1';
  }
  if (['herb_frequency'].includes(chartKey)) {
    return '3.2';
  }
  if (['pair_network', 'triplet_rules'].includes(chartKey)) {
    return '3.3';
  }
  if (['core_coverage'].includes(chartKey)) {
    return '3.4';
  }
  return 'default';
}

function tableGroupKey(tableKey: string) {
  if (['baseline'].includes(tableKey)) {
    return '3.1';
  }
  if (['herb_frequency'].includes(tableKey)) {
    return '3.2';
  }
  if (['pair_triplet'].includes(tableKey)) {
    return '3.3';
  }
  if (['core_coverage'].includes(tableKey)) {
    return '3.4';
  }
  return 'default';
}

function translateDraftTableTitle(title: string) {
  const normalized = (title || '').trim();
  switch (normalized) {
    case '一般资料与诊断/证候分布':
      return 'Baseline characteristics and syndrome distribution';
    case '高频药物频次表':
      return 'Frequency of high-use herbs';
    case '高频药对与三联组':
      return 'Frequent herb pairs and triplet combinations';
    case '核心药组覆盖情况':
      return 'Coverage of the core herb set';
    default:
      return normalized || 'Selected statistical table';
  }
}

function translateDraftTableDescription(description: string) {
  const normalized = (description || '').trim();
  switch (normalized) {
    case '纳入病例数、年龄、性别、证候构成及相关基线指标。':
      return 'Baseline counts, age structure, sex distribution, syndrome composition, and related baseline indicators.';
    case '前20位高频药物及其频次、占比或出现率。':
      return 'The leading high-frequency herbs with counts, proportions, or occurrence rates.';
    case '高频药对、三联组及支持度等指标。':
      return 'Frequent herb pairs, triplet combinations, and support-related pattern metrics.';
    case '核心药组、完整覆盖率、达标覆盖率及分层覆盖指标。':
      return 'Coverage of the core herb set, including full coverage, qualified coverage, and graded coverage metrics.';
    default:
      return normalized || 'Generated from the uploaded dataset and inserted in manuscript-ready table format.';
  }
}

function translateDraftFigureDescription(description: string) {
  const normalized = (description || '').trim();
  return normalized
    .replace('基于已上传数据文件的真实记录量，展示可进入统计分析和药物组合分析的数据规模。', 'This figure shows the actual record volume available for statistical analysis and prescription-pattern mining based on the uploaded data.')
    .replace('直观呈现主导证候及样本不平衡情况，为题目适配和方法选择提供依据。', 'This figure visualizes the dominant syndromes and sample imbalance to support title adaptation and method selection.')
    .replace('展示研究对象年龄构成，可与一般资料表互相印证。', 'This figure summarizes the age structure of the study population and supports the baseline table.')
    .replace('体现真实世界就诊和处方重复情况，适合作为处方层级分析前的过渡图。', 'This figure reflects real-world visit frequency and prescription repetition before prescription-level analysis.')
    .replace('作为组方规律结果段的第一张核心图，支持高频药物排序叙述。', 'This figure serves as the leading result figure for high-frequency herb ranking.')
    .replace('突出核心药对结构，是中文稿和 SCI 稿都适合保留的主图。', 'This figure highlights the core herb-pair structure and is suitable as a main figure in both Chinese and SCI manuscripts.')
    .replace('适合把复杂网络结果转化为可读性较高的规则图或气泡图。', 'This figure transforms complex network results into a more readable rule plot or bubble plot.')
    .replace('用于总结核心组方稳定性，也是讨论部分的重要支撑图。', 'This figure summarizes the stability of the core prescription pattern and supports the discussion section.');
}

function resolveDraftTableColumns(item: PaperGenerationTablePreview) {
  if (activeDraftTab.value !== 'sci') {
    return item.columns;
  }
  return item.columns.map((column) => translateDraftTableCell(column));
}

function resolveDraftTableRows(item: PaperGenerationTablePreview) {
  if (activeDraftTab.value !== 'sci') {
    return item.rows;
  }
  return item.rows.map((row) => ({
    cells: row.cells.map((cell) => translateDraftTableCell(cell))
  }));
}

function resolveDraftTableFootnotes(item: PaperGenerationTablePreview) {
  if (activeDraftTab.value !== 'sci') {
    return item.footnotes || [];
  }
  return (item.footnotes || []).map((note) => translateDraftNarrativeText(note));
}

function translateDraftTableCell(value: string) {
  let translated = (value || '').trim();
  if (!translated) {
    return translated;
  }
  translated = applyDraftDictionary(translated, draftTableTermTranslations);
  translated = applyDraftDictionary(translated, draftSyndromeTranslations);
  translated = applyDraftDictionary(translated, draftHerbTranslations);
  translated = translated
    .replace(/：/g, ': ')
    .replace(/；/g, '; ')
    .replace(/，/g, ', ')
    .replace(/、/g, ', ')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/≥/g, '>=');
  return translated.replace(/\s+/g, ' ').trim();
}

function translateDraftNarrativeText(text: string) {
  const normalized = (text || '').trim();
  if (!normalized) {
    return normalized;
  }
  const exactMap: Record<string, string> = {
    '本表按当前可识别字段自动汇总。': 'This table was automatically summarized from the currently identifiable fields.',
    '药对和三联组按当前样本频次排序展示。': 'Herb pairs and triplets are ranked by observed frequency in the current sample.',
    '核心药组按真实频次前 14 味药自动识别。': 'The core herb set was automatically identified from the 14 herbs with the highest observed frequencies.',
    '按当前已上传数据的可识别记录自动汇总生成。': 'Generated automatically from the identifiable records in the uploaded dataset.',
    '按患者层面统计处方数分布，优先使用处方次数字段；若缺失则由患者编号和处方编号自动聚合。': 'Prescription counts were summarized at the patient level, preferentially using prescription-count fields; if unavailable, counts were reconstructed from patient and prescription identifiers.',
    '按处方中药物出现频次汇总，默认展示频次最高的前 8 味药物。': 'Herb frequencies were summarized at the prescription level, with the top 8 herbs displayed by default.',
    '按处方药物共现关系构建药对网络，默认展示共现频次最高的前 8 组药对。': 'The herb-pair network was built from prescription-level co-occurrence, with the top 8 pairs displayed by default.',
    '按三联药组支持度和置信度生成规则图，默认展示支持度最高的前 6 组。': 'The rule plot was generated from triplet support and confidence, with the top 6 rule sets displayed by default.',
    '按真实频次最高的核心药组计算完整覆盖、达标覆盖、部分覆盖和低覆盖情况；当核心药不足 9 味时不建议生成该图。': 'Full, qualified, partial, and low coverage were calculated from the most frequent core herb set; figure generation is not recommended when fewer than 9 core herbs are identifiable.',
    '按处方药物出现频次汇总，默认展示频次最高的前 10 味药物。': 'Herb frequencies were summarized at the prescription level, with the top 10 herbs displayed by default.',
    '按高频药对和三联药组联合展示，默认展示前 10 条组合结果。': 'Frequent herb pairs and triplets were displayed jointly, with the top 10 combination results shown by default.',
    '按核心药组覆盖情况展示完整覆盖、达标覆盖、部分覆盖和低覆盖的处方数与占比。': 'Counts and proportions of full, qualified, partial, and low coverage were reported for the core herb set.'
  };
  if (exactMap[normalized]) {
    return exactMap[normalized];
  }
  let translated = applyDraftDictionary(normalized, draftTableTermTranslations);
  translated = applyDraftDictionary(translated, draftSyndromeTranslations);
  translated = applyDraftDictionary(translated, draftHerbTranslations);
  translated = translated
    .replace(/：/g, ': ')
    .replace(/；/g, '; ')
    .replace(/，/g, ', ')
    .replace(/、/g, ', ')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace('共纳入 ', 'A total of ')
    .replace(' 张可识别处方参与覆盖计算。', ' eligible prescriptions were included in the coverage analysis.')
    .replace('达标覆盖定义为至少包含 ', 'Qualified coverage was defined as prescriptions containing at least ')
    .replace(' 味核心药。', ' core herbs.')
    .replace('核心药组按真实频次前 ', 'The core herb set was automatically identified from the top ')
    .replace(' 味药自动识别。', ' herbs by observed frequency.');
  return translated.replace(/\s+/g, ' ').trim();
}

function applyDraftDictionary(source: string, dictionary: Record<string, string>) {
  return Object.entries(dictionary)
    .sort((left, right) => right[0].length - left[0].length)
    .reduce((current, [from, to]) => current.split(from).join(to), source);
}

function formatDateTime(date: Date) {
  return date.toLocaleString('zh-CN', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function normalizeTaskStatus(status?: string) {
  if (status === 'queued' || status === 'running' || status === 'completed' || status === 'failed') {
    return status;
  }
  return '';
}

function statusText(status?: string) {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '分析中';
  if (status === 'completed') return '已完成';
  if (status === 'failed') return '失败';
  return '未开始';
}

function shortChartLabel(label: string, limit = 6) {
  const normalized = (label || '').trim();
  if (normalized.length <= limit) {
    return normalized;
  }
  return `${normalized.slice(0, limit)}…`;
}

function formatChartValue(value: number) {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return value >= 100 ? `${Math.round(value)}` : `${value}`;
}

function barRect(preview: PaperGenerationChartPreview, index: number) {
  const items = preview.data.slice(0, 8);
  const datum = items[index];
  const maxValue = Math.max(...items.map((item) => item.value), 1);
  const chartLeft = 54;
  const chartWidth = 216;
  const gap = 8;
  const width = Math.max(16, (chartWidth - gap * (items.length - 1)) / Math.max(items.length, 1));
  const height = Math.max(8, (datum.value / maxValue) * 96);
  const x = chartLeft + index * (width + gap);
  const y = 148 - height;
  return { x, y, width, height };
}

function barClass(index: number) {
  const classes = ['bar-primary', 'bar-secondary', 'bar-tertiary', 'bar-primary', 'bar-soft'];
  return classes[index % classes.length];
}

function bubbleClass(index: number) {
  const classes = ['bubble-one', 'bubble-two', 'bubble-three', 'bubble-four', 'bubble-five'];
  return classes[index % classes.length];
}

function bubbleRadius(datum: PaperGenerationChartPreview['data'][number]) {
  return Math.max(12, Math.min(26, Math.sqrt(Math.max(datum.value, 1)) * 4.8));
}

function bubbleY(datum: PaperGenerationChartPreview['data'][number]) {
  const secondary = Number(datum.secondaryValue ?? 50);
  return 140 - Math.min(90, Math.max(10, secondary));
}

function networkNodes(preview: PaperGenerationChartPreview) {
  const items = preview.data.slice(0, 8);
  const maxValue = Math.max(...items.map((item) => item.value), 1);
  const centerX = 160;
  const centerY = 88;
  const radius = 56;
  return items.map((item, index) => {
    const angle = (Math.PI * 2 * index) / Math.max(items.length, 1) - Math.PI / 2;
    return {
      label: item.label,
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      r: 10 + (item.value / maxValue) * 10
    };
  });
}

function networkLines(preview: PaperGenerationChartPreview) {
  const nodes = networkNodes(preview);
  const nodeMap = new Map(nodes.map((node) => [node.label, node] as const));
  return preview.edges
    .map((edge) => {
      const source = nodeMap.get(edge.source);
      const target = nodeMap.get(edge.target);
      if (!source || !target) {
        return null;
      }
      return {
        ...edge,
        x1: source.x,
        y1: source.y,
        x2: target.x,
        y2: target.y
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

function createUploadId() {
  uploadCounter += 1;
  return `paper-upload-${uploadCounter}`;
}

function toggleSelection(target: string[], key: string) {
  return target.includes(key) ? target.filter((item) => item !== key) : [...target, key];
}

function toggleMethod(key: string) {
  selectedMethodKeys.value = toggleSelection(selectedMethodKeys.value, key);
  markPaperDirty('统计规划已调整，请重新点击“智能论文生成”。');
}

function toggleChart(key: string) {
  selectedChartKeys.value = toggleSelection(selectedChartKeys.value, key);
  markPaperDirty('统计规划已调整，请重新点击“智能论文生成”。');
}

function toggleTable(key: string) {
  selectedTableKeys.value = toggleSelection(selectedTableKeys.value, key);
  markPaperDirty('统计规划已调整，请重新点击“智能论文生成”。');
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement | null;
  const files = Array.from(input?.files ?? []);
  if (!files.length) return;
  const { validFiles, oversizedFiles } = splitResearchUploadFilesBySize(files);
  if (oversizedFiles.length) {
    ElMessage.error(buildResearchUploadLimitMessage('数据文件', oversizedFiles));
  }
  if (!validFiles.length) {
    if (input) {
      input.value = '';
    }
    return;
  }

  uploadedFiles.value = [
    ...uploadedFiles.value,
    ...validFiles.map((file) => ({
      id: createUploadId(),
      file,
      name: file.name,
      sizeLabel: formatResearchUploadFileSize(file.size)
    }))
  ];
  historyUploadedFileCount.value = 0;

  if (input) {
    input.value = '';
  }
  markPlanDirty('数据文件已更新，请重新生成统计分析方法和图表规划。');
}

function removeUpload(id: string) {
  uploadedFiles.value = uploadedFiles.value.filter((item) => item.id !== id);
  if (!uploadedFiles.value.length) {
    historyUploadedFileCount.value = 0;
  }
  markPlanDirty('数据文件已更新，请重新生成统计分析方法和图表规划。');
}

function clearUploads() {
  uploadedFiles.value = [];
  historyUploadedFileCount.value = 0;
  markPlanDirty('数据文件已清空，请重新上传后再生成统计规划。');
}

function resetSelectionsToDefault() {
  selectedMethodKeys.value = methodLibrary.filter((item) => item.defaultSelected).map((item) => item.key);
  selectedChartKeys.value = chartLibrary.filter((item) => item.defaultSelected).map((item) => item.key);
  selectedTableKeys.value = tableLibrary.filter((item) => item.defaultSelected).map((item) => item.key);
}

function resetWorkspace() {
  researchTitle.value = defaultResearchTitle;
  uploadedFiles.value = [];
  historyUploadedFileCount.value = 0;
  resetSelectionsToDefault();
  activeDraftTab.value = 'cn';
  planWorkspaceTab.value = 'figure';
  paperResultView.value = 'word';
  chartPreviewDialogVisible.value = false;
  chartPreviewDialogItem.value = null;
  chartDataScopeDrafts.value = {};
  chartRegeneratingMap.value = {};
  tableDataScopeDrafts.value = {};
  tableRegeneratingMap.value = {};
  lastGeneratedAt.value = formatDateTime(new Date());
  planLoading.value = false;
  paperLoading.value = false;
  planGenerated.value = false;
  paperGenerated.value = false;
  currentResultStage.value = 'plan';
  planTaskId.value = '';
  draftTaskId.value = '';
  planResult.value = null;
  draftResult.value = null;
  selectedHistoryTaskId.value = '';
  planStatusMessage.value = '请先输入研究课题并上传数据文件，再生成统计分析方法和图表规划。';
  paperStatusMessage.value = '请先完成统计分析方法和图表规划，再点击“智能论文生成”。';
}

const POLL_INTERVAL_MS = 1500;
const HISTORY_TASK_POLL_INTERVAL_MS = 2200;
let historyTaskPollingTimer: number | null = null;

function stopHistoryTaskPolling() {
  if (historyTaskPollingTimer !== null) {
    window.clearTimeout(historyTaskPollingTimer);
    historyTaskPollingTimer = null;
  }
}

function scheduleHistoryTaskPolling(taskId: string) {
  stopHistoryTaskPolling();
  historyTaskPollingTimer = window.setTimeout(() => {
    void refreshOpenedHistoryTask(taskId);
  }, HISTORY_TASK_POLL_INTERVAL_MS);
}

async function runPlanAnalysis() {
  if (!researchTitle.value.trim()) {
    ElMessage.warning('请先输入研究课题。');
    return;
  }
  if (!uploadedFiles.value.length) {
    ElMessage.warning('请先上传数据文件。');
    return;
  }
  stopHistoryTaskPolling();
  planLoading.value = true;
  currentResultStage.value = 'plan';
  planWorkspaceTab.value = 'figure';
  planStatusMessage.value = '正在提交统计分析方法和图表规划任务。';
  planGenerated.value = false;
  planResult.value = null;
  chartDataScopeDrafts.value = {};
  chartRegeneratingMap.value = {};
  tableDataScopeDrafts.value = {};
  tableRegeneratingMap.value = {};
  paperGenerated.value = false;
  draftResult.value = null;
  draftTaskId.value = '';
  paperStatusMessage.value = '请在确认统计规划后再点击“智能论文生成”。';
  try {
    const submitResult = await submitPaperGenerationPlanTask(
      researchTitle.value.trim(),
      uploadedFiles.value.map((item) => item.file)
    );
    planTaskId.value = submitResult.taskId;
    selectedHistoryTaskId.value = submitResult.taskId;
    await loadHistoryTasks();
    const task = await pollPlanTask(submitResult.taskId);
    if (!task.result) {
      throw new Error('统计规划任务已结束，但未返回结果。');
    }
    planResult.value = task.result;
    selectedMethodKeys.value = [...task.result.recommendedMethodKeys];
    selectedChartKeys.value = [...task.result.recommendedChartKeys];
    selectedTableKeys.value = [...task.result.recommendedTableKeys];
    planGenerated.value = true;
    planWorkspaceTab.value = 'figure';
    paperResultView.value = 'word';
    lastGeneratedAt.value = task.result.generatedAt || formatDateTime(new Date());
    planStatusMessage.value = task.message || '统计分析方法和图表规划已生成，请在右侧确认并勾选方法、图表和统计表。';
    await loadHistoryTasks();
    ElMessage.success('统计分析方法和图表规划已生成');
  } catch (error) {
    const message = error instanceof Error ? error.message : '统计分析方法和图表规划生成失败';
    planStatusMessage.value = message;
    ElMessage.error(message);
  } finally {
    await loadHistoryTasks();
    planLoading.value = false;
  }
}

async function runPaperGeneration() {
  if (!planGenerated.value) {
    ElMessage.warning('请先完成统计分析方法和图表规划。');
    return;
  }
  if (!selectedMethods.value.length || (!selectedCharts.value.length && !selectedTables.value.length)) {
    ElMessage.warning('请至少保留统计方法，并选择图表或统计表后再生成论文。');
    return;
  }
  stopHistoryTaskPolling();
  paperLoading.value = true;
  currentResultStage.value = 'paper';
  paperStatusMessage.value = '正在提交智能论文生成任务。';
  try {
    const submitResult = await submitPaperGenerationDraftTask({
      planTaskId: planTaskId.value,
      researchTitle: researchTitle.value.trim() || defaultResearchTitle,
      selectedMethodKeys: [...selectedMethodKeys.value],
      selectedChartKeys: [...selectedChartKeys.value],
      selectedTableKeys: [...selectedTableKeys.value]
    });
    draftTaskId.value = submitResult.taskId;
    selectedHistoryTaskId.value = planTaskId.value;
    await loadHistoryTasks();
    const task = await pollDraftTask(submitResult.taskId);
    if (!task.result) {
      throw new Error('论文生成任务已结束，但未返回结果。');
    }
    draftResult.value = task.result;
    paperGenerated.value = true;
    paperResultView.value = 'word';
    lastGeneratedAt.value = task.result.generatedAt || formatDateTime(new Date());
    paperStatusMessage.value = task.message || '论文初稿已生成，可在右侧查看结构化分析与正文预览。';
    await loadHistoryTasks();
    ElMessage.success('智能论文生成已完成');
  } catch (error) {
    const message = error instanceof Error ? error.message : '智能论文生成失败';
    paperStatusMessage.value = message;
    ElMessage.error(message);
  } finally {
    await loadHistoryTasks();
    paperLoading.value = false;
  }
}

function markPlanDirty(message: string) {
  historyUploadedFileCount.value = uploadedFiles.value.length ? 0 : historyUploadedFileCount.value;
  planGenerated.value = false;
  paperGenerated.value = false;
  currentResultStage.value = 'plan';
  planTaskId.value = '';
  draftTaskId.value = '';
  planResult.value = null;
  draftResult.value = null;
  chartPreviewDialogVisible.value = false;
  chartPreviewDialogItem.value = null;
  chartDataScopeDrafts.value = {};
  chartRegeneratingMap.value = {};
  tableDataScopeDrafts.value = {};
  tableRegeneratingMap.value = {};
  planStatusMessage.value = message;
  paperStatusMessage.value = '请先完成统计分析方法和图表规划，再点击“智能论文生成”。';
}

function markPaperDirty(message: string) {
  if (!planGenerated.value) {
    return;
  }
  paperGenerated.value = false;
  draftTaskId.value = '';
  draftResult.value = null;
  currentResultStage.value = 'plan';
  paperStatusMessage.value = message;
}

async function loadHistoryTasks() {
  historyLoading.value = true;
  try {
    historyTasks.value = await fetchPaperGenerationTasks();
  } catch (error) {
    console.error(error);
  } finally {
    historyLoading.value = false;
  }
}

function readLastOpenedPaperTaskId() {
  try {
    return window.sessionStorage.getItem(LAST_OPENED_PAPER_TASK_KEY) || '';
  } catch (error) {
    console.error(error);
    return '';
  }
}

function persistLastOpenedPaperTaskId(taskId: string) {
  try {
    if (!taskId) {
      window.sessionStorage.removeItem(LAST_OPENED_PAPER_TASK_KEY);
      return;
    }
    window.sessionStorage.setItem(LAST_OPENED_PAPER_TASK_KEY, taskId);
  } catch (error) {
    console.error(error);
  }
}

async function refreshOpenedHistoryTask(taskId: string) {
  try {
    await loadHistoryTasks();
    const latestTask = historyTasks.value.find(
      (item) => item.taskId === taskId || item.planTaskId === taskId || item.draftTaskId === taskId
    );
    if (!latestTask) {
      stopHistoryTaskPolling();
      return;
    }
    await openHistoryTask(latestTask, { enablePolling: true });
  } catch (error) {
    console.error(error);
    stopHistoryTaskPolling();
  }
}

async function openHistoryTask(task: PaperHistoryItem, options: { enablePolling?: boolean } = {}) {
  try {
    selectedHistoryTaskId.value = task.taskId;
    persistLastOpenedPaperTaskId(task.taskId);
    suppressResearchTitleWatch.value = true;
    planLoading.value = false;
    paperLoading.value = false;
    uploadedFiles.value = [];
    historyUploadedFileCount.value = parseHistoryUploadedFileCount(task.meta);

    if (task.planTaskId) {
      const planDetail = await fetchPaperGenerationPlanTask(task.planTaskId);
      planTaskId.value = planDetail.taskId;
      planResult.value = planDetail.result;
      planGenerated.value = Boolean(planDetail.result);
      planLoading.value = planDetail.status === 'queued' || planDetail.status === 'running';
      planStatusMessage.value = planDetail.message || planStatusMessage.value;
      if (planDetail.result) {
        planWorkspaceTab.value = 'figure';
        researchTitle.value = planDetail.result.researchTitle || researchTitle.value;
        lastGeneratedAt.value = planDetail.result.generatedAt || lastGeneratedAt.value;
        selectedMethodKeys.value = [...planDetail.result.recommendedMethodKeys];
        selectedChartKeys.value = [...planDetail.result.recommendedChartKeys];
        selectedTableKeys.value = [...planDetail.result.recommendedTableKeys];
      }
    }

    if (task.draftTaskId) {
      const draftDetail = await fetchPaperGenerationDraftTask(task.draftTaskId);
      draftTaskId.value = draftDetail.taskId;
      draftResult.value = draftDetail.result;
      paperGenerated.value = Boolean(draftDetail.result);
      paperLoading.value = draftDetail.status === 'queued' || draftDetail.status === 'running';
      paperStatusMessage.value = draftDetail.message || paperStatusMessage.value;
      if (draftDetail.request?.selectedMethodKeys?.length) {
        selectedMethodKeys.value = [...draftDetail.request.selectedMethodKeys];
      }
      if (draftDetail.request?.selectedChartKeys?.length) {
        selectedChartKeys.value = [...draftDetail.request.selectedChartKeys];
      }
      if (draftDetail.request?.selectedTableKeys?.length) {
        selectedTableKeys.value = [...draftDetail.request.selectedTableKeys];
      }
      if (draftDetail.result) {
        researchTitle.value = draftDetail.result.researchTitle || researchTitle.value;
        lastGeneratedAt.value = draftDetail.result.generatedAt || lastGeneratedAt.value;
        currentResultStage.value = 'paper';
        paperResultView.value = 'word';
      } else {
        currentResultStage.value = 'plan';
      }
      if (options.enablePolling && (planLoading.value || paperLoading.value)) {
        scheduleHistoryTaskPolling(task.taskId);
      } else {
        stopHistoryTaskPolling();
      }
      return;
    }

    paperGenerated.value = false;
    draftTaskId.value = '';
    draftResult.value = null;
    currentResultStage.value = 'plan';
    if (options.enablePolling && (planLoading.value || paperLoading.value)) {
      scheduleHistoryTaskPolling(task.taskId);
    } else {
      stopHistoryTaskPolling();
    }
  } catch (error) {
    console.error(error);
    stopHistoryTaskPolling();
    ElMessage.error(error instanceof Error ? error.message : '读取历史任务失败');
  } finally {
    suppressResearchTitleWatch.value = false;
  }
}

async function openHistoryTaskById(taskId: string) {
  const task = historyTasks.value.find((item) => item.taskId === taskId);
  if (!task) {
    ElMessage.warning('未找到对应历史任务');
    return;
  }
  await openHistoryTask(task);
}

async function removeHistoryTask(task: PaperHistoryItem) {
  try {
    await deletePaperGenerationTask(task.planTaskId || task.taskId);
    if (selectedHistoryTaskId.value === task.taskId) {
      persistLastOpenedPaperTaskId('');
      selectedHistoryTaskId.value = '';
      historyUploadedFileCount.value = 0;
      planTaskId.value = '';
      planResult.value = null;
      chartDataScopeDrafts.value = {};
      chartRegeneratingMap.value = {};
      tableDataScopeDrafts.value = {};
      tableRegeneratingMap.value = {};
      draftTaskId.value = '';
      draftResult.value = null;
      planGenerated.value = false;
      paperGenerated.value = false;
      currentResultStage.value = 'plan';
      resetSelectionsToDefault();
    }
    await loadHistoryTasks();
    ElMessage.success('历史任务已删除');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '删除历史任务失败');
  }
}

async function removeHistoryTaskById(taskId: string) {
  const task = historyTasks.value.find((item) => item.taskId === taskId);
  if (!task) {
    ElMessage.warning('未找到对应历史任务');
    return;
  }
  await removeHistoryTask(task);
}

async function pollPlanTask(taskId: string) {
  while (true) {
    const task = await fetchPaperGenerationPlanTask(taskId);
    planStatusMessage.value = task.message || planStatusMessage.value;
    if (task.status === 'completed') {
      await loadHistoryTasks();
      return task;
    }
    if (task.status === 'failed') {
      await loadHistoryTasks();
      throw new Error(task.message || '统计分析方法和图表规划生成失败');
    }
    await loadHistoryTasks();
    await delay(POLL_INTERVAL_MS);
  }
}

async function pollDraftTask(taskId: string) {
  while (true) {
    const task = await fetchPaperGenerationDraftTask(taskId);
    paperStatusMessage.value = task.message || paperStatusMessage.value;
    if (task.status === 'completed') {
      await loadHistoryTasks();
      return task;
    }
    if (task.status === 'failed') {
      await loadHistoryTasks();
      throw new Error(task.message || '智能论文生成失败');
    }
    await loadHistoryTasks();
    await delay(POLL_INTERVAL_MS);
  }
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function joinLabels(labels: string[], fallback: string) {
  return labels.length ? labels.join('、') : fallback;
}

function translateMethod(key: string) {
  switch (key) {
    case 'descriptive':
      return 'descriptive statistics';
    case 'syndrome_compare':
      return 'Fisher exact test / chi-square test';
    case 'formula_pattern':
      return 'prescription pattern mining';
    case 'association_network':
      return 'association rules and co-occurrence network analysis';
    case 'core_coverage':
      return 'core formula coverage analysis';
    case 'sensitivity':
      return 'sensitivity analysis';
    default:
      return key;
  }
}

function sectionsToText(title: string, sections: SectionItem[]) {
  return [title, '', ...sections.flatMap((section) => [section.title, ...section.paragraphs, ''])].join('\n');
}

async function copyText(label: string, text: string) {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success(`${label}已复制到剪贴板`);
  } catch (error) {
    console.error(error);
    ElMessage.error('复制失败，请检查浏览器剪贴板权限');
  }
}

function copyPlanText() {
  void copyText('统计分析与图表规划方案', sectionsToText('统计分析与图表规划方案', planSections.value));
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildWordLikeHtml(title: string, sections: SectionItem[]) {
  const body = sections
    .map(
      (section) => `
        <section style="margin-bottom:20px;">
          <h2 style="font-size:18px;margin:0 0 10px;color:#1f3344;">${escapeHtml(section.title)}</h2>
          ${section.paragraphs
            .map(
              (paragraph) =>
                `<p style="font-size:13px;line-height:1.8;color:#334a5b;margin:0 0 8px;">${escapeHtml(paragraph)}</p>`
            )
            .join('')}
        </section>
      `
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
      </head>
      <body style="font-family:'PingFang SC','Microsoft YaHei',sans-serif;padding:28px 34px;color:#213547;">
        <h1 style="font-size:24px;margin:0 0 18px;color:#162431;">${escapeHtml(title)}</h1>
        ${body}
      </body>
    </html>
  `;
}

function sanitizeFileName(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, '-');
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

function downloadDocument(fileName: string, title: string, sections: SectionItem[]) {
  const html = buildWordLikeHtml(title, sections);
  const blob = new Blob([html], { type: 'application/msword;charset=utf-8' });
  triggerBlobDownload(blob, sanitizeFileName(fileName));
}

function downloadPlanDoc() {
  void downloadPlanDocx();
}

function downloadChineseDraft() {
  void downloadDraftDocx('cn');
}

function downloadSciDraft() {
  void downloadDraftDocx('sci');
}

function downloadCurrentDraft() {
  if (activeDraftTab.value === 'cn') {
    downloadChineseDraft();
    return;
  }
  downloadSciDraft();
}

async function downloadPlanDocx() {
  if (!planGenerated.value || !planResult.value) {
    ElMessage.warning('请先完成统计分析方法和图表规划。');
    return;
  }
  try {
    const { blob, fileName } = await exportPaperGenerationPlanDocx({
      researchTitle: researchTitle.value.trim() || defaultResearchTitle,
      result: planResult.value
    });
    triggerBlobDownload(blob, sanitizeFileName(fileName));
    ElMessage.success('统计分析方法和图表规划已下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '统计分析方法和图表规划下载失败');
  }
}

async function downloadDraftDocx(draftType: 'cn' | 'sci') {
  if (!paperGenerated.value || !draftResult.value) {
    ElMessage.warning('请先完成智能论文生成。');
    return;
  }
  try {
    const { blob, fileName } = await exportPaperGenerationDraftDocx({
      researchTitle: researchTitle.value.trim() || defaultResearchTitle,
      draftType,
      result: draftResult.value,
      chartPreviews: availableChartPreviews.value,
      tablePreviews: availableTablePreviews.value
    });
    triggerBlobDownload(blob, sanitizeFileName(fileName));
    ElMessage.success(draftType === 'sci' ? 'SCI 论文初稿已下载' : '中文期刊论文初稿已下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '论文初稿下载失败');
  }
}

onMounted(() => {
  void (async () => {
    await loadHistoryTasks();
    const lastTaskId = readLastOpenedPaperTaskId();
    const restoreTask =
      historyTasks.value.find((item) => item.taskId === lastTaskId)
      || historyTasks.value.find((item) => item.draftTaskId || item.planTaskId)
      || null;
    if (restoreTask) {
      await openHistoryTask(restoreTask);
    }
  })();
});

onBeforeUnmount(() => {
  stopHistoryTaskPolling();
});

watch(
  () => researchTitle.value,
  (value, previousValue) => {
    if (suppressResearchTitleWatch.value) {
      return;
    }
    if (previousValue !== undefined && value !== previousValue) {
      markPlanDirty('研究课题已更新，请重新生成统计分析方法和图表规划。');
    }
  }
);
</script>

<style scoped>
.paper-agent-page {
  min-height: 100vh;
  padding: 12px;
  background: linear-gradient(180deg, #f5f6f8 0%, #edf2f7 100%);
}

.paper-agent-shell {
  width: min(1560px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.panel.light {
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.paper-agent-topbar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
}

.paper-agent-topbar-main {
  max-width: 900px;
}

.paper-agent-eyebrow,
.paper-agent-section-eyebrow {
  color: #5e7389;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.paper-agent-topbar h1 {
  margin: 2px 0 4px;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.paper-agent-topbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 6px;
}

.paper-agent-layout {
  display: grid;
  grid-template-columns: 392px minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.paper-agent-sidebar,
.paper-agent-stage {
  padding: 14px;
}

.paper-agent-sidebar {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-sidebar-head,
.paper-agent-stage-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.paper-agent-sidebar-head h2,
.paper-agent-stage-head h2 {
  margin: 4px 0 0;
  font-size: 20px;
  color: #1c2f42;
}

.paper-agent-results-panel {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.paper-agent-results-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
}

.paper-agent-results-head h2 {
  margin: 4px 0 0;
  font-size: 20px;
  color: #1c2f42;
}

.paper-agent-results-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.paper-agent-intake-card,
.paper-agent-run-card,
.paper-agent-status-card,
.paper-agent-history-card,
.paper-agent-template-card,
.paper-agent-advice-card,
.paper-agent-output-section {
  padding: 14px;
  border-radius: 12px;
  background: rgba(247, 249, 252, 0.86);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.paper-agent-intake-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.paper-agent-intake-block + .paper-agent-intake-block {
  padding-top: 16px;
  border-top: 1px solid rgba(28, 53, 82, 0.08);
}

.paper-agent-block-title {
  margin-bottom: 10px;
  color: #23415a;
  font-size: 14px;
  font-weight: 800;
}

.paper-agent-topic-note,
.paper-agent-summary-copy,
.paper-agent-empty-copy,
.paper-agent-generated-note {
  color: #617484;
  font-size: 13px;
  line-height: 1.8;
}

.paper-agent-topic-note {
  margin-top: 10px;
}

.paper-agent-step-label {
  font-size: 13px;
  font-weight: 700;
  color: #35536d;
}

.paper-agent-run-button {
  width: 100%;
  margin-top: 8px;
}

.paper-agent-task-note {
  margin-top: 10px;
  color: #617484;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-insert-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 12px;
}

.paper-agent-insert-chart-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-insert-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.paper-agent-insert-summary {
  width: 100%;
  padding: 10px 12px 9px;
  border-radius: 12px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: rgba(255, 255, 255, 0.92);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-insert-summary-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.paper-agent-insert-summary-top strong {
  color: #24374a;
  font-size: 13px;
  line-height: 1.35;
}

.paper-agent-upload-actions,
.paper-agent-stage-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.paper-agent-hidden-input {
  display: none;
}

.paper-agent-upload-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.paper-agent-upload-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(57, 77, 90, 0.08);
}

.paper-agent-upload-item-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.paper-agent-upload-item-main strong {
  color: #213547;
  font-size: 13px;
  word-break: break-all;
}

.paper-agent-upload-item-main span {
  color: #6d8192;
  font-size: 12px;
}

.paper-agent-upload-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 10px;
  background: rgba(221, 92, 68, 0.12);
  color: #b44d36;
  cursor: pointer;
}

.paper-agent-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.paper-agent-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(225, 231, 238, 0.72);
  color: #5d7085;
  font-size: 12px;
  font-weight: 700;
}

.paper-agent-chip.soft {
  background: rgba(221, 109, 68, 0.1);
  color: #9e5c3f;
}

.paper-agent-chip-method {
  background: rgba(47, 95, 143, 0.08);
  color: #35536d;
  min-height: 22px;
  padding: 0 9px;
  font-size: 11px;
}

.paper-agent-template-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-template-item strong {
  display: block;
  color: #20384d;
  font-size: 13px;
}

.paper-agent-template-item p {
  margin: 4px 0 0;
  color: #6a7d8d;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-main {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-report-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-plan-overview {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-plan-summary-card {
  padding: 14px 18px 12px;
  border-radius: 16px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background:
    linear-gradient(135deg, rgba(217, 111, 68, 0.08), rgba(255, 255, 255, 0.98)),
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 253, 0.98));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-plan-summary-body h3 {
  margin: 6px 0 0;
  color: #24374a;
  font-size: 20px;
  line-height: 1.35;
}

.paper-agent-plan-summary-note {
  margin: 6px 0 0;
  color: #647382;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-plan-summary-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  min-width: 0;
  flex-wrap: wrap;
}

.paper-agent-plan-summary-methods {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 0;
  flex-wrap: wrap;
}

.paper-agent-plan-summary-method-label {
  flex-shrink: 0;
  color: #24415a;
  font-size: 12px;
  font-weight: 800;
}

.paper-agent-plan-summary-card .paper-agent-chip-row {
  margin-top: 0;
}

.paper-agent-chip-row-compact {
  gap: 6px;
}

.paper-agent-method-summary-card {
  padding: 12px 16px;
  border-radius: 16px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 253, 0.98));
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-method-summary-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.paper-agent-method-summary-main {
  min-width: 0;
}

.paper-agent-method-summary-head p {
  margin: 2px 0 0;
  color: #687b8c;
  font-size: 12px;
  line-height: 1.6;
}

.paper-agent-method-summary-side {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.paper-agent-plan-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.paper-agent-plan-metrics.autonomy {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.paper-agent-plan-tabs {
  margin-top: 2px;
}

.paper-agent-custom-chart-card {
  margin-bottom: 14px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 253, 0.98));
  display: grid;
  gap: 12px;
}

.paper-agent-custom-chart-head p {
  margin: 4px 0 0;
  color: #687b8c;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-custom-chart-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.paper-agent-custom-chart-field {
  display: grid;
  gap: 8px;
}

.paper-agent-custom-chart-actions {
  display: flex;
  justify-content: flex-start;
}

.paper-agent-plan-style-head {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}

.paper-agent-pick-head.compact {
  margin-top: 8px;
}

.paper-agent-style-switch {
  flex-shrink: 0;
}

.paper-agent-style-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.paper-agent-style-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.paper-agent-style-label {
  color: #647688;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.paper-agent-plan-board {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.paper-agent-plan-board-autonomy {
  grid-template-columns: 1fr;
  gap: 10px;
  align-items: start;
}

.paper-agent-plan-board-autonomy .paper-agent-plan-panel {
  gap: 10px;
}

.paper-agent-plan-board-autonomy .paper-agent-section-title {
  font-size: 16px;
  line-height: 1.3;
}

.paper-agent-plan-board-autonomy .paper-agent-plan-metrics {
  gap: 6px;
}

.paper-agent-plan-board-autonomy .paper-agent-meta-card {
  padding: 10px 12px;
  min-height: 74px;
  gap: 4px;
}

.paper-agent-plan-board-autonomy .paper-agent-meta-card span {
  font-size: 11px;
  line-height: 1.2;
}

.paper-agent-plan-board-autonomy .paper-agent-meta-card strong {
  font-size: 14px;
  line-height: 1.35;
}

.paper-agent-plan-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-section-title {
  margin: 0;
  color: #1f3043;
  font-size: 18px;
  line-height: 1.35;
  font-weight: 800;
}

.paper-agent-section-title-compact {
  font-size: 14px;
}

.paper-agent-pending-card {
  padding: 18px;
  border-radius: 12px;
  border: 1px dashed rgba(28, 53, 82, 0.16);
  background: rgba(247, 249, 252, 0.68);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.paper-agent-pending-card h3 {
  margin: 0;
  color: #1f3043;
  font-size: 20px;
}

.paper-agent-pending-card p {
  margin: 0;
  color: #667788;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-stage {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.paper-agent-inline-tag {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(52, 143, 129, 0.12);
  color: #2e6c61;
  font-size: 12px;
  font-weight: 700;
}

.paper-agent-advice-card {
  background: linear-gradient(135deg, rgba(217, 111, 68, 0.1), rgba(255, 255, 255, 0.98));
}

.paper-agent-advice-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(320px, 0.8fr);
  gap: 18px;
  align-items: start;
}

.paper-agent-advice-kicker {
  color: #9f5d3f;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.paper-agent-advice-card h3 {
  margin: 6px 0 0;
  font-size: 20px;
  color: #24374a;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.paper-agent-advice-card p {
  margin: 8px 0 0;
  color: #647382;
  font-size: 13px;
  line-height: 1.72;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.paper-agent-method-summary-card .paper-agent-chip-row {
  margin-top: 0;
}

.paper-agent-pick-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-pick-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.paper-agent-pick-head.preview {
  margin: 10px 0 12px;
}

.paper-agent-pick-head p {
  margin: 4px 0 0;
  color: #687b8c;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-pick-grid,
.paper-agent-table-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.paper-agent-compact-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.paper-agent-plan-board-autonomy .paper-agent-field-grid {
  gap: 8px;
}

.paper-agent-field-item {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: rgba(250, 252, 253, 0.92);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-plan-board-autonomy .paper-agent-field-item {
  padding: 12px;
  border-radius: 12px;
  gap: 6px;
}

.paper-agent-field-item.detected {
  border-color: rgba(47, 95, 143, 0.14);
}

.paper-agent-field-item.derived {
  border-color: rgba(52, 143, 129, 0.18);
  background: linear-gradient(135deg, rgba(52, 143, 129, 0.08), rgba(255, 255, 255, 0.98));
}

.paper-agent-field-item.missing {
  border-color: rgba(217, 111, 68, 0.18);
  background: linear-gradient(135deg, rgba(217, 111, 68, 0.08), rgba(255, 255, 255, 0.98));
}

.paper-agent-field-item-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.paper-agent-field-item-head strong {
  color: #203346;
  font-size: 15px;
}

.paper-agent-plan-board-autonomy .paper-agent-field-item-head strong {
  font-size: 14px;
}

.paper-agent-field-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  background: rgba(57, 77, 90, 0.08);
  color: #667988;
}

.paper-agent-field-pill.detected {
  background: rgba(47, 95, 143, 0.1);
  color: #35536d;
}

.paper-agent-field-pill.derived {
  background: rgba(52, 143, 129, 0.12);
  color: #2f6e64;
}

.paper-agent-field-pill.missing {
  background: rgba(217, 111, 68, 0.12);
  color: #9d5d40;
}

.paper-agent-field-role {
  color: #446174;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.7;
}

.paper-agent-plan-board-autonomy .paper-agent-field-role {
  font-size: 11px;
  line-height: 1.55;
}

.paper-agent-field-item p {
  margin: 0;
  color: #667988;
  font-size: 13px;
  line-height: 1.75;
}

.paper-agent-plan-board-autonomy .paper-agent-field-item p {
  font-size: 12px;
  line-height: 1.65;
}

.paper-agent-field-source {
  color: #7a8d9d;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-plan-board-autonomy .paper-agent-field-source {
  font-size: 11px;
  line-height: 1.55;
}

.paper-agent-action-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-plan-board-autonomy .paper-agent-action-list {
  gap: 8px;
}

.paper-agent-action-item {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 253, 0.98)),
    radial-gradient(circle at top left, rgba(88, 135, 183, 0.08), transparent 36%);
}

.paper-agent-plan-board-autonomy .paper-agent-action-item {
  padding: 12px 14px;
  border-radius: 12px;
}

.paper-agent-action-item p {
  margin: 0;
  color: #5f7485;
  font-size: 13px;
  line-height: 1.85;
}

.paper-agent-plan-board-autonomy .paper-agent-action-item p {
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-figure-review-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-figure-review-card {
  width: 100%;
  padding: 16px;
  border-radius: 16px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: rgba(255, 255, 255, 0.97);
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.paper-agent-figure-review-card:hover {
  transform: translateY(-1px);
  border-color: rgba(47, 95, 143, 0.18);
  box-shadow: 0 8px 18px rgba(32, 45, 64, 0.06);
}

.paper-agent-figure-review-card.selected {
  border-color: rgba(47, 95, 143, 0.34);
  background: linear-gradient(135deg, rgba(47, 95, 143, 0.08), rgba(255, 255, 255, 0.98));
}

.paper-agent-figure-review-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: flex-start;
}

.paper-agent-figure-review-preview {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-figure-review-meta {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.paper-agent-figure-review-meta-item {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: rgba(247, 249, 252, 0.9);
}

.paper-agent-figure-review-meta-item strong {
  display: block;
  color: #24415a;
  font-size: 12px;
  font-weight: 800;
}

.paper-agent-figure-review-meta-item p {
  margin: 6px 0 0;
  color: #667988;
  font-size: 12px;
  line-height: 1.75;
}

.paper-agent-chart-scope-panel {
  margin-top: 12px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: linear-gradient(180deg, rgba(246, 249, 252, 0.96), rgba(255, 255, 255, 0.98));
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-chart-scope-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.paper-agent-chart-scope-head strong {
  color: #24415a;
  font-size: 12px;
  font-weight: 800;
}

.paper-agent-chart-scope-time {
  color: #6e8090;
  font-size: 12px;
  white-space: nowrap;
}

.paper-agent-chart-scope-current {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: rgba(255, 255, 255, 0.86);
}

.paper-agent-chart-scope-current-label {
  display: block;
  color: #5c7284;
  font-size: 12px;
  font-weight: 700;
}

.paper-agent-chart-scope-current p {
  margin: 6px 0 0;
  color: #2d4558;
  font-size: 13px;
  line-height: 1.8;
}

.paper-agent-chart-scope-input :deep(.el-textarea__inner) {
  min-height: 88px !important;
  border-radius: 12px;
  border-color: rgba(57, 77, 90, 0.12);
  background: rgba(255, 255, 255, 0.98);
  color: #2b4255;
  line-height: 1.7;
  box-shadow: none;
}

.paper-agent-chart-scope-input :deep(.el-textarea__inner:focus) {
  border-color: rgba(47, 95, 143, 0.34);
  box-shadow: 0 0 0 1px rgba(47, 95, 143, 0.1);
}

.paper-agent-chart-scope-actions {
  display: flex;
  justify-content: flex-end;
}

.paper-agent-chart-regeneration-error {
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(184, 63, 63, 0.08);
  border: 1px solid rgba(184, 63, 63, 0.14);
  color: #a03a3a;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-figure-review-copy {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.paper-agent-figure-review-copy strong {
  color: #24415a;
  font-size: 12px;
  font-weight: 800;
}

.paper-agent-figure-review-copy p {
  margin: 0;
  color: #667988;
  font-size: 13px;
  line-height: 1.8;
}

.paper-agent-table-preview-panel {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-table-preview-shell {
  overflow-x: auto;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.08);
  background: rgba(255, 255, 255, 0.96);
}

.paper-agent-table-preview-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 520px;
}

.paper-agent-table-preview-table thead {
  background: rgba(241, 246, 251, 0.96);
}

.paper-agent-table-preview-table th,
.paper-agent-table-preview-table td {
  padding: 11px 12px;
  border-bottom: 1px solid rgba(57, 77, 90, 0.08);
  text-align: left;
  color: #2b4255;
  font-size: 13px;
  line-height: 1.65;
  vertical-align: top;
}

.paper-agent-table-preview-table th {
  color: #24415a;
  font-weight: 800;
  white-space: nowrap;
}

.paper-agent-table-preview-table tbody tr:last-child td {
  border-bottom: none;
}

.paper-agent-compact-option {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 14px;
  align-items: flex-start;
  width: 100%;
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: rgba(255, 255, 255, 0.96);
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.paper-agent-compact-option:hover {
  transform: translateY(-1px);
  border-color: rgba(47, 95, 143, 0.18);
  box-shadow: 0 8px 18px rgba(32, 45, 64, 0.06);
}

.paper-agent-compact-option.selected {
  border-color: rgba(47, 95, 143, 0.34);
  background: linear-gradient(135deg, rgba(47, 95, 143, 0.08), rgba(255, 255, 255, 0.98));
}

.paper-agent-compact-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.paper-agent-compact-title-row h3 {
  margin: 0;
  color: #22384b;
  font-size: 16px;
}

.paper-agent-compact-main p {
  margin: 0;
  color: #667988;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-compact-side {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 72px;
  padding-top: 2px;
}

.paper-agent-chart-preview-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.paper-agent-chart-preview-card {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: rgba(255, 255, 255, 0.96);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.paper-agent-chart-preview-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.paper-agent-chart-preview-code {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(47, 95, 143, 0.1);
  color: #2d5270;
  font-size: 11px;
  font-weight: 800;
}

.paper-agent-chart-preview-head h3 {
  margin: 8px 0 0;
  color: #22384b;
  font-size: 16px;
}

.paper-agent-chart-preview-tag {
  color: #6e8193;
  font-size: 12px;
  font-weight: 700;
}

.paper-agent-chart-preview-canvas {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-radius: 14px;
  border: 1px solid rgba(84, 105, 128, 0.08);
  background:
    radial-gradient(circle at top left, rgba(88, 135, 183, 0.12), transparent 36%),
    linear-gradient(180deg, rgba(246, 249, 252, 0.98), rgba(238, 244, 249, 0.96));
  padding: 10px;
  min-height: 196px;
}

.paper-agent-chart-preview-canvas.embedded {
  min-height: 188px;
  padding: 12px 14px 10px;
}

.paper-agent-chart-preview-canvas.paper-layout {
  padding: 16px 16px 12px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.99), rgba(247, 250, 253, 0.98)),
    radial-gradient(circle at top left, rgba(88, 135, 183, 0.08), transparent 36%);
}

.paper-agent-chart-preview-canvas.paper-layout.sci {
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.995), rgba(250, 251, 253, 0.985)),
    radial-gradient(circle at top left, rgba(93, 112, 140, 0.05), transparent 36%);
}

.paper-agent-chart-svg {
  display: block;
  width: 100%;
  height: 176px;
}

.paper-agent-chart-preview-image {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: 300px;
  margin: 0 auto;
  object-fit: contain;
  border-radius: 10px;
}

.paper-agent-chart-preview-image.dialog {
  max-height: 70vh;
}

.paper-agent-chart-preview-zoom-hint {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(31, 48, 67, 0.72);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.paper-agent-chart-preview-empty {
  min-height: 176px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 18px;
  border-radius: 12px;
  border: 1px dashed rgba(117, 137, 157, 0.42);
  background: rgba(255, 255, 255, 0.75);
  color: #5f7283;
  text-align: center;
}

.paper-agent-chart-preview-empty.compact {
  min-height: 180px;
}

.paper-agent-figure-paper-caption {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(72, 102, 130, 0.14);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.paper-agent-figure-paper-caption strong {
  color: #24374a;
  font-size: 13px;
  line-height: 1.6;
}

.paper-agent-figure-paper-caption p {
  margin: 0;
  color: #677889;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-figure-paper-caption.dialog {
  margin-top: 14px;
}

.paper-agent-chart-dialog-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.paper-agent-chart-dialog-head strong {
  display: block;
  color: #213547;
  font-size: 18px;
  line-height: 1.5;
}

.paper-agent-chart-dialog-head p {
  margin: 6px 0 0;
  color: #677889;
  font-size: 13px;
  line-height: 1.8;
}

.paper-agent-chart-dialog-body {
  padding-top: 4px;
}

.paper-agent-chart-preview-canvas-dialog {
  min-height: 420px;
}

.paper-agent-page :deep(.paper-agent-chart-dialog .el-dialog__body) {
  padding-top: 10px;
}

.paper-agent-chart-preview-empty strong {
  color: #29445b;
  font-size: 14px;
}

.paper-agent-chart-preview-empty span {
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-chart-preview-card p {
  margin: 0;
  color: #667988;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-chart-footnotes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.paper-agent-chart-footnotes span {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: rgba(47, 95, 143, 0.08);
  color: #48677f;
  font-size: 12px;
  line-height: 1.5;
}

.paper-agent-chart-svg .axis-line,
.paper-agent-chart-svg .flow-link,
.paper-agent-chart-svg .network-link {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.paper-agent-chart-svg .axis-line {
  stroke: rgba(104, 129, 154, 0.88);
  stroke-width: 4;
}

.paper-agent-chart-svg .bar-primary {
  fill: rgba(63, 114, 175, 0.88);
}

.paper-agent-chart-svg .bar-secondary {
  fill: rgba(74, 156, 156, 0.82);
}

.paper-agent-chart-svg .bar-tertiary {
  fill: rgba(226, 133, 87, 0.88);
}

.paper-agent-chart-svg .bar-soft {
  fill: rgba(155, 174, 194, 0.8);
}

.paper-agent-chart-svg .flow-node {
  fill: rgba(223, 233, 244, 0.95);
  stroke: rgba(96, 126, 161, 0.9);
  stroke-width: 3;
}

.paper-agent-chart-svg .flow-node.main {
  fill: rgba(204, 224, 245, 0.98);
}

.paper-agent-chart-svg .flow-link {
  stroke: rgba(96, 126, 161, 0.92);
  stroke-width: 5;
}

.paper-agent-chart-svg .flow-value-text,
.paper-agent-chart-svg .flow-label-text,
.paper-agent-chart-svg .network-label-text,
.paper-agent-chart-svg .bubble-label-text,
.paper-agent-chart-svg .bar-label-text {
  font-size: 10px;
  fill: #35536d;
  text-anchor: middle;
  dominant-baseline: middle;
}

.paper-agent-chart-svg .flow-value-text {
  font-size: 13px;
  font-weight: 700;
}

.paper-agent-chart-svg .network-link {
  stroke: rgba(84, 118, 150, 0.8);
  stroke-width: 4;
}

.paper-agent-chart-svg .network-link.soft {
  stroke: rgba(130, 156, 182, 0.64);
  stroke-width: 3;
}

.paper-agent-chart-svg .network-node {
  fill: rgba(210, 233, 229, 0.98);
  stroke: rgba(64, 118, 111, 0.86);
  stroke-width: 4;
}

.paper-agent-chart-svg .network-node.accent {
  fill: rgba(255, 226, 209, 0.98);
  stroke: rgba(206, 117, 78, 0.84);
}

.paper-agent-chart-svg .bubble-one {
  fill: rgba(88, 135, 183, 0.76);
}

.paper-agent-chart-svg .bubble-two {
  fill: rgba(77, 168, 157, 0.68);
}

.paper-agent-chart-svg .bubble-three {
  fill: rgba(240, 167, 91, 0.74);
}

.paper-agent-chart-svg .bubble-four {
  fill: rgba(132, 150, 196, 0.72);
}

.paper-agent-chart-svg .bubble-five {
  fill: rgba(220, 122, 133, 0.68);
}

.paper-agent-pick-card,
.paper-agent-table-card {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: rgba(255, 255, 255, 0.95);
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.paper-agent-pick-card:hover,
.paper-agent-table-card:hover {
  transform: translateY(-1px);
  border-color: rgba(47, 95, 143, 0.18);
  box-shadow: 0 8px 18px rgba(32, 45, 64, 0.06);
}

.paper-agent-pick-card.selected,
.paper-agent-table-card.selected {
  border-color: rgba(47, 95, 143, 0.34);
  background: linear-gradient(135deg, rgba(47, 95, 143, 0.08), rgba(255, 255, 255, 0.98));
}

.paper-agent-pick-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
}

.paper-agent-pick-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(217, 111, 68, 0.12);
  color: #9d5d40;
  font-size: 11px;
  font-weight: 800;
}

.paper-agent-pick-state {
  color: #6d8192;
  font-size: 12px;
  font-weight: 700;
}

.paper-agent-pick-card h3,
.paper-agent-table-card h3 {
  margin: 0 0 8px;
  color: #22384b;
  font-size: 16px;
}

.paper-agent-pick-card p,
.paper-agent-table-card p {
  margin: 0;
  color: #667988;
  font-size: 13px;
  line-height: 1.7;
}

.paper-agent-pick-fit {
  margin-top: 10px;
  color: #36546c;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.7;
}

.paper-agent-tabs {
  margin-top: -6px;
}

.paper-agent-results-tabs {
  margin-top: -6px;
}

.paper-agent-results-shell {
  position: relative;
}

.paper-agent-results-side-tools {
  position: absolute;
  top: -4px;
  right: 0;
  z-index: 2;
}

.paper-agent-results-tabs :deep(.el-tabs__header) {
  padding-right: 252px;
  min-height: 44px;
  margin-bottom: 12px;
}

.paper-agent-draft-switch {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 12px;
}

.paper-agent-draft-switch-inline {
  margin-bottom: 0;
  justify-content: flex-end;
}

.paper-agent-draft-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

.paper-agent-meta-card {
  padding: 12px;
  border-radius: 12px;
  background: rgba(244, 248, 251, 0.82);
  border: 1px solid rgba(57, 77, 90, 0.08);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.paper-agent-plan-overview .paper-agent-meta-card {
  padding: 10px 12px;
  min-height: 72px;
  justify-content: center;
  gap: 4px;
}

.paper-agent-meta-card span {
  color: #698091;
  font-size: 12px;
  font-weight: 700;
}

.paper-agent-plan-overview .paper-agent-meta-card span {
  font-size: 11px;
  line-height: 1.2;
}

.paper-agent-meta-card strong {
  color: #1f3344;
  font-size: 15px;
  line-height: 1.6;
}

.paper-agent-plan-overview .paper-agent-meta-card strong {
  font-size: 14px;
  line-height: 1.35;
}

.paper-agent-draft-section,
.paper-agent-plan-section {
  padding: 14px;
  border-radius: 14px;
  background: rgba(250, 252, 253, 0.92);
  border: 1px solid rgba(57, 77, 90, 0.08);
}

.paper-agent-draft-section + .paper-agent-draft-section,
.paper-agent-plan-section + .paper-agent-plan-section {
  margin-top: 10px;
}

.paper-agent-draft-section h3,
.paper-agent-plan-section h3 {
  margin: 0 0 10px;
  color: #213547;
  font-size: 18px;
}

.paper-agent-draft-section p,
.paper-agent-plan-section p {
  margin: 0 0 8px;
  color: #667989;
  font-size: 13px;
  line-height: 1.9;
  white-space: pre-wrap;
}

.paper-agent-word-document {
  padding: 32px 40px;
  border-radius: 8px;
  border: 1px solid rgba(57, 77, 90, 0.1);
  background: #ffffff;
  box-shadow: 0 12px 28px rgba(28, 45, 66, 0.05);
}

.paper-agent-word-document-title {
  color: #1c3147;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.5;
  text-align: center;
}

.paper-agent-word-document-meta {
  margin-top: 8px;
  color: #6a7a8a;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-word-document-name {
  margin: 10px 0 2px;
  color: #243548;
  font-size: 14px;
  line-height: 1.9;
}

.paper-agent-word-preview {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin-top: 14px;
}

.paper-agent-word-section {
  padding: 0;
  background: transparent;
  border: none;
}

.paper-agent-word-section + .paper-agent-word-section {
  margin-top: 6px;
}

.paper-agent-word-section h3 {
  margin: 16px 0 10px;
  color: #1f3346;
  font-size: 13px;
  line-height: 1.7;
  font-weight: 800;
}

.paper-agent-word-section p {
  margin: 0 0 8px;
  color: #394b5d;
  font-size: 13px;
  line-height: 1.9;
  white-space: pre-wrap;
}

.paper-agent-word-insert-note {
  margin: 0 0 10px;
  color: #465a6f;
  font-size: 13px;
  line-height: 1.9;
}

.paper-agent-word-table-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
}

.paper-agent-word-table {
  padding: 8px 0 2px;
  border: none;
  border-radius: 0;
  background: transparent;
}

.paper-agent-word-table-caption {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
  text-align: center;
}

.paper-agent-word-table-caption strong {
  color: #22384b;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-word-table-caption span {
  color: #6a7d8d;
  font-size: 12px;
  line-height: 1.75;
}

.paper-agent-word-table-shell {
  overflow-x: auto;
  border-radius: 0;
  border: 1px solid rgba(84, 105, 128, 0.12);
  background: #ffffff;
}

.paper-agent-word-table-preview {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
}

.paper-agent-word-table-preview thead {
  background: rgba(241, 246, 251, 0.96);
}

.paper-agent-word-table-preview th,
.paper-agent-word-table-preview td {
  padding: 8px 10px;
  border-bottom: 1px solid rgba(57, 77, 90, 0.08);
  text-align: left;
  color: #2b4255;
  font-size: 12px;
  line-height: 1.7;
  vertical-align: top;
}

.paper-agent-word-table-preview th {
  color: #24415a;
  font-weight: 800;
  white-space: nowrap;
}

.paper-agent-word-table-preview tbody tr:last-child td {
  border-bottom: none;
}

.paper-agent-word-table-footnotes {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.paper-agent-word-table-footnotes span {
  color: #6c8090;
  font-size: 12px;
  line-height: 1.75;
}

.paper-agent-word-figure-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
}

.paper-agent-word-figure {
  margin: 0;
  padding: 8px 0 2px;
  border: none;
  border-radius: 0;
  background: transparent;
}

.paper-agent-word-figure-canvas {
  display: flex;
  justify-content: center;
  padding: 8px 0;
  border-radius: 0;
  background: #ffffff;
  border: none;
}

.paper-agent-word-figure-image {
  display: block;
  width: 100%;
  max-width: 720px;
  object-fit: contain;
  border-radius: 0;
}

.paper-agent-word-figure-caption {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: center;
}

.paper-agent-word-figure-caption strong {
  color: #22384b;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-word-figure-caption span {
  color: #6a7d8d;
  font-size: 12px;
  line-height: 1.75;
}

.paper-agent-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.paper-agent-deliverable-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(57, 77, 90, 0.08);
}

.paper-agent-deliverable-item strong {
  display: block;
  color: #213547;
  font-size: 14px;
}

.paper-agent-deliverable-item span {
  display: block;
  margin-top: 4px;
  color: #6c8091;
  font-size: 12px;
  line-height: 1.7;
}

.paper-agent-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.paper-agent-page :deep(.el-input__wrapper),
.paper-agent-page :deep(.el-select__wrapper),
.paper-agent-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.paper-agent-page :deep(.el-input__inner),
.paper-agent-page :deep(.el-select__selected-item),
.paper-agent-page :deep(.el-textarea__inner) {
  color: #243246;
}

.paper-agent-page :deep(.el-input__inner::placeholder),
.paper-agent-page :deep(.el-textarea__inner::placeholder),
.paper-agent-page :deep(.el-select__placeholder) {
  color: #8a97a6;
}

.paper-agent-page :deep(.el-input__wrapper.is-focus),
.paper-agent-page :deep(.el-select__wrapper.is-focused),
.paper-agent-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.paper-agent-page :deep(.el-tabs__nav-wrap::after) {
  background-color: rgba(28, 53, 82, 0.12);
}

.paper-agent-page :deep(.el-tabs__item) {
  height: 42px;
  font-weight: 700;
  color: #617a82;
}

.paper-agent-page :deep(.el-tabs__item.is-active) {
  color: #183745;
}

.paper-agent-page :deep(.el-tabs__active-bar) {
  background-color: #2f6f8f;
}

@media (max-width: 1360px) {
  .paper-agent-layout {
    grid-template-columns: 348px minmax(0, 1fr);
  }
}

@media (max-width: 1024px) {
  .paper-agent-topbar,
  .paper-agent-layout {
    grid-template-columns: 1fr;
    display: grid;
  }

  .paper-agent-topbar-actions {
    min-width: 0;
    justify-content: flex-start;
  }

  .paper-agent-plan-metrics,
  .paper-agent-plan-board,
  .paper-agent-field-grid,
  .paper-agent-insert-grid,
  .paper-agent-pick-grid,
  .paper-agent-chart-preview-grid,
  .paper-agent-table-grid,
  .paper-agent-draft-meta {
    grid-template-columns: 1fr;
  }

  .paper-agent-plan-style-head {
    flex-direction: column;
    align-items: stretch;
  }

  .paper-agent-plan-summary-footer {
    flex-direction: column;
    align-items: flex-start;
  }

  .paper-agent-results-side-tools {
    position: static;
    margin-bottom: 8px;
  }

  .paper-agent-results-tabs :deep(.el-tabs__header) {
    padding-right: 0;
  }

  .paper-agent-method-summary-head,
  .paper-agent-method-summary-side,
  .paper-agent-pick-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .paper-agent-advice-layout {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .paper-agent-style-stack {
    align-items: flex-start;
  }

  .paper-agent-style-row {
    flex-wrap: wrap;
  }

  .paper-agent-chart-dialog-head {
    flex-direction: column;
    align-items: stretch;
  }

  .paper-agent-figure-review-head {
    grid-template-columns: 1fr;
  }

  .paper-agent-figure-review-meta {
    grid-template-columns: 1fr;
  }

  .paper-agent-chart-scope-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .paper-agent-results-head {
    flex-direction: column;
  }
}

@media (max-width: 720px) {
  .paper-agent-compact-option {
    grid-template-columns: 1fr;
  }

  .paper-agent-compact-side {
    justify-content: flex-start;
    padding-top: 0;
  }
}

@media (max-width: 720px) {
  .paper-agent-page {
    padding: 8px;
  }

  .paper-agent-topbar h1 {
    font-size: 24px;
  }

}
</style>
