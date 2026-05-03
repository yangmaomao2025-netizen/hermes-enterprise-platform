<template>
  <div class="effectiveness-page">
    <div class="effectiveness-shell">
      <header class="effectiveness-topbar panel light">
        <div class="effectiveness-topbar-main">
          <div class="effectiveness-eyebrow">智能体工作台 / 临床有效性分析智能体</div>
          <h1>临床有效性分析智能体</h1>
        </div>

        <div class="effectiveness-topbar-actions">
          <el-button plain @click="router.push('/webchat/research-agents')">
            <el-icon><ArrowLeft /></el-icon>
            返回导航首页
          </el-button>
          <el-button @click="resetAll">
            <el-icon><RefreshRight /></el-icon>
            重置
          </el-button>
        </div>
      </header>

      <ResearchAgentNavStrip active-key="effectiveness" />

      <el-alert
        v-if="analysisError"
        class="effectiveness-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="analysisError"
      />

      <section class="effectiveness-workspace">
        <aside class="panel light effectiveness-sidebar">
          <section class="effectiveness-summary-card">
            <div class="effectiveness-summary-kicker">当前任务摘要</div>
            <div class="effectiveness-summary-title">{{ currentTaskTitle }}</div>
            <div class="effectiveness-summary-copy">{{ displayedDirectionSummary }}</div>
            <div class="effectiveness-chip-row">
              <span v-if="currentTaskStatus" class="effectiveness-task-status" :class="`is-${currentTaskStatus}`">
                {{ taskStatusLabel(currentTaskStatus) }}
              </span>
              <span class="effectiveness-chip">当前步骤 {{ currentStepLabel }}</span>
              <span class="effectiveness-chip">数据 {{ uploadedFileNames.length }} 份</span>
              <span v-if="datasetProfile" class="effectiveness-chip">字段 {{ datasetProfile.fieldCount }}</span>
              <span v-if="datasetProfile" class="effectiveness-chip">记录 {{ datasetProfile.rowCount }}</span>
            </div>
            <div v-if="taskMessage" class="effectiveness-summary-note">{{ taskMessage }}</div>
          </section>

          <section class="effectiveness-summary-card">
            <div class="effectiveness-summary-kicker">已确认信息</div>

            <article class="effectiveness-confirm-card">
              <div class="effectiveness-confirm-head">
                <strong>数据文件</strong>
                <span>{{ uploadedFileNames.length ? `${uploadedFileNames.length} 份` : '待上传' }}</span>
              </div>
              <p>{{ uploadedFileNames.length ? uploadedFileNames.join('、') : '尚未上传数据文件。' }}</p>
            </article>

            <article class="effectiveness-confirm-card">
              <div class="effectiveness-confirm-head">
                <strong>数据清洗条件</strong>
                <span>{{ confirmedCleaningConditions.length ? `${confirmedCleaningConditions.length} 项` : '待确认' }}</span>
              </div>
              <p>{{ confirmedCleaningSummaryText }}</p>
            </article>

            <article class="effectiveness-confirm-card">
              <div class="effectiveness-confirm-head">
                <strong>分析指标条件</strong>
                <span>{{ analysisConfirmed ? '已确认' : '待确认' }}</span>
              </div>
              <p>{{ confirmedAnalysisSummaryText }}</p>
            </article>

            <article class="effectiveness-confirm-card">
              <div class="effectiveness-confirm-head">
                <strong>待纳入图表</strong>
                <span>{{ selectedChartsForDisplay.length ? `${selectedChartsForDisplay.length} 张` : '待确认' }}</span>
              </div>
              <p>{{ confirmedChartSummaryText }}</p>
            </article>
          </section>

          <section v-if="cleaningSummary" class="effectiveness-summary-card">
            <div class="effectiveness-summary-kicker">数据清洗结果</div>
            <div class="effectiveness-chip-row">
              <span class="effectiveness-chip">原始 {{ cleaningSummary.originalRowCount }}</span>
              <span class="effectiveness-chip">保留 {{ cleaningSummary.keptRowCount }}</span>
              <span class="effectiveness-chip">剔除 {{ cleaningSummary.excludedRowCount }}</span>
            </div>
          </section>

          <section class="effectiveness-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              :loading="historyLoading"
              empty-text="暂无历史分析任务。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event.taskId)"
            />
          </section>
        </aside>

        <section class="panel light effectiveness-stage-panel">
          <div class="effectiveness-stage-head">
            <div>
              <div class="effectiveness-section-eyebrow">当前步骤</div>
              <h2>{{ currentStepTitle }}</h2>
            </div>

            <div class="effectiveness-stage-actions">
              <el-button
                v-if="currentStep === 'report'"
                :loading="exportLoading"
                :disabled="!canExport"
                @click="exportWordDocx"
              >
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
            </div>
          </div>

          <section v-if="currentStep === 'cleaning'" class="effectiveness-stage-body">
            <div class="effectiveness-upload-panel">
              <div class="effectiveness-upload-panel-head">
                <h3>上传数据文件并分析数据表</h3>
                <p>支持 CSV、XLSX、XLS、TXT，单个文件不超过 50 MB。完成分析后，可选择表头字段并设置多个数据清洗条件。</p>
              </div>

              <div class="effectiveness-upload-actions">
                <el-button class="effectiveness-upload-trigger" type="primary" plain @click="dataInputRef?.click()">
                  <el-icon><UploadFilled /></el-icon>
                  上传数据文件
                </el-button>
                <el-button class="effectiveness-neutral-button" :disabled="!dataUploads.length" @click="clearDataUploads">清空数据</el-button>
                <el-button
                  class="effectiveness-primary-button"
                  type="primary"
                  :loading="actionLoading && pendingAction === 'submit'"
                  :disabled="!dataUploads.length || isTaskRunning"
                  @click="submitTask"
                >
                  分析数据表
                </el-button>
              </div>

              <input
                ref="dataInputRef"
                type="file"
                multiple
                class="effectiveness-hidden-input"
                @change="onDataFileChange"
              />

              <div v-if="dataUploads.length" class="effectiveness-upload-list">
                <div v-for="item in dataUploads" :key="item.id" class="effectiveness-upload-item">
                  <div class="effectiveness-upload-main">
                    <strong>{{ item.name }}</strong>
                    <span>{{ item.sizeLabel }}</span>
                  </div>
                  <button type="button" class="effectiveness-upload-remove" @click="removeDataUpload(item.id)">
                    <el-icon><Delete /></el-icon>
                  </button>
                </div>
              </div>
              <div v-else class="effectiveness-empty-inline">先上传数据文件，再分析数据表。</div>
            </div>

            <div v-if="isTaskRunning && !datasetProfile" class="effectiveness-empty">
              <h3>正在分析数据表</h3>
              <p>系统正在解析字段、样本量和候选疗效指标，完成后会在这里展示全部表头字段，供设置数据清洗条件。</p>
            </div>

            <template v-else-if="datasetProfile">
              <div class="effectiveness-section-panel">
                <div class="effectiveness-section-panel-head">
                  <div>
                    <h3>设置数据清洗条件</h3>
                    <p>通过“新建条件”添加清洗规则。每条条件可下拉选择表头字段，并手工输入字段值、范围、关键词或筛选口径。</p>
                  </div>
                  <div class="effectiveness-stage-actions">
                    <el-button plain @click="addCleaningCondition">新建条件</el-button>
                    <el-button
                      type="primary"
                      :loading="actionLoading && pendingAction === 'cleaning'"
                      :disabled="!currentTaskId || isTaskRunning || !hasValidCleaningConditions"
                      @click="applyCleaning"
                    >
                      开始数据清洗
                    </el-button>
                  </div>
                </div>

                <div class="effectiveness-cleaning-condition-list">
                  <article
                    v-for="(condition, index) in cleaningConditionRows"
                    :key="condition.id"
                    class="effectiveness-cleaning-condition-card"
                  >
                    <div class="effectiveness-cleaning-condition-head">
                      <strong>条件 {{ index + 1 }}</strong>
                      <el-button
                        text
                        :disabled="cleaningConditionRows.length === 1"
                        @click="removeCleaningCondition(condition.id)"
                      >
                        删除
                      </el-button>
                    </div>
                    <div class="effectiveness-cleaning-condition-grid">
                      <el-form-item label="表头字段">
                        <el-select v-model="condition.fieldName" placeholder="请选择字段">
                          <el-option
                            v-for="field in selectableFields"
                            :key="field.fieldName"
                            :label="field.fieldName"
                            :value="field.fieldName"
                          />
                        </el-select>
                      </el-form-item>
                      <el-form-item label="字段值">
                        <el-input
                          v-model="condition.criteriaValue"
                          :placeholder="cleaningConditionPlaceholder(condition.fieldName)"
                        />
                      </el-form-item>
                    </div>
                    <div v-if="selectedCleaningFieldMeta(condition.fieldName)" class="effectiveness-cleaning-condition-meta">
                      <div class="effectiveness-field-meta">
                        <span>{{ selectedCleaningFieldMeta(condition.fieldName)?.numeric ? '数值字段' : '文本字段' }}</span>
                        <span>非空 {{ selectedCleaningFieldMeta(condition.fieldName)?.nonEmptyCount }}</span>
                        <span v-if="selectedCleaningFieldMeta(condition.fieldName)?.distinctValues.length">
                          示例 {{ selectedCleaningFieldMeta(condition.fieldName)?.distinctValues.join('、') }}
                        </span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </template>

            <div v-else class="effectiveness-empty">
              <h3>等待分析结果</h3>
              <p>上传数据文件并点击“分析数据表”后，这里会展示字段清单，供设置多个数据清洗条件。</p>
            </div>
          </section>

          <section v-else-if="currentStep === 'analysis'" class="effectiveness-stage-body">
            <div class="effectiveness-section-panel">
              <div class="effectiveness-section-panel-head">
                <div>
                  <h3>输入分析指标条件</h3>
                  <p>右侧当前步骤只保留分析配置；确认后系统会生成推荐图表，并进入图表核对。</p>
                </div>
                <el-button
                  type="primary"
                  :loading="actionLoading && pendingAction === 'analysis'"
                  :disabled="!currentTaskId || isTaskRunning"
                  @click="applyAnalysisConfig"
                >
                  生成推荐图表
                </el-button>
              </div>

              <div class="effectiveness-form-grid two">
                <el-form-item label="研究终点">
                  <div class="effectiveness-period-row">
                    <el-select v-model="endpointPeriodDraft.fieldName" placeholder="选择字段">
                      <el-option
                        v-for="field in selectableFields"
                        :key="`endpoint-${field.fieldName}`"
                        :label="field.fieldName"
                        :value="field.fieldName"
                      />
                    </el-select>
                    <el-input
                      v-model="endpointPeriodDraft.criteriaValue"
                      placeholder="输入数值或条件，如：最后一次用药周期、末次记录、>=28天"
                    />
                  </div>
                </el-form-item>
                <el-form-item label="基线">
                  <div class="effectiveness-period-row">
                    <el-select v-model="baselinePeriodDraft.fieldName" placeholder="选择字段">
                      <el-option
                        v-for="field in selectableFields"
                        :key="`baseline-${field.fieldName}`"
                        :label="field.fieldName"
                        :value="field.fieldName"
                      />
                    </el-select>
                    <el-input
                      v-model="baselinePeriodDraft.criteriaValue"
                      placeholder="输入数值或条件，如：第一次用药周期、首次记录、基线值"
                    />
                  </div>
                </el-form-item>
              </div>

              <div class="effectiveness-config-grid">
                <section class="effectiveness-config-card">
                  <div class="effectiveness-subsection-title row">
                    <span>有效组</span>
                    <el-button text @click="addRule('effectiveRules')">新增条件</el-button>
                  </div>
                  <div class="effectiveness-rule-list">
                    <div
                      v-for="(item, index) in analysisConfigForm.effectiveRules"
                      :key="`effective-${index}`"
                      class="effectiveness-rule-row"
                    >
                      <el-select v-model="item.fieldName" placeholder="选择字段">
                        <el-option
                          v-for="field in selectableFields"
                          :key="field.fieldName"
                          :label="field.fieldName"
                          :value="field.fieldName"
                        />
                      </el-select>
                      <el-input v-model="item.expectedValue" placeholder="输入字段值，可用逗号分隔" />
                      <el-button text @click="removeRule('effectiveRules', index)">删除</el-button>
                    </div>
                  </div>
                </section>

                <section class="effectiveness-config-card">
                  <div class="effectiveness-subsection-title row">
                    <span>无效组</span>
                  </div>
                  <div class="effectiveness-rule-list">
                    <div class="effectiveness-rule-row">
                      <el-select v-model="ineffectiveRule.fieldName" placeholder="选择字段">
                        <el-option
                          v-for="field in selectableFields"
                          :key="field.fieldName"
                          :label="field.fieldName"
                          :value="field.fieldName"
                        />
                      </el-select>
                      <el-input v-model="ineffectiveRule.expectedValue" placeholder="输入字段值" />
                    </div>
                  </div>
                </section>
              </div>

              <div class="effectiveness-config-grid">
                <section class="effectiveness-config-card">
                  <div class="effectiveness-subsection-title row">
                    <span>主要疗效终点</span>
                    <el-button text @click="addEndpoint('primaryEndpoints')">新增指标</el-button>
                  </div>
                  <div class="effectiveness-endpoint-list">
                    <div
                      v-for="(item, index) in analysisConfigForm.primaryEndpoints"
                      :key="`primary-${index}`"
                      class="effectiveness-rule-row"
                    >
                      <el-select v-model="item.fieldName" placeholder="选择字段">
                        <el-option
                          v-for="field in selectableFields"
                          :key="field.fieldName"
                          :label="field.fieldName"
                          :value="field.fieldName"
                        />
                      </el-select>
                      <el-input v-model="item.criteriaValue" placeholder="输入阈值或说明" />
                      <el-button text @click="removeEndpoint('primaryEndpoints', index)">删除</el-button>
                    </div>
                  </div>
                </section>

                <section class="effectiveness-config-card">
                  <div class="effectiveness-subsection-title row">
                    <span>次要疗效终点</span>
                    <el-button text @click="addEndpoint('secondaryEndpoints')">新增指标</el-button>
                  </div>
                  <div class="effectiveness-endpoint-list">
                    <div
                      v-for="(item, index) in analysisConfigForm.secondaryEndpoints"
                      :key="`secondary-${index}`"
                      class="effectiveness-rule-row"
                    >
                      <el-select v-model="item.fieldName" placeholder="选择字段">
                        <el-option
                          v-for="field in selectableFields"
                          :key="field.fieldName"
                          :label="field.fieldName"
                          :value="field.fieldName"
                        />
                      </el-select>
                      <el-input v-model="item.criteriaValue" placeholder="输入阈值或说明" />
                      <el-button text @click="removeEndpoint('secondaryEndpoints', index)">删除</el-button>
                    </div>
                  </div>
                </section>

                <section class="effectiveness-config-card">
                  <div class="effectiveness-subsection-title row">
                    <span>安全性评价指标</span>
                    <el-button text @click="addEndpoint('safetyIndicators')">新增指标</el-button>
                  </div>
                  <div class="effectiveness-endpoint-list">
                    <div
                      v-for="(item, index) in analysisConfigForm.safetyIndicators"
                      :key="`safety-${index}`"
                      class="effectiveness-rule-row"
                    >
                      <el-select v-model="item.fieldName" placeholder="选择字段">
                        <el-option
                          v-for="field in selectableFields"
                          :key="field.fieldName"
                          :label="field.fieldName"
                          :value="field.fieldName"
                        />
                      </el-select>
                      <el-input v-model="item.criteriaValue" placeholder="输入阈值或说明" />
                      <el-button text @click="removeEndpoint('safetyIndicators', index)">删除</el-button>
                    </div>
                  </div>
                </section>

                <section class="effectiveness-config-card">
                  <div class="effectiveness-subsection-title row">
                    <span>亚组分析</span>
                    <el-button text @click="addEndpoint('subgroupFields')">新增维度</el-button>
                  </div>
                  <div class="effectiveness-endpoint-list">
                    <div
                      v-for="(item, index) in analysisConfigForm.subgroupFields"
                      :key="`subgroup-${index}`"
                      class="effectiveness-rule-row"
                    >
                      <el-select v-model="item.fieldName" placeholder="选择字段">
                        <el-option
                          v-for="field in selectableFields"
                          :key="field.fieldName"
                          :label="field.fieldName"
                          :value="field.fieldName"
                        />
                      </el-select>
                      <el-input v-model="item.criteriaValue" placeholder="输入分层说明" />
                      <el-button text @click="removeEndpoint('subgroupFields', index)">删除</el-button>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </section>

          <section v-else-if="currentStep === 'charts'" class="effectiveness-stage-body">
            <div class="effectiveness-section-panel">
              <div class="effectiveness-section-panel-head">
                <div>
                  <h3>预览并确认推荐图表</h3>
                  <p>可编辑图表标题、指标、分组维度、图形类型和数据口径；更新后再勾选纳入报告的图表。</p>
                </div>
                <div class="effectiveness-stage-actions">
                  <el-button
                    :loading="actionLoading && pendingAction === 'analysis'"
                    :disabled="!currentTaskId || isTaskRunning || !chartSelections.length"
                    @click="refreshChartRecommendations"
                  >
                    更新图表预览
                  </el-button>
                  <el-button
                    type="primary"
                    :loading="actionLoading && pendingAction === 'report'"
                    :disabled="!currentTaskId || isTaskRunning || !chartSelections.length"
                    @click="generateReport"
                  >
                    生成临床有效性分析报告
                  </el-button>
                </div>
              </div>

              <div v-if="chartSelections.length" class="effectiveness-chart-grid">
                <article v-for="(chart, index) in chartSelections" :key="chart.chartId" class="effectiveness-chart-card">
                  <div class="effectiveness-chart-head">
                    <div class="effectiveness-chart-title-wrap">
                      <el-input v-model="chart.title" placeholder="图表标题" />
                      <div class="effectiveness-chart-meta-line">
                        <span>{{ chart.methodSummary }}</span>
                      </div>
                    </div>
                    <div class="effectiveness-chart-head-actions">
                      <el-checkbox v-model="chart.selected">纳入报告</el-checkbox>
                      <el-button text @click="removeChart(index)">删除</el-button>
                    </div>
                  </div>

                  <div class="effectiveness-chart-config-grid">
                    <el-form-item label="指标">
                      <el-select v-model="chart.metricLabel">
                        <el-option
                          v-for="option in chartMetricOptions"
                          :key="option"
                          :label="option"
                          :value="option"
                        />
                      </el-select>
                    </el-form-item>
                    <el-form-item label="图形类型">
                      <el-select v-model="chart.chartType">
                        <el-option
                          v-for="type in chart.supportedTypes"
                          :key="type"
                          :label="type === 'bar' ? '柱状图' : '饼图'"
                          :value="type"
                        />
                      </el-select>
                    </el-form-item>
                    <el-form-item label="分组维度">
                      <el-select v-model="chart.groupDimension">
                        <el-option
                          v-for="option in chartGroupDimensionOptions"
                          :key="option"
                          :label="option"
                          :value="option"
                        />
                      </el-select>
                    </el-form-item>
                    <el-form-item label="数据口径">
                      <el-input
                        v-model="chart.scopeNote"
                        type="textarea"
                        :rows="2"
                        placeholder="例如：按年龄段分层，仅统计终点完整患者。"
                      />
                    </el-form-item>
                  </div>

                  <div class="effectiveness-chart-copy-grid">
                    <article>
                      <strong>推荐理由</strong>
                      <p>{{ chart.rationale }}</p>
                    </article>
                    <article>
                      <strong>图表说明</strong>
                      <p>{{ chart.caption }}</p>
                    </article>
                  </div>

                  <div class="effectiveness-chart-preview">
                    <svg v-if="chart.chartType === 'bar'" viewBox="0 0 420 220" class="effectiveness-svg">
                      <line x1="44" y1="160" x2="392" y2="160" class="effectiveness-axis" />
                      <g
                        v-for="(category, categoryIndex) in chart.preview.categories"
                        :key="`${chart.chartId}-${category}`"
                      >
                        <text
                          :x="60 + categoryIndex * Math.max(90, 260 / Math.max(chart.preview.categories.length, 1))"
                          y="192"
                          class="effectiveness-svg-label"
                        >
                          {{ category }}
                        </text>
                      </g>

                      <g
                        v-for="(series, seriesIndex) in chart.preview.series"
                        :key="`${chart.chartId}-${series.name}`"
                      >
                        <template v-for="(value, valueIndex) in series.values" :key="`${series.name}-${valueIndex}`">
                          <rect
                            :x="barX(chart, valueIndex, seriesIndex)"
                            :y="barY(chart, value)"
                            :width="barWidth(chart)"
                            :height="barHeight(chart, value)"
                            :class="barClass(seriesIndex)"
                            rx="8"
                          />
                          <text
                            :x="barX(chart, valueIndex, seriesIndex) + barWidth(chart) / 2"
                            :y="barY(chart, value) - 8"
                            class="effectiveness-svg-value"
                          >
                            {{ formatChartNumber(value) }}
                          </text>
                        </template>
                      </g>
                    </svg>

                    <svg v-else viewBox="0 0 420 220" class="effectiveness-svg">
                      <g transform="translate(158 108)">
                        <circle
                          v-for="slice in pieSlices(chart)"
                          :key="slice.key"
                          r="64"
                          fill="transparent"
                          :stroke="slice.color"
                          stroke-width="34"
                          :stroke-dasharray="slice.dashArray"
                          :stroke-dashoffset="slice.dashOffset"
                          transform="rotate(-90)"
                        />
                      </g>
                      <g v-for="(slice, index) in pieSlices(chart)" :key="`legend-${slice.key}`">
                        <rect :x="264" :y="38 + index * 24" width="12" height="12" rx="3" :fill="slice.color" />
                        <text x="284" :y="48 + index * 24" class="effectiveness-svg-label">
                          {{ slice.label }} {{ slice.valueLabel }}
                        </text>
                      </g>
                    </svg>
                  </div>
                </article>
              </div>
              <div v-else class="effectiveness-empty-inline">还没有可核对的图表，请先完成分析指标配置。</div>

              <div class="effectiveness-add-chart-card">
                <div class="effectiveness-subsection-title">新增图表</div>
                <div class="effectiveness-chart-config-grid">
                  <el-form-item label="图表标题">
                    <el-input v-model="newChartForm.title" placeholder="如：不同年龄段的有效/无效人数" />
                  </el-form-item>
                  <el-form-item label="指标">
                    <el-select v-model="newChartForm.metricLabel">
                      <el-option
                        v-for="option in chartMetricOptions"
                        :key="option"
                        :label="option"
                        :value="option"
                      />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="图形类型">
                    <el-select v-model="newChartForm.chartType">
                      <el-option label="柱状图" value="bar" />
                      <el-option label="饼图" value="pie" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="分组维度">
                    <el-select v-model="newChartForm.groupDimension">
                      <el-option
                        v-for="option in chartGroupDimensionOptions"
                        :key="option"
                        :label="option"
                        :value="option"
                      />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="数据口径">
                    <el-input
                      v-model="newChartForm.scopeNote"
                      type="textarea"
                      :rows="2"
                      placeholder="例如：按性别展示有效占比，仅纳入研究终点完整患者。"
                    />
                  </el-form-item>
                </div>
                <div class="effectiveness-add-chart-actions">
                  <el-button type="primary" plain @click="addManualChart">加入待生成图表</el-button>
                </div>
              </div>
            </div>
          </section>

          <section v-else class="effectiveness-stage-body">
            <div class="effectiveness-results-head">
              <div>
                <div class="effectiveness-section-eyebrow">输出成果</div>
                <h3>临床有效性分析报告</h3>
              </div>
            </div>

            <el-tabs v-model="activeView" class="effectiveness-tabs">
              <el-tab-pane label="结构化分析" name="report">
                <div class="effectiveness-report-block">
                  <article class="effectiveness-report-section effectiveness-report-cover">
                    <div class="effectiveness-subsection-title">报告概览</div>
                    <p>报告名称：{{ reportDisplayName }}</p>
                    <p>数据来源：{{ datasetProfile?.primaryFileName || '待补充' }}</p>
                    <p>研究类型：回顾性真实世界临床有效性分析</p>
                    <p>报告日期：{{ analysisResult?.generatedAt || '待生成' }}</p>
                    <p>分析人：智能体自动生成</p>
                  </article>

                  <article
                    v-for="section in structuredSections"
                    :key="section.title"
                    class="effectiveness-report-section"
                  >
                    <div class="effectiveness-subsection-title">{{ section.title }}</div>
                    <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>

                    <div
                      v-if="reportChartsForSection(section.title).length"
                      class="effectiveness-report-chart-grid"
                    >
                      <article
                        v-for="chart in reportChartsForSection(section.title)"
                        :key="`structured-${chart.chartId}`"
                        class="effectiveness-report-chart-card"
                      >
                        <div class="effectiveness-report-chart-head">
                          <strong>图{{ reportChartIndex(chart.chartId) }} {{ chart.title }}</strong>
                          <span>{{ chart.chartType === 'bar' ? '柱状图' : '饼图' }}</span>
                        </div>
                        <div class="effectiveness-report-chart-preview">
                          <svg v-if="chart.chartType === 'bar'" viewBox="0 0 420 220" class="effectiveness-svg">
                            <line x1="44" y1="160" x2="392" y2="160" class="effectiveness-axis" />
                            <g
                              v-for="(category, categoryIndex) in chart.preview.categories"
                              :key="`${chart.chartId}-${category}`"
                            >
                              <text
                                :x="60 + categoryIndex * Math.max(90, 260 / Math.max(chart.preview.categories.length, 1))"
                                y="192"
                                class="effectiveness-svg-label"
                              >
                                {{ category }}
                              </text>
                            </g>

                            <g
                              v-for="(series, seriesIndex) in chart.preview.series"
                              :key="`${chart.chartId}-${series.name}`"
                            >
                              <template v-for="(value, valueIndex) in series.values" :key="`${series.name}-${valueIndex}`">
                                <rect
                                  :x="barX(chart, valueIndex, seriesIndex)"
                                  :y="barY(chart, value)"
                                  :width="barWidth(chart)"
                                  :height="barHeight(chart, value)"
                                  :class="barClass(seriesIndex)"
                                  rx="8"
                                />
                                <text
                                  :x="barX(chart, valueIndex, seriesIndex) + barWidth(chart) / 2"
                                  :y="barY(chart, value) - 8"
                                  class="effectiveness-svg-value"
                                >
                                  {{ formatChartNumber(value) }}
                                </text>
                              </template>
                            </g>
                          </svg>

                          <svg v-else viewBox="0 0 420 220" class="effectiveness-svg">
                            <g transform="translate(158 108)">
                              <circle
                                v-for="slice in pieSlices(chart)"
                                :key="slice.key"
                                r="64"
                                fill="transparent"
                                :stroke="slice.color"
                                stroke-width="34"
                                :stroke-dasharray="slice.dashArray"
                                :stroke-dashoffset="slice.dashOffset"
                                transform="rotate(-90)"
                              />
                            </g>
                            <g v-for="(slice, index) in pieSlices(chart)" :key="`structured-legend-${slice.key}`">
                              <rect :x="264" :y="38 + index * 24" width="12" height="12" rx="3" :fill="slice.color" />
                              <text x="284" :y="48 + index * 24" class="effectiveness-svg-label">
                                {{ slice.label }} {{ slice.valueLabel }}
                              </text>
                            </g>
                          </svg>
                        </div>
                        <p>{{ chart.caption }}</p>
                      </article>
                    </div>
                  </article>
                </div>
              </el-tab-pane>

              <el-tab-pane label="正文预览" name="word">
                <article class="effectiveness-word-cover">
                  <h3>临床有效性分析报告</h3>
                  <p>报告名称：{{ reportDisplayName }}</p>
                  <p>数据来源：{{ datasetProfile?.primaryFileName || '待补充' }}</p>
                  <p>研究类型：回顾性真实世界临床有效性分析</p>
                  <p>报告日期：{{ analysisResult?.generatedAt || '待生成' }}</p>
                  <p>分析人：智能体自动生成</p>
                </article>

                <article
                  v-for="section in wordSections"
                  :key="section.title"
                  class="effectiveness-word-section"
                >
                  <h4>{{ section.title }}</h4>
                  <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>

                  <div
                    v-if="reportChartsForSection(section.title).length"
                    class="effectiveness-report-chart-grid"
                  >
                    <article
                      v-for="chart in reportChartsForSection(section.title)"
                      :key="`word-${chart.chartId}`"
                      class="effectiveness-report-chart-card"
                    >
                      <div class="effectiveness-report-chart-head">
                        <strong>图{{ reportChartIndex(chart.chartId) }} {{ chart.title }}</strong>
                        <span>{{ chart.chartType === 'bar' ? '柱状图' : '饼图' }}</span>
                      </div>
                      <div class="effectiveness-report-chart-preview">
                        <svg v-if="chart.chartType === 'bar'" viewBox="0 0 420 220" class="effectiveness-svg">
                          <line x1="44" y1="160" x2="392" y2="160" class="effectiveness-axis" />
                          <g
                            v-for="(category, categoryIndex) in chart.preview.categories"
                            :key="`${chart.chartId}-${category}`"
                          >
                            <text
                              :x="60 + categoryIndex * Math.max(90, 260 / Math.max(chart.preview.categories.length, 1))"
                              y="192"
                              class="effectiveness-svg-label"
                            >
                              {{ category }}
                            </text>
                          </g>

                          <g
                            v-for="(series, seriesIndex) in chart.preview.series"
                            :key="`${chart.chartId}-${series.name}`"
                          >
                            <template v-for="(value, valueIndex) in series.values" :key="`${series.name}-${valueIndex}`">
                              <rect
                                :x="barX(chart, valueIndex, seriesIndex)"
                                :y="barY(chart, value)"
                                :width="barWidth(chart)"
                                :height="barHeight(chart, value)"
                                :class="barClass(seriesIndex)"
                                rx="8"
                              />
                              <text
                                :x="barX(chart, valueIndex, seriesIndex) + barWidth(chart) / 2"
                                :y="barY(chart, value) - 8"
                                class="effectiveness-svg-value"
                              >
                                {{ formatChartNumber(value) }}
                              </text>
                            </template>
                          </g>
                        </svg>

                        <svg v-else viewBox="0 0 420 220" class="effectiveness-svg">
                          <g transform="translate(158 108)">
                            <circle
                              v-for="slice in pieSlices(chart)"
                              :key="slice.key"
                              r="64"
                              fill="transparent"
                              :stroke="slice.color"
                              stroke-width="34"
                              :stroke-dasharray="slice.dashArray"
                              :stroke-dashoffset="slice.dashOffset"
                              transform="rotate(-90)"
                            />
                          </g>
                          <g v-for="(slice, index) in pieSlices(chart)" :key="`word-legend-${slice.key}`">
                            <rect :x="264" :y="38 + index * 24" width="12" height="12" rx="3" :fill="slice.color" />
                            <text x="284" :y="48 + index * 24" class="effectiveness-svg-label">
                              {{ slice.label }} {{ slice.valueLabel }}
                            </text>
                          </g>
                        </svg>
                      </div>
                      <p>{{ chart.caption }}</p>
                    </article>
                  </div>
                </article>
              </el-tab-pane>
            </el-tabs>
          </section>
        </section>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Delete, Download, RefreshRight, UploadFilled } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import {
  buildResearchUploadLimitMessage,
  formatResearchUploadFileSize,
  splitResearchUploadFilesBySize
} from '../utils/researchUpload';
import {
  applyClinicalEffectivenessAnalysisConfig,
  applyClinicalEffectivenessCleaning,
  deleteClinicalEffectivenessTask,
  exportClinicalEffectivenessDocx,
  fetchClinicalEffectivenessTask,
  fetchClinicalEffectivenessTasks,
  generateClinicalEffectivenessReport,
  submitClinicalEffectivenessTask,
  type ClinicalEffectivenessAnalysisConfig,
  type ClinicalEffectivenessAnalysisResult,
  type ClinicalEffectivenessChartRecommendation,
  type ClinicalEffectivenessChartRequest,
  type ClinicalEffectivenessCleaningCondition,
  type ClinicalEffectivenessCleaningRequest,
  type ClinicalEffectivenessFieldOptionItem,
  type ClinicalEffectivenessSectionItem,
  type ClinicalEffectivenessTaskHistoryItem,
  type ClinicalEffectivenessTaskStatus,
  type ClinicalEffectivenessTaskStatusResponse
} from '../services/clinicalEffectivenessAnalysisApi';

interface UploadItem {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
}

interface CleaningConditionRow {
  id: string;
  fieldName: string;
  criteriaValue: string;
}

interface PeriodDefinitionDraft {
  fieldName: string;
  criteriaValue: string;
}

type RuleCollectionKey = 'effectiveRules';
type EndpointCollectionKey = 'primaryEndpoints' | 'secondaryEndpoints' | 'safetyIndicators' | 'subgroupFields';
type CurrentStep = 'cleaning' | 'analysis' | 'charts' | 'report';

const router = useRouter();

const activeView = ref<'report' | 'word'>('report');
const dataUploads = ref<UploadItem[]>([]);
const dataInputRef = ref<HTMLInputElement | null>(null);
const historyLoading = ref(false);
const actionLoading = ref(false);
const exportLoading = ref(false);
const analysisError = ref('');
const taskMessage = ref('');
const currentTaskId = ref('');
const currentTaskStatus = ref<ClinicalEffectivenessTaskStatus | ''>('');
const selectedHistoryTaskId = ref('');
const deletingTaskId = ref('');
const historyTasks = ref<ClinicalEffectivenessTaskHistoryItem[]>([]);
const analysisResult = ref<ClinicalEffectivenessAnalysisResult | null>(null);
const pendingAction = ref<'submit' | 'cleaning' | 'analysis' | 'report' | ''>('');
const cleaningConditionRows = ref<CleaningConditionRow[]>([
  { id: 'cleaning-condition-0', fieldName: '', criteriaValue: '' }
]);
const chartSelections = ref<ClinicalEffectivenessChartRecommendation[]>([]);
const baselinePeriodDraft = reactive<PeriodDefinitionDraft>({
  fieldName: '',
  criteriaValue: '连续使用参蝉方子的周期中第一次用药周期'
});
const endpointPeriodDraft = reactive<PeriodDefinitionDraft>({
  fieldName: '',
  criteriaValue: '连续使用参蝉方子的周期中最后一次用药周期'
});
const newChartForm = reactive<ClinicalEffectivenessChartRequest>({
  chartId: '',
  title: '',
  metricLabel: '有效/无效人数',
  groupDimension: '总体分组',
  chartType: 'bar',
  scopeNote: ''
});

const analysisConfigForm = reactive<ClinicalEffectivenessAnalysisConfig>({
  baselineDefinition: '连续使用参蝉方子的周期中第一次用药周期',
  endpointDefinition: '连续使用参蝉方子的周期中最后一次用药周期',
  effectiveRules: [{ fieldName: '', expectedValue: '' }],
  ineffectiveRules: [{ fieldName: '', expectedValue: '' }],
  primaryEndpoints: [{ fieldName: '', criteriaValue: '' }],
  secondaryEndpoints: [{ fieldName: '', criteriaValue: '' }],
  safetyIndicators: [{ fieldName: '', criteriaValue: '' }],
  subgroupFields: [{ fieldName: '', criteriaValue: '' }],
  chartRequests: []
});

let pollTimer: number | null = null;
let uploadCounter = 0;
let chartCounter = 0;
let cleaningConditionCounter = 1;

const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => ({
    ...task,
    meta: `数据 ${task.dataFileCount ?? 0} 份 / 记录 ${task.rowCount ?? 0} 条`,
    deleteDisabled:
      deletingTaskId.value === task.taskId || task.status === 'queued' || task.status === 'running'
  }))
);

const datasetProfile = computed(() => analysisResult.value?.datasetProfile ?? null);
const cleaningSummary = computed(() => analysisResult.value?.cleaningSummary ?? null);
const selectableFields = computed<ClinicalEffectivenessFieldOptionItem[]>(() => datasetProfile.value?.fieldOptions ?? []);
const structuredSections = computed<ClinicalEffectivenessSectionItem[]>(() => analysisResult.value?.structuredSections ?? []);
const wordSections = computed<ClinicalEffectivenessSectionItem[]>(() => analysisResult.value?.wordPreviewSections ?? []);
const canExport = computed(() => analysisResult.value?.stage === 'report_ready');
const isTaskRunning = computed(() => currentTaskStatus.value === 'queued' || currentTaskStatus.value === 'running');
const hasValidCleaningConditions = computed(() =>
  cleaningConditionRows.value.some((item) => item.fieldName.trim())
);
const selectedChartsForDisplay = computed(() => chartSelections.value.filter((item) => item.selected));
const uploadedFileNames = computed(() => {
  if (datasetProfile.value?.sourceFileNames?.length) {
    return datasetProfile.value.sourceFileNames;
  }
  return dataUploads.value.map((item) => item.name);
});

const displayedDirectionSummary = computed(
  () =>
    analysisResult.value?.directionSummary ||
    '上传数据后，系统会先分析数据表字段并设置多个数据清洗条件，再依次完成分析指标配置、图表核对和报告生成。'
);

const currentStep = computed<CurrentStep>(() => {
  const stage = analysisResult.value?.stage;
  if (stage === 'report_ready') return 'report';
  if (stage === 'analysis_ready') return 'charts';
  if (stage === 'cleaning_ready') return 'analysis';
  return 'cleaning';
});

const currentStepTitle = computed(() => {
  if (currentStep.value === 'analysis') return '分析指标条件配置';
  if (currentStep.value === 'charts') return '推荐图表核对';
  if (currentStep.value === 'report') return '临床有效性分析报告';
  return '数据接入与清洗条件确认';
});

const currentStepLabel = computed(() => {
  if (currentStep.value === 'analysis') return '分析指标配置';
  if (currentStep.value === 'charts') return '图表核对';
  if (currentStep.value === 'report') return '报告输出';
  return '数据清洗';
});

const currentTaskTitle = computed(() => {
  return (
    historyTasks.value.find((item) => item.taskId === currentTaskId.value)?.title ||
    (uploadedFileNames.value.length ? `临床有效性分析 / ${uploadedFileNames.value[0]}` : '临床有效性分析任务')
  );
});

const reportDisplayName = computed(() => {
  const primaryFileName = datasetProfile.value?.primaryFileName || uploadedFileNames.value[0] || '';
  if (!primaryFileName) {
    return '临床有效性分析报告';
  }
  const normalized = primaryFileName.replace(/\.[^.]+$/, '');
  return `${normalized}_临床有效性分析报告`;
});

const confirmedCleaningConditions = computed<ClinicalEffectivenessCleaningCondition[]>(
  () => analysisResult.value?.cleaningConditions?.conditions ?? []
);

const analysisConfirmed = computed(() => Boolean(analysisResult.value?.analysisConfig));

const confirmedCleaningSummaryText = computed(() => {
  if (!confirmedCleaningConditions.value.length) {
    return '尚未确认数据清洗字段与口径。';
  }
  return confirmedCleaningConditions.value
    .map((item) => `${item.fieldName}：${item.criteriaValue || '未限定'}`)
    .join('；');
});

const confirmedAnalysisSummaryText = computed(() => {
  const config = analysisResult.value?.analysisConfig;
  if (!config) {
    return '尚未确认研究周期、患者分组、疗效终点和亚组分析条件。';
  }
  return [
    `基线：${config.baselineDefinition}`,
    `终点：${config.endpointDefinition}`,
    `有效组：${formatFieldRules(config.effectiveRules)}`,
    `无效组：${formatFieldRules(config.ineffectiveRules)}`,
    `主要终点：${formatEndpointSelections(config.primaryEndpoints)}`,
    `次要终点：${formatEndpointSelections(config.secondaryEndpoints)}`,
    `安全性：${formatEndpointSelections(config.safetyIndicators)}`,
    `亚组分析：${formatEndpointSelections(config.subgroupFields)}`
  ].join('；');
});

const confirmedChartSummaryText = computed(() => {
  if (!chartSelections.value.length) {
    return '尚未生成或确认图表。';
  }
  return selectedChartsForDisplay.value.length
    ? selectedChartsForDisplay.value.map((item) => item.title).join('；')
    : '已生成图表，但暂未勾选纳入报告。';
});

const ineffectiveRule = computed({
  get: () => {
    if (!analysisConfigForm.ineffectiveRules.length) {
      analysisConfigForm.ineffectiveRules = [{ fieldName: '', expectedValue: '' }];
    }
    return analysisConfigForm.ineffectiveRules[0];
  },
  set: (value) => {
    analysisConfigForm.ineffectiveRules = [value];
  }
});

const chartMetricOptions = computed(() => {
  const options = new Set<string>(['有效/无效人数', '有效/无效比例']);
  analysisConfigForm.primaryEndpoints.forEach((item) => item.fieldName && options.add(item.fieldName));
  analysisConfigForm.secondaryEndpoints.forEach((item) => item.fieldName && options.add(item.fieldName));
  analysisConfigForm.safetyIndicators.forEach((item) => item.fieldName && options.add(item.fieldName));
  selectableFields.value.forEach((item) => item.numeric && options.add(item.fieldName));
  return Array.from(options);
});

const chartGroupDimensionOptions = computed(() => ['总体分组', ...selectableFields.value.map((item) => item.fieldName)]);

onMounted(() => {
  void loadHistoryTasks();
});

onBeforeUnmount(() => {
  stopPolling();
});

async function loadHistoryTasks() {
  historyLoading.value = true;
  try {
    historyTasks.value = await fetchClinicalEffectivenessTasks();
  } catch (error) {
    console.error(error);
  } finally {
    historyLoading.value = false;
  }
}

function resetAll() {
  dataUploads.value = [];
  analysisError.value = '';
  taskMessage.value = '';
  currentTaskId.value = '';
  currentTaskStatus.value = '';
  selectedHistoryTaskId.value = '';
  analysisResult.value = null;
  chartSelections.value = [];
  pendingAction.value = '';
  activeView.value = 'report';
  resetCleaningConditionRows();
  resetAnalysisConfigForm();
  resetNewChartForm();
  stopPolling();
}

function resetCleaningConditionRows() {
  cleaningConditionRows.value = [createCleaningConditionRow()];
}

function resetAnalysisConfigForm() {
  analysisConfigForm.baselineDefinition = composePeriodDefinitionText({
    fieldName: '',
    criteriaValue: '连续使用参蝉方子的周期中第一次用药周期'
  });
  analysisConfigForm.endpointDefinition = composePeriodDefinitionText({
    fieldName: '',
    criteriaValue: '连续使用参蝉方子的周期中最后一次用药周期'
  });
  baselinePeriodDraft.fieldName = '';
  baselinePeriodDraft.criteriaValue = '连续使用参蝉方子的周期中第一次用药周期';
  endpointPeriodDraft.fieldName = '';
  endpointPeriodDraft.criteriaValue = '连续使用参蝉方子的周期中最后一次用药周期';
  analysisConfigForm.effectiveRules = [{ fieldName: '', expectedValue: '' }];
  analysisConfigForm.ineffectiveRules = [{ fieldName: '', expectedValue: '' }];
  analysisConfigForm.primaryEndpoints = [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.secondaryEndpoints = [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.safetyIndicators = [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.subgroupFields = [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.chartRequests = [];
}

function resetNewChartForm() {
  newChartForm.chartId = '';
  newChartForm.title = '';
  newChartForm.metricLabel = '有效/无效人数';
  newChartForm.groupDimension = '总体分组';
  newChartForm.chartType = 'bar';
  newChartForm.scopeNote = '';
}

function onDataFileChange(event: Event) {
  const input = event.target as HTMLInputElement | null;
  const files = Array.from(input?.files ?? []);
  if (!files.length) return;
  const { validFiles, oversizedFiles } = splitResearchUploadFilesBySize(files);
  if (oversizedFiles.length) {
    ElMessage.error(buildResearchUploadLimitMessage('数据文件', oversizedFiles));
  }
  if (validFiles.length) {
    const existing = new Set(dataUploads.value.map((item) => `${item.name}-${item.file.size}`));
    validFiles.forEach((file) => {
      const key = `${file.name}-${file.size}`;
      if (existing.has(key)) return;
      uploadCounter += 1;
      dataUploads.value.push({
        id: `data-${uploadCounter}`,
        file,
        name: file.name,
        sizeLabel: formatResearchUploadFileSize(file.size)
      });
    });
  }
  if (input) input.value = '';
}

function removeDataUpload(id: string) {
  dataUploads.value = dataUploads.value.filter((item) => item.id !== id);
}

function clearDataUploads() {
  dataUploads.value = [];
}

async function submitTask() {
  if (!dataUploads.value.length) {
    ElMessage.warning('请先上传数据文件。');
    return;
  }
  analysisError.value = '';
  actionLoading.value = true;
  pendingAction.value = 'submit';
  try {
    const response = await submitClinicalEffectivenessTask(dataUploads.value.map((item) => item.file));
    currentTaskId.value = response.taskId;
    currentTaskStatus.value = response.status;
    taskMessage.value = response.message;
    selectedHistoryTaskId.value = response.taskId;
    startPolling(response.taskId);
    await loadHistoryTasks();
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '任务提交失败';
    actionLoading.value = false;
    pendingAction.value = '';
  }
}

async function applyCleaning() {
  if (!currentTaskId.value) return;
  const payload = buildCleaningRequestPayload();
  if (!payload.conditions.length) {
    ElMessage.warning('请至少新建一条数据清洗条件。');
    return;
  }
  analysisError.value = '';
  actionLoading.value = true;
  pendingAction.value = 'cleaning';
  try {
    await applyClinicalEffectivenessCleaning(currentTaskId.value, payload);
    startPolling(currentTaskId.value);
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '数据清洗提交失败';
    actionLoading.value = false;
    pendingAction.value = '';
  }
}

async function applyAnalysisConfig() {
  if (!currentTaskId.value) return;
  analysisError.value = '';
  actionLoading.value = true;
  pendingAction.value = 'analysis';
  try {
    await applyClinicalEffectivenessAnalysisConfig(currentTaskId.value, normalizeAnalysisConfigForm());
    startPolling(currentTaskId.value);
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '分析指标提交失败';
    actionLoading.value = false;
    pendingAction.value = '';
  }
}

async function refreshChartRecommendations() {
  if (!currentTaskId.value) return;
  analysisError.value = '';
  actionLoading.value = true;
  pendingAction.value = 'analysis';
  try {
    await applyClinicalEffectivenessAnalysisConfig(currentTaskId.value, normalizeAnalysisConfigForm(true));
    startPolling(currentTaskId.value);
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '图表更新失败';
    actionLoading.value = false;
    pendingAction.value = '';
  }
}

async function generateReport() {
  if (!currentTaskId.value) return;
  analysisError.value = '';
  actionLoading.value = true;
  pendingAction.value = 'report';
  try {
    await generateClinicalEffectivenessReport(currentTaskId.value, {
      selectedCharts: chartSelections.value.map((item) => ({
        chartId: item.chartId,
        chartType: item.chartType,
        selected: item.selected
      }))
    });
    startPolling(currentTaskId.value);
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '报告生成失败';
    actionLoading.value = false;
    pendingAction.value = '';
  }
}

function startPolling(taskId: string) {
  stopPolling();
  void syncTaskStatus(taskId);
  pollTimer = window.setInterval(() => {
    void syncTaskStatus(taskId);
  }, 2000);
}

function stopPolling() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer);
    pollTimer = null;
  }
}

async function syncTaskStatus(taskId: string) {
  try {
    const detail = await fetchClinicalEffectivenessTask(taskId);
    applyTaskDetail(detail);
    if (detail.status === 'completed' || detail.status === 'failed') {
      actionLoading.value = false;
      pendingAction.value = '';
      stopPolling();
      await loadHistoryTasks();
      if (detail.status === 'failed') {
        analysisError.value = detail.message;
      }
    }
  } catch (error) {
    console.error(error);
    actionLoading.value = false;
    pendingAction.value = '';
    stopPolling();
    analysisError.value = error instanceof Error ? error.message : '读取任务状态失败';
  }
}

function applyTaskDetail(detail: ClinicalEffectivenessTaskStatusResponse) {
  selectedHistoryTaskId.value = detail.taskId;
  currentTaskId.value = detail.taskId;
  currentTaskStatus.value = detail.status;
  taskMessage.value = detail.message;
  analysisResult.value = detail.result;
  if (detail.result?.cleaningConditions) {
    applyCleaningConditions(detail.result.cleaningConditions.conditions);
  } else {
    resetCleaningConditionRows();
  }
  if (detail.result?.analysisConfig) {
    applyAnalysisConfigForm(detail.result.analysisConfig);
  }
  chartSelections.value = detail.result?.chartRecommendations?.length
    ? detail.result.chartRecommendations.map((item) => ({ ...item, scopeNote: item.scopeNote || '' }))
    : [];
}

async function openHistoryTask(taskId: string) {
  analysisError.value = '';
  actionLoading.value = false;
  pendingAction.value = '';
  stopPolling();
  try {
    const detail = await fetchClinicalEffectivenessTask(taskId);
    applyTaskDetail(detail);
    if (detail.status === 'queued' || detail.status === 'running') {
      actionLoading.value = true;
      startPolling(taskId);
    }
  } catch (error) {
    console.error(error);
    analysisError.value = error instanceof Error ? error.message : '读取历史任务失败';
  }
}

async function removeHistoryTask(taskId: string) {
  deletingTaskId.value = taskId;
  try {
    await deleteClinicalEffectivenessTask(taskId);
    if (selectedHistoryTaskId.value === taskId) {
      selectedHistoryTaskId.value = '';
      currentTaskId.value = '';
      currentTaskStatus.value = '';
      taskMessage.value = '';
      analysisResult.value = null;
      chartSelections.value = [];
    }
    await loadHistoryTasks();
    ElMessage.success('历史任务已删除');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '删除失败');
  } finally {
    deletingTaskId.value = '';
  }
}

async function exportWordDocx() {
  if (!analysisResult.value || analysisResult.value.stage !== 'report_ready') {
    ElMessage.warning('当前没有可导出的报告。');
    return;
  }
  exportLoading.value = true;
  try {
    const { blob, fileName } = await exportClinicalEffectivenessDocx({
      result: {
        ...analysisResult.value,
        chartRecommendations: chartSelections.value
      }
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    ElMessage.success('Word 已开始下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '导出失败');
  } finally {
    exportLoading.value = false;
  }
}

function buildCleaningRequestPayload(): ClinicalEffectivenessCleaningRequest {
  return {
    conditions: cleaningConditionRows.value
      .filter((item) => item.fieldName.trim())
      .map((item) => ({
        fieldName: item.fieldName.trim(),
        criteriaValue: item.criteriaValue.trim()
      }))
  };
}

function applyCleaningConditions(conditions: ClinicalEffectivenessCleaningCondition[]) {
  const rows = conditions
    .filter((item) => item.fieldName?.trim())
    .map((item) => ({
      id: nextCleaningConditionId(),
      fieldName: item.fieldName,
      criteriaValue: item.criteriaValue || ''
    }));
  cleaningConditionRows.value = rows.length ? rows : [createCleaningConditionRow()];
}

function createCleaningConditionRow(): CleaningConditionRow {
  return {
    id: nextCleaningConditionId(),
    fieldName: '',
    criteriaValue: ''
  };
}

function nextCleaningConditionId() {
  cleaningConditionCounter += 1;
  return `cleaning-condition-${cleaningConditionCounter}`;
}

function addCleaningCondition() {
  cleaningConditionRows.value.push(createCleaningConditionRow());
}

function removeCleaningCondition(id: string) {
  if (cleaningConditionRows.value.length === 1) {
    cleaningConditionRows.value = [createCleaningConditionRow()];
    return;
  }
  cleaningConditionRows.value = cleaningConditionRows.value.filter((item) => item.id !== id);
  if (!cleaningConditionRows.value.length) {
    cleaningConditionRows.value = [createCleaningConditionRow()];
  }
}

function cleaningConditionPlaceholder(fieldName: string) {
  if (fieldName.includes('EASI')) return '0-69.6';
  if (fieldName.includes('BSA') || fieldName.includes('体表面积')) return '0-100';
  if (fieldName.includes('VAS')) return '0-10';
  if (fieldName.includes('生活质量')) return '0-30';
  if (fieldName.includes('证候') || fieldName.includes('症候')) return '0-24';
  return '如：0-69.6、有效、正常、皮炎、>=10';
}

function selectedCleaningFieldMeta(fieldName: string) {
  return selectableFields.value.find((item) => item.fieldName === fieldName) ?? null;
}

function normalizeAnalysisConfigForm(forceChartDraft = false): ClinicalEffectivenessAnalysisConfig {
  return {
    baselineDefinition: composePeriodDefinitionText(baselinePeriodDraft),
    endpointDefinition: composePeriodDefinitionText(endpointPeriodDraft),
    effectiveRules: analysisConfigForm.effectiveRules.filter((item) => item.fieldName.trim()),
    ineffectiveRules: analysisConfigForm.ineffectiveRules.filter((item) => item.fieldName.trim()),
    primaryEndpoints: analysisConfigForm.primaryEndpoints.filter((item) => item.fieldName.trim()),
    secondaryEndpoints: analysisConfigForm.secondaryEndpoints.filter((item) => item.fieldName.trim()),
    safetyIndicators: analysisConfigForm.safetyIndicators.filter((item) => item.fieldName.trim()),
    subgroupFields: analysisConfigForm.subgroupFields.filter((item) => item.fieldName.trim()),
    chartRequests:
      forceChartDraft || chartSelections.value.length
        ? chartSelections.value.map((item) => ({
            chartId: item.chartId,
            title: item.title,
            metricLabel: item.metricLabel,
            groupDimension: item.groupDimension,
            chartType: item.chartType,
            scopeNote: item.scopeNote || ''
          }))
        : []
  };
}

function applyAnalysisConfigForm(config: ClinicalEffectivenessAnalysisConfig) {
  analysisConfigForm.baselineDefinition = config.baselineDefinition;
  analysisConfigForm.endpointDefinition = config.endpointDefinition;
  const baselineParsed = parsePeriodDefinitionText(config.baselineDefinition);
  baselinePeriodDraft.fieldName = baselineParsed.fieldName;
  baselinePeriodDraft.criteriaValue = baselineParsed.criteriaValue;
  const endpointParsed = parsePeriodDefinitionText(config.endpointDefinition);
  endpointPeriodDraft.fieldName = endpointParsed.fieldName;
  endpointPeriodDraft.criteriaValue = endpointParsed.criteriaValue;
  analysisConfigForm.effectiveRules = config.effectiveRules.length
    ? config.effectiveRules.map((item) => ({ ...item }))
    : [{ fieldName: '', expectedValue: '' }];
  analysisConfigForm.ineffectiveRules = config.ineffectiveRules.length
    ? config.ineffectiveRules.map((item) => ({ ...item }))
    : [{ fieldName: '', expectedValue: '' }];
  analysisConfigForm.primaryEndpoints = config.primaryEndpoints.length
    ? config.primaryEndpoints.map((item) => ({ ...item }))
    : [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.secondaryEndpoints = config.secondaryEndpoints.length
    ? config.secondaryEndpoints.map((item) => ({ ...item }))
    : [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.safetyIndicators = config.safetyIndicators.length
    ? config.safetyIndicators.map((item) => ({ ...item }))
    : [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.subgroupFields = config.subgroupFields.length
    ? config.subgroupFields.map((item) => ({ ...item }))
    : [{ fieldName: '', criteriaValue: '' }];
  analysisConfigForm.chartRequests = config.chartRequests ?? [];
}

function addRule(key: RuleCollectionKey) {
  analysisConfigForm[key].push({ fieldName: '', expectedValue: '' });
}

function removeRule(key: RuleCollectionKey, index: number) {
  analysisConfigForm[key].splice(index, 1);
  if (!analysisConfigForm[key].length) {
    analysisConfigForm[key].push({ fieldName: '', expectedValue: '' });
  }
}

function addEndpoint(key: EndpointCollectionKey) {
  analysisConfigForm[key].push({ fieldName: '', criteriaValue: '' });
}

function removeEndpoint(key: EndpointCollectionKey, index: number) {
  analysisConfigForm[key].splice(index, 1);
  if (!analysisConfigForm[key].length) {
    analysisConfigForm[key].push({ fieldName: '', criteriaValue: '' });
  }
}

function addManualChart() {
  if (!newChartForm.metricLabel.trim()) {
    ElMessage.warning('请先选择图表指标。');
    return;
  }
  chartCounter += 1;
  chartSelections.value.push({
    chartId: `manual-chart-${chartCounter}`,
    title:
      newChartForm.title.trim() ||
      `${newChartForm.metricLabel}${newChartForm.groupDimension === '总体分组' ? '' : `按${newChartForm.groupDimension}`}`,
    chartType: newChartForm.chartType,
    supportedTypes: newChartForm.metricLabel.includes('比例') || newChartForm.metricLabel.includes('人数') ? ['bar', 'pie'] : ['bar'],
    metricLabel: newChartForm.metricLabel,
    groupDimension: newChartForm.groupDimension,
    methodSummary: '将根据当前研究配置和图表口径重新生成图形预览。',
    rationale: '新增图表用于补充当前疗效分析展示维度。',
    caption: '点击“更新图表预览”后，系统会基于当前图表配置生成新的图形。',
    scopeNote: newChartForm.scopeNote,
    available: true,
    selected: true,
    preview: {
      categories: ['待生成'],
      series: [{ name: '待生成', values: [0] }]
    }
  });
  resetNewChartForm();
  ElMessage.success('已加入待生成图表，请点击“更新图表预览”。');
}

function removeChart(index: number) {
  chartSelections.value.splice(index, 1);
}

function reportChartsForSection(title: string) {
  const safetyMetrics = new Set(
    (analysisResult.value?.analysisConfig?.safetyIndicators ?? [])
      .map((item) => item.fieldName.trim())
      .filter(Boolean)
  );
  if (title.includes('安全性分析')) {
    return selectedChartsForDisplay.value.filter(
      (item) => safetyMetrics.has(item.metricLabel) || item.title.includes('安全')
    );
  }
  if (title.includes('临床有效性分析')) {
    return selectedChartsForDisplay.value.filter(
      (item) => !safetyMetrics.has(item.metricLabel) && !item.title.includes('安全')
    );
  }
  return [];
}

function reportChartIndex(chartId: string) {
  const index = selectedChartsForDisplay.value.findIndex((item) => item.chartId === chartId);
  return index >= 0 ? index + 1 : 0;
}

function formatFieldRules(items: Array<{ fieldName: string; expectedValue: string }>) {
  const filtered = items.filter((item) => item.fieldName.trim());
  if (!filtered.length) return '未设置';
  return filtered.map((item) => `${item.fieldName}${item.expectedValue ? `=${item.expectedValue}` : ''}`).join('；');
}

function formatEndpointSelections(items: Array<{ fieldName: string; criteriaValue: string }>) {
  const filtered = items.filter((item) => item.fieldName.trim());
  if (!filtered.length) return '未设置';
  return filtered
    .map((item) => `${item.fieldName}${item.criteriaValue ? `（${item.criteriaValue}）` : ''}`)
    .join('；');
}

function composePeriodDefinitionText(draft: PeriodDefinitionDraft) {
  const fieldName = draft.fieldName.trim();
  const criteriaValue = draft.criteriaValue.trim();
  if (fieldName && criteriaValue) {
    return `${fieldName}：${criteriaValue}`;
  }
  return criteriaValue || fieldName || '';
}

function parsePeriodDefinitionText(value: string): PeriodDefinitionDraft {
  const text = value.trim();
  if (!text) {
    return {
      fieldName: '',
      criteriaValue: ''
    };
  }
  const match = text.match(/^([^：:]+)[：:]\s*(.+)$/);
  if (!match) {
    return {
      fieldName: '',
      criteriaValue: text
    };
  }
  return {
    fieldName: match[1].trim(),
    criteriaValue: match[2].trim()
  };
}

function taskStatusLabel(status: ClinicalEffectivenessTaskStatus | '') {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '处理中';
  if (status === 'completed') return '已完成';
  if (status === 'failed') return '失败';
  return '';
}

function maxChartValue(chart: ClinicalEffectivenessChartRecommendation) {
  const values = chart.preview.series.flatMap((item) => item.values);
  return Math.max(...values, 1);
}

function barWidth(chart: ClinicalEffectivenessChartRecommendation) {
  const categoryCount = Math.max(chart.preview.categories.length, 1);
  const seriesCount = Math.max(chart.preview.series.length, 1);
  return Math.max(18, 220 / categoryCount / seriesCount);
}

function barX(chart: ClinicalEffectivenessChartRecommendation, categoryIndex: number, seriesIndex: number) {
  const categoryGap = Math.max(90, 260 / Math.max(chart.preview.categories.length, 1));
  return 54 + categoryIndex * categoryGap + seriesIndex * (barWidth(chart) + 10);
}

function barHeight(chart: ClinicalEffectivenessChartRecommendation, value: number) {
  return (Math.max(value, 0) / maxChartValue(chart)) * 120;
}

function barY(chart: ClinicalEffectivenessChartRecommendation, value: number) {
  return 160 - barHeight(chart, value);
}

function barClass(index: number) {
  if (index === 1) return 'effectiveness-bar-secondary';
  if (index === 2) return 'effectiveness-bar-tertiary';
  return 'effectiveness-bar-primary';
}

function formatChartNumber(value: number) {
  return value % 1 === 0 ? `${value}` : value.toFixed(2);
}

function pieSlices(chart: ClinicalEffectivenessChartRecommendation) {
  const total = chart.preview.series[0]?.values.reduce((sum, value) => sum + value, 0) || 1;
  let offset = 0;
  const circumference = 2 * Math.PI * 64;
  const palette = ['#2f6cab', '#d9822b', '#5f8f74', '#7b6cc8', '#4f8f9d', '#cf6a6a'];
  return chart.preview.categories.map((label, index) => {
    const value = chart.preview.series[0]?.values[index] ?? 0;
    const fraction = value / total;
    const dash = `${fraction * circumference} ${circumference}`;
    const currentOffset = -offset * circumference;
    offset += fraction;
    return {
      key: `${chart.chartId}-${label}`,
      label,
      valueLabel: formatChartNumber(value),
      color: palette[index % palette.length],
      dashArray: dash,
      dashOffset: `${currentOffset}`
    };
  });
}
</script>

<style scoped>
.effectiveness-page {
  min-height: 100vh;
  padding: 18px;
  background: linear-gradient(180deg, #f5f6f8 0%, #eef2f6 100%);
}

.effectiveness-shell {
  width: min(1540px, 100%);
  margin: 0 auto;
  display: grid;
  gap: 10px;
}

.panel.light {
  border-radius: 16px;
  border: 1px solid rgba(31, 58, 88, 0.1);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 12px 28px rgba(17, 24, 39, 0.06);
}

.effectiveness-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
}

.effectiveness-topbar-main {
  min-width: 0;
  flex: 1 1 auto;
}

.effectiveness-eyebrow,
.effectiveness-section-eyebrow,
.effectiveness-summary-kicker {
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #7b8ba1;
}

.effectiveness-topbar-main h1,
.effectiveness-stage-head h2,
.effectiveness-results-head h3 {
  margin: 4px 0 0;
  font-size: 28px;
  line-height: 1.15;
  color: #17324d;
}

.effectiveness-topbar-actions,
.effectiveness-stage-actions,
.effectiveness-upload-actions,
.effectiveness-add-chart-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.effectiveness-alert {
  margin: 0;
}

.effectiveness-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 10px;
}

.effectiveness-sidebar,
.effectiveness-stage-panel {
  padding: 16px;
  display: grid;
  gap: 14px;
  align-content: start;
}

.effectiveness-summary-card,
.effectiveness-history-card,
.effectiveness-stage-body,
.effectiveness-section-panel,
.effectiveness-upload-panel,
.effectiveness-report-block,
.effectiveness-add-chart-card {
  display: grid;
  gap: 12px;
}

.effectiveness-summary-title {
  font-size: 18px;
  font-weight: 700;
  color: #17324d;
}

.effectiveness-summary-copy,
.effectiveness-summary-note,
.effectiveness-confirm-card p,
.effectiveness-upload-panel-head p,
.effectiveness-field-meta,
.effectiveness-chart-copy-grid p,
.effectiveness-word-cover p,
.effectiveness-word-section p,
.effectiveness-report-section p {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: #496174;
}

.effectiveness-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.effectiveness-chip,
.effectiveness-task-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid transparent;
  font-size: 12px;
}

.effectiveness-chip {
  background: rgba(47, 95, 143, 0.08);
  border-color: rgba(47, 95, 143, 0.16);
  color: #315674;
}

.effectiveness-task-status.is-running {
  background: rgba(219, 234, 254, 0.92);
  color: #1d4ed8;
  border-color: rgba(96, 165, 250, 0.32);
}

.effectiveness-task-status.is-completed {
  background: rgba(220, 252, 231, 0.94);
  color: #166534;
  border-color: rgba(74, 222, 128, 0.34);
}

.effectiveness-task-status.is-failed {
  background: rgba(254, 226, 226, 0.94);
  color: #b91c1c;
  border-color: rgba(248, 113, 113, 0.34);
}

.effectiveness-task-status.is-queued {
  background: rgba(255, 237, 213, 0.94);
  color: #9a3412;
  border-color: rgba(251, 146, 60, 0.32);
}

.effectiveness-confirm-card,
.effectiveness-upload-item,
.effectiveness-metric-chip,
.effectiveness-field-row,
.effectiveness-cleaning-condition-card,
.effectiveness-config-card,
.effectiveness-chart-card,
.effectiveness-report-chart-card,
.effectiveness-report-section,
.effectiveness-word-cover,
.effectiveness-word-section {
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(142, 160, 186, 0.22);
  background: rgba(255, 255, 255, 0.94);
}

.effectiveness-confirm-head,
.effectiveness-stage-head,
.effectiveness-section-panel-head,
.effectiveness-chart-head,
.effectiveness-subsection-title.row,
.effectiveness-rule-row,
.effectiveness-upload-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.effectiveness-confirm-head strong,
.effectiveness-upload-main strong,
.effectiveness-subsection-title,
.effectiveness-chart-copy-grid strong {
  color: #17324d;
}

.effectiveness-confirm-head span,
.effectiveness-upload-main span,
.effectiveness-field-meta span {
  font-size: 12px;
  color: #627487;
}

.effectiveness-hidden-input {
  display: none;
}

.effectiveness-empty,
.effectiveness-empty-inline {
  padding: 18px;
  border-radius: 16px;
  border: 1px dashed rgba(141, 159, 181, 0.4);
  background: rgba(247, 249, 252, 0.76);
}

.effectiveness-empty h3 {
  margin: 0 0 6px;
  color: #17324d;
}

.effectiveness-upload-panel {
  padding: 14px;
  border: 1px solid rgba(47, 95, 143, 0.12);
  background: linear-gradient(180deg, rgba(248, 251, 255, 0.96), rgba(242, 247, 252, 0.94));
}

.effectiveness-upload-panel-head h3,
.effectiveness-section-panel-head h3 {
  margin: 0;
  font-size: 18px;
  color: #1d2f43;
}

.effectiveness-upload-list,
.effectiveness-field-list,
.effectiveness-cleaning-condition-list,
.effectiveness-chart-grid,
.effectiveness-report-chart-grid,
.effectiveness-detected-metrics {
  display: grid;
  gap: 10px;
}

.effectiveness-upload-remove {
  border: none;
  background: transparent;
  color: #7b8ba1;
  cursor: pointer;
}

.effectiveness-detected-metrics {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.effectiveness-metric-chip {
  display: grid;
  gap: 4px;
}

.effectiveness-metric-chip.missing {
  background: rgba(255, 249, 235, 0.82);
}

.effectiveness-metric-chip span {
  font-size: 12px;
  color: #627487;
}

.effectiveness-field-row {
  display: grid;
  gap: 10px;
}

.effectiveness-field-row.active {
  border-color: rgba(47, 95, 143, 0.28);
  box-shadow: 0 10px 24px rgba(47, 95, 143, 0.08);
}

.effectiveness-field-main {
  display: grid;
  gap: 6px;
}

.effectiveness-field-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.effectiveness-cleaning-condition-list {
  gap: 12px;
}

.effectiveness-cleaning-condition-card {
  display: grid;
  gap: 10px;
  background: linear-gradient(180deg, rgba(250, 252, 255, 0.98), rgba(245, 248, 252, 0.94));
}

.effectiveness-cleaning-condition-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.effectiveness-cleaning-condition-grid {
  display: grid;
  grid-template-columns: minmax(240px, 320px) minmax(0, 1fr);
  gap: 12px;
}

.effectiveness-cleaning-condition-meta {
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(142, 160, 186, 0.16);
}

.effectiveness-form-grid.two,
.effectiveness-config-grid,
.effectiveness-chart-config-grid,
.effectiveness-chart-copy-grid,
.effectiveness-report-chart-grid {
  display: grid;
  gap: 12px;
}

.effectiveness-form-grid.two,
.effectiveness-chart-copy-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.effectiveness-config-grid,
.effectiveness-chart-grid,
.effectiveness-report-chart-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.effectiveness-config-card {
  display: grid;
  gap: 10px;
  background: linear-gradient(180deg, rgba(250, 252, 255, 0.98), rgba(245, 248, 252, 0.94));
}

.effectiveness-subsection-title {
  font-size: 16px;
  font-weight: 700;
}

.effectiveness-rule-list,
.effectiveness-endpoint-list {
  display: grid;
  gap: 8px;
}

.effectiveness-period-row {
  display: grid;
  grid-template-columns: minmax(220px, 300px) minmax(0, 1fr);
  gap: 12px;
  width: 100%;
}

.effectiveness-rule-row :deep(.el-select),
.effectiveness-rule-row :deep(.el-input),
.effectiveness-period-row :deep(.el-select),
.effectiveness-period-row :deep(.el-input) {
  flex: 1 1 0;
}

.effectiveness-chart-card {
  display: grid;
  gap: 12px;
}

.effectiveness-chart-title-wrap {
  display: grid;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}

.effectiveness-chart-head-actions {
  display: grid;
  gap: 8px;
  justify-items: end;
}

.effectiveness-chart-meta-line {
  font-size: 12px;
  color: #627487;
}

.effectiveness-chart-config-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.effectiveness-chart-copy-grid article {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(246, 249, 252, 0.9);
  border: 1px solid rgba(142, 160, 186, 0.16);
}

.effectiveness-chart-preview {
  padding: 12px;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(250, 252, 255, 0.98), rgba(245, 248, 252, 0.94));
  border: 1px solid rgba(142, 160, 186, 0.18);
}

.effectiveness-report-chart-card {
  display: grid;
  gap: 10px;
  background: linear-gradient(180deg, rgba(250, 252, 255, 0.98), rgba(245, 248, 252, 0.94));
}

.effectiveness-report-chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.effectiveness-report-chart-head span {
  font-size: 12px;
  color: #627487;
}

.effectiveness-report-chart-preview {
  padding: 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(142, 160, 186, 0.16);
}

.effectiveness-report-chart-card p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: #496174;
}

.effectiveness-svg {
  width: 100%;
  height: 220px;
}

.effectiveness-axis {
  stroke: #9fb0c3;
  stroke-width: 1.4;
}

.effectiveness-bar-primary {
  fill: #2f6cab;
}

.effectiveness-bar-secondary {
  fill: #d9822b;
}

.effectiveness-bar-tertiary {
  fill: #5f8f74;
}

.effectiveness-svg-label {
  fill: #64748b;
  font-size: 11px;
}

.effectiveness-svg-value {
  fill: #334155;
  font-size: 11px;
  text-anchor: middle;
}

.effectiveness-report-section p:last-child,
.effectiveness-word-section p:last-child,
.effectiveness-word-cover p:last-child {
  margin-bottom: 0;
}

.effectiveness-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.effectiveness-page :deep(.el-input__wrapper),
.effectiveness-page :deep(.el-select__wrapper),
.effectiveness-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.effectiveness-page :deep(.el-input__inner),
.effectiveness-page :deep(.el-select__selected-item),
.effectiveness-page :deep(.el-textarea__inner) {
  color: #243246;
}

.effectiveness-page :deep(.el-input__inner::placeholder),
.effectiveness-page :deep(.el-textarea__inner::placeholder),
.effectiveness-page :deep(.el-select__placeholder) {
  color: #8a97a6;
}

.effectiveness-page :deep(.el-input__wrapper.is-focus),
.effectiveness-page :deep(.el-select__wrapper.is-focused),
.effectiveness-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.effectiveness-page :deep(.el-button:not(.el-button--primary):not(.el-button--text):not(.is-text)) {
  background: linear-gradient(180deg, #ffffff 0%, #f5f8fc 100%);
  border-color: rgba(138, 162, 191, 0.48);
  color: #36526e;
  box-shadow: 0 8px 18px rgba(35, 63, 96, 0.08);
}

.effectiveness-page :deep(.el-button:not(.el-button--primary):not(.el-button--text):not(.is-text):hover) {
  background: linear-gradient(180deg, #fafdff 0%, #eef4fb 100%);
  border-color: rgba(92, 132, 180, 0.52);
  color: #274663;
}

.effectiveness-page :deep(.el-button--primary) {
  border-color: rgba(91, 137, 191, 0.9);
  background: linear-gradient(180deg, #83b6ef 0%, #66a3e6 100%);
  box-shadow: 0 10px 20px rgba(84, 130, 184, 0.16);
}

.effectiveness-page :deep(.el-button--primary:hover) {
  border-color: rgba(76, 123, 178, 0.96);
  background: linear-gradient(180deg, #75ace9 0%, #5b99dd 100%);
}

.effectiveness-page :deep(.effectiveness-upload-trigger.el-button--primary.is-plain) {
  border-color: rgba(89, 142, 205, 0.88);
  background: linear-gradient(180deg, #eef6ff 0%, #dcecff 100%);
  color: #2e5f96;
  box-shadow: 0 8px 18px rgba(70, 118, 173, 0.12);
}

.effectiveness-page :deep(.effectiveness-upload-trigger.el-button--primary.is-plain:hover) {
  border-color: rgba(72, 125, 187, 0.96);
  background: linear-gradient(180deg, #e4f0ff 0%, #cfe4ff 100%);
  color: #214e82;
}

.effectiveness-page :deep(.effectiveness-neutral-button.el-button) {
  color: #36526e;
}

.effectiveness-page :deep(.effectiveness-primary-button.el-button--primary) {
  color: #ffffff;
}

.effectiveness-report-cover {
  background: linear-gradient(180deg, rgba(250, 252, 255, 0.98), rgba(245, 248, 252, 0.94));
}

.effectiveness-word-cover h3,
.effectiveness-word-section h4 {
  margin: 0 0 8px;
  color: #17324d;
}

@media (max-width: 1280px) {
  .effectiveness-workspace {
    grid-template-columns: 1fr;
  }

  .effectiveness-detected-metrics,
  .effectiveness-form-grid.two,
  .effectiveness-config-grid,
  .effectiveness-cleaning-condition-grid,
  .effectiveness-period-row,
  .effectiveness-chart-grid,
  .effectiveness-chart-copy-grid,
  .effectiveness-chart-config-grid,
  .effectiveness-report-chart-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .effectiveness-topbar,
  .effectiveness-stage-head,
  .effectiveness-section-panel-head,
  .effectiveness-chart-head {
    flex-direction: column;
    align-items: stretch;
  }

  .effectiveness-topbar-actions,
  .effectiveness-stage-actions,
  .effectiveness-upload-actions {
    width: 100%;
    justify-content: stretch;
    flex-wrap: wrap;
  }

  .effectiveness-topbar-actions :deep(.el-button),
  .effectiveness-stage-actions :deep(.el-button),
  .effectiveness-upload-actions :deep(.el-button) {
    flex: 1 1 0;
  }

  .effectiveness-topbar-main h1,
  .effectiveness-stage-head h2 {
    font-size: 22px;
  }
}
</style>
