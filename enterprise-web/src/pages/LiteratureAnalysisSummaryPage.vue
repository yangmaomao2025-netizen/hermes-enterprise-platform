<template>
  <div class="literature-analysis-page">
    <div class="literature-analysis-shell">
      <header class="literature-analysis-topbar panel light">
        <div class="literature-analysis-topbar-main">
          <div class="literature-analysis-eyebrow">智能体工作台 / 文献分析总结智能体</div>
          <h1>文献分析总结智能体</h1>
        </div>

        <div class="literature-analysis-topbar-actions">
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

      <ResearchAgentNavStrip active-key="analysis" />

      <el-alert
        v-if="analysisError"
        class="literature-analysis-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="analysisError"
      />

      <section class="literature-analysis-workspace">
        <aside class="panel light literature-analysis-sidebar">
          <div class="literature-analysis-sidebar-head">
            <div>
              <div class="literature-analysis-section-eyebrow">背景研究方向</div>
              <h2>分析口径设定</h2>
            </div>
            <el-button text @click="showFilters = !showFilters">
              {{ showFilters ? '收起表单' : '展开表单' }}
            </el-button>
          </div>

          <el-collapse-transition>
            <div v-show="showFilters" class="literature-analysis-sidebar-form-wrap">
              <el-form label-position="top" class="literature-analysis-form">
                <div class="literature-analysis-form-grid">
                  <el-form-item label="研究疾病">
                    <el-input v-model="form.researchDisease" />
                  </el-form-item>
                  <el-form-item label="类型">
                    <el-input v-model="form.therapyType" />
                  </el-form-item>
                  <el-form-item label="辨证分型">
                    <el-input v-model="form.syndromePattern" />
                  </el-form-item>
                  <el-form-item label="中医疾病">
                    <el-input v-model="form.tcmDisease" />
                  </el-form-item>
                  <el-form-item label="西医疾病">
                    <el-input v-model="form.westernDisease" />
                  </el-form-item>
                  <el-form-item label="研究人群">
                    <el-input v-model="form.population" />
                  </el-form-item>
                  <el-form-item label="检索文献类型">
                    <el-input v-model="form.literatureTypes" />
                  </el-form-item>
                  <el-form-item label="限定检索时间范围">
                    <el-input v-model="form.timeRange" />
                  </el-form-item>
                </div>

                <el-form-item label="限定研究设计类型">
                  <el-input v-model="form.studyDesignTypes" type="textarea" :rows="3" resize="none" />
                </el-form-item>

              </el-form>
            </div>
          </el-collapse-transition>

          <section class="literature-analysis-upload-card">
            <div class="literature-analysis-block-title">上传文献</div>
            <div class="literature-analysis-empty-copy">
              支持一次上传多篇，系统会逐篇分析并生成整体对比摘要，单个文件不超过 50 MB。
            </div>
            <div class="literature-analysis-upload-actions">
              <el-button type="primary" plain @click="fileInputRef?.click()">
                <el-icon><UploadFilled /></el-icon>
                上传文献
              </el-button>
              <el-button :disabled="!uploadedFiles.length" @click="clearUploads">
                清空文献
              </el-button>
            </div>

            <input
              ref="fileInputRef"
              type="file"
              multiple
              class="literature-analysis-hidden-input"
              @change="onFileChange"
            />

            <div v-if="uploadedFiles.length" class="literature-analysis-upload-list">
              <div v-for="item in uploadedFiles" :key="item.id" class="literature-analysis-upload-item">
                <div class="literature-analysis-upload-item-main">
                  <strong>{{ item.name }}</strong>
                  <span>{{ item.sizeLabel }}</span>
                </div>
                <button type="button" class="literature-analysis-upload-remove" @click="removeUpload(item.id)">
                  <el-icon><Delete /></el-icon>
                </button>
              </div>
            </div>
            <div v-else class="literature-analysis-empty-copy">还没有上传文献。</div>

            <div class="literature-analysis-run-actions">
              <el-button type="primary" :loading="analysisLoading" :disabled="!uploadedFiles.length" @click="runAnalysis">
                开始分析
              </el-button>
            </div>

            <div v-if="analysisLoading" class="literature-analysis-task-note">
              {{ analysisProgressMessage }}
            </div>
          </section>

          <div class="literature-analysis-summary-card">
            <div class="literature-analysis-summary-kicker">任务摘要</div>
            <div class="literature-analysis-summary-copy">{{ displayedDirectionSummary }}</div>
            <div class="literature-analysis-tag-row">
              <span v-for="chip in directionChips" :key="chip" class="literature-analysis-tag">{{ chip }}</span>
            </div>
          </div>

          <div class="literature-analysis-history-card">
            <ResearchTaskHistoryList
              :items="historyTaskItems"
              :active-id="selectedHistoryTaskId"
              :loading="historyLoading"
              empty-text="暂无历史分析任务，完成一次分析后会显示在这里。"
              @open="openHistoryTask($event.taskId)"
              @delete-task="removeHistoryTask($event.taskId)"
            />
          </div>

          <div class="literature-analysis-sidebar-utility">
            <span>已上传 {{ displayedUploadedCount }} 篇</span>
            <span>已分析 {{ analyzedDocumentCount }} 篇</span>
            <span v-if="generatedAt">最近生成：{{ generatedAt }}</span>
          </div>

          <div class="literature-analysis-status-list">
            <article v-for="status in displayedSourceStatuses" :key="status.id" class="literature-analysis-status-item">
              <div class="literature-analysis-status-item-top">
                <strong>{{ status.label }}</strong>
                <span class="literature-analysis-status-chip" :class="`is-${status.status}`">
                  {{ sourceStatusLabel(status.status) }}
                </span>
              </div>
              <p>{{ status.detail }}</p>
            </article>
          </div>
        </aside>

        <section class="panel light literature-analysis-results-panel">
          <div class="literature-analysis-results-head">
            <div>
              <div class="literature-analysis-section-eyebrow">输出成果</div>
              <h2>文献分析总结报告</h2>
            </div>
            <div class="literature-analysis-results-actions">
              <el-button :loading="exportLoading" :disabled="!hasResult" @click="exportWordDocx">
                <el-icon><Download /></el-icon>
                下载 Word
              </el-button>
            </div>
          </div>

          <section v-if="showPendingState" class="literature-analysis-pending-card">
            <div class="literature-analysis-section-eyebrow">任务执行中</div>
            <h3>结构化分析框架已生成</h3>
            <p>{{ analysisTaskMessage || '系统正在逐篇解析纳入文献，并同步整理结构化分析与正文预览内容。' }}</p>
          </section>

          <el-tabs v-model="activeView" class="literature-analysis-results-tabs">
            <el-tab-pane label="结构化分析" name="report">
              <section class="literature-analysis-report-stage">
                <section class="literature-analysis-report-section literature-analysis-report-intro">
                  <div class="literature-analysis-block-title">一、整体说明</div>
                  <article class="literature-analysis-block emphasis">
                    <p>{{ report.directionSummary }}</p>
                  </article>
                  <div class="literature-analysis-tag-row">
                    <span v-for="chip in directionChips" :key="chip" class="literature-analysis-tag muted">{{ chip }}</span>
                  </div>
                  <div class="literature-analysis-report-meta">
                    <span>上传文献 {{ displayedUploadedCount }} 篇</span>
                    <span>已分析 {{ analyzedDocumentCount }} 篇</span>
                    <span>最近生成 {{ displayedGeneratedAt }}</span>
                  </div>
                </section>

                <section class="literature-analysis-report-section">
                  <div class="literature-analysis-block-title">
                    二、整体对比摘要
                    <el-button
                      text
                      type="danger"
                      class="literature-analysis-score-rule-trigger literature-analysis-score-rule-trigger-inline"
                      @click="showScoringRuleDialog = true"
                    >
                      （评分规则）
                    </el-button>
                  </div>
                  <section class="literature-analysis-comparison-stage">
                    <article class="literature-analysis-comparison-card literature-analysis-comparison-table-card">
                      <div class="literature-analysis-comparison-table-wrap">
                        <table class="literature-analysis-comparison-table">
                          <thead>
                            <tr>
                              <th>文献名称</th>
                              <th>推荐星级</th>
                              <th>证据类型</th>
                              <th>临床参考价值</th>
                              <th>立项支撑</th>
                              <th>方法学</th>
                              <th>证据补充</th>
                              <th>推荐评分</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="row in comparisonTableRows" :key="row.id">
                              <td class="is-title">
                                <a
                                  v-if="documentSourceUrl(row.id)"
                                  :href="documentSourceUrl(row.id)"
                                  class="literature-analysis-document-link"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {{ row.title }}
                                </a>
                                <span v-else>{{ row.title }}</span>
                              </td>
                              <td>
                                <div class="literature-analysis-star-cell">
                                  <span class="literature-analysis-star-text">{{ row.starText }}</span>
                                  <span class="literature-analysis-star-rating" :aria-label="`证据等级 ${row.starCount} 星`">
                                    <span
                                      v-for="(star, index) in row.starSlots"
                                      :key="`${row.id}-star-${index}`"
                                      class="literature-analysis-star"
                                      :class="{ active: star }"
                                    >
                                      ★
                                    </span>
                                  </span>
                                </div>
                              </td>
                              <td>{{ row.evidenceType }}</td>
                              <td>{{ row.clinicalReference }}</td>
                              <td>{{ row.projectBasis }}</td>
                              <td>{{ row.methodology }}</td>
                              <td>{{ row.evidenceAggregation }}</td>
                              <td>{{ row.recommendedScoreLabel }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </article>

                    <article class="literature-analysis-block">
                      <div class="literature-analysis-block-title">综合比较要点</div>
                      <ul class="literature-analysis-bullet-list">
                        <li v-for="item in displayedComparisonSummary.comparisonHighlights" :key="item">{{ item }}</li>
                      </ul>
                    </article>
                  </section>
                </section>

                <section class="literature-analysis-report-section">
                  <div class="literature-analysis-block-title">三、逐篇文献分析</div>
                  <div class="literature-analysis-document-workspace">
                    <aside class="literature-analysis-document-list">
                      <article
                        v-for="document in displayedDocuments"
                        :key="document.id"
                        class="literature-analysis-document-list-item"
                        :class="{ active: document.id === selectedDocumentId }"
                        @click="selectedDocumentId = document.id"
                        @keydown.enter.prevent="selectedDocumentId = document.id"
                        @keydown.space.prevent="selectedDocumentId = document.id"
                        tabindex="0"
                        role="button"
                      >
                        <div class="literature-analysis-document-list-top">
                          <span
                            class="literature-analysis-document-year"
                            :class="documentStatusClass(document)"
                          >
                            {{ documentStatusText(document) }}
                          </span>
                        </div>
                        <strong class="literature-analysis-document-list-title">
                          <a
                            v-if="documentSourceUrl(document.id)"
                            :href="documentSourceUrl(document.id)"
                            class="literature-analysis-document-link"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click.stop
                          >
                            {{ document.title }}
                          </a>
                          <span v-else>{{ document.title }}</span>
                        </strong>
                        <div class="literature-analysis-document-list-filemeta">
                          <span class="literature-analysis-document-filelabel">文件</span>
                          <span class="literature-analysis-document-filename">
                            {{ formatDisplayFileName(document.fileName) }}
                          </span>
                        </div>
                        <small class="literature-analysis-document-list-journal">{{ document.journal }}</small>
                      </article>
                    </aside>

                    <article v-if="selectedDocument" class="literature-analysis-document-detail">
                      <div class="literature-analysis-document-head">
                        <div class="literature-analysis-document-head-main">
                          <h3>
                            <a
                              v-if="documentSourceUrl(selectedDocument.id)"
                              :href="documentSourceUrl(selectedDocument.id)"
                              class="literature-analysis-document-link"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {{ selectedDocument.title }}
                            </a>
                            <span v-else>{{ selectedDocument.title }}</span>
                          </h3>
                          <div class="literature-analysis-document-filemeta">
                            <span class="literature-analysis-document-filelabel">源文件</span>
                            <span class="literature-analysis-document-filetext">
                              {{ formatDisplayFileName(selectedDocument.fileName) }}
                            </span>
                          </div>
                        </div>
                        <div class="literature-analysis-document-head-actions">
                          <el-button
                            plain
                            size="small"
                            :loading="rerunDocumentId === selectedDocument.id"
                            :disabled="!analysisTaskId || analysisLoading"
                            @click="rerunSelectedDocument"
                          >
                            <el-icon><RefreshRight /></el-icon>
                            重跑本篇
                          </el-button>
                          <span class="literature-analysis-detail-badge" :class="documentStatusClass(selectedDocument)">
                            {{ documentStatusText(selectedDocument) }}
                          </span>
                          <span class="literature-analysis-detail-badge muted">{{ selectedDocument.studyDesign }}</span>
                        </div>
                      </div>

                      <div class="literature-analysis-meta-grid">
                        <div class="literature-analysis-meta-card">
                          <div class="literature-analysis-meta-label">作者</div>
                          <div>{{ selectedDocument.authors }}</div>
                        </div>
                        <div class="literature-analysis-meta-card">
                          <div class="literature-analysis-meta-label">期刊 / 年份</div>
                          <div>{{ selectedDocument.journal }} / {{ selectedDocument.year }}</div>
                        </div>
                        <div class="literature-analysis-meta-card">
                          <div class="literature-analysis-meta-label">研究对象</div>
                          <div>{{ selectedDocument.population }}</div>
                        </div>
                        <div class="literature-analysis-meta-card">
                          <div class="literature-analysis-meta-label">干预措施</div>
                          <div>{{ selectedDocument.interventions }}</div>
                        </div>
                        <div class="literature-analysis-meta-card">
                          <div class="literature-analysis-meta-label">结局指标</div>
                          <div>{{ selectedDocument.outcomes }}</div>
                        </div>
                        <div class="literature-analysis-meta-card">
                          <div class="literature-analysis-meta-label">主要结果</div>
                          <div>{{ selectedDocument.mainResults }}</div>
                        </div>
                      </div>

                      <div class="literature-analysis-extract-grid">
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">文献摘要提要</div>
                          <p>{{ selectedDocument.abstractText }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">全文结构提取</div>
                          <ul class="literature-analysis-item-list compact">
                            <li
                              v-for="item in selectedDocument.fullTextStructure"
                              :key="`${selectedDocument.id}-${item}`"
                              class="literature-analysis-item"
                            >
                              {{ item }}
                            </li>
                          </ul>
                        </article>
                      </div>

                      <div class="literature-analysis-insight-grid">
                        <article class="literature-analysis-block emphasis">
                          <div class="literature-analysis-block-title">核心结论</div>
                          <p>{{ selectedDocument.coreConclusion }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">文献定位</div>
                          <p>{{ selectedDocument.literaturePositioning }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">临床参考价值</div>
                          <p>{{ selectedDocument.clinicalApplicability }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">潜在创新启示</div>
                          <p>{{ selectedDocument.innovationPoints }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">方法学质量</div>
                          <p>{{ selectedDocument.methodologyQuality }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">结局指标与结果解读</div>
                          <p>{{ selectedDocument.outcomeInterpretation }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">中医辨证相关性</div>
                          <p>{{ selectedDocument.tcmSyndromeRelevance }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">作为立项依据的适配性</div>
                          <p>{{ selectedDocument.projectBasisFit }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">作为综述引用的适配性</div>
                          <p>{{ selectedDocument.reviewCitationFit }}</p>
                        </article>
                        <article class="literature-analysis-block">
                          <div class="literature-analysis-block-title">纳入证据汇总的适配性</div>
                          <p>{{ selectedDocument.evidenceAggregationFit }}</p>
                        </article>
                        <article class="literature-analysis-block wide">
                          <div class="literature-analysis-block-title">文献价值与局限性评述</div>
                          <p>{{ selectedDocument.valueAndLimitations }}</p>
                        </article>
                      </div>
                    </article>

                    <article v-else class="literature-analysis-document-detail">
                      <div class="literature-analysis-empty-copy">
                        {{ analysisLoading ? '正在分析中，首篇文献完成后会在这里显示。' : '暂无可展示的分析结果。' }}
                      </div>
                    </article>
                  </div>
                </section>

              </section>
            </el-tab-pane>

            <el-tab-pane label="正文预览" name="word">
              <section class="literature-analysis-word-card">
                <div class="literature-analysis-word-card-head">
                  <div>
                    <div class="literature-analysis-summary-kicker">正文预览</div>
                    <h3>文献分析总结</h3>
                    <p class="literature-analysis-word-meta">{{ wordCoverResearchTopic }}</p>
                    <p class="literature-analysis-word-meta">{{ wordCoverStatus }}</p>
                  </div>
                </div>

                <div class="literature-analysis-word-scroll">
                  <div class="literature-analysis-word-paper">
                    <section
                      v-for="section in displayedWordSections"
                      :key="section.title"
                      class="literature-analysis-word-section"
                    >
                      <h4>{{ section.title }}</h4>
                      <p v-for="paragraph in section.paragraphs" :key="paragraph">
                        {{ paragraph }}
                      </p>
                      <div
                        v-if="section.title === '二、整体对比摘要'"
                        class="literature-analysis-word-table-wrap"
                      >
                        <table class="literature-analysis-word-table">
                          <thead>
                            <tr>
                              <th>文献名称</th>
                              <th>推荐星级</th>
                              <th>证据类型</th>
                              <th>临床参考价值</th>
                              <th>立项支撑</th>
                              <th>方法学</th>
                              <th>证据补充</th>
                              <th>推荐评分</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="row in comparisonTableRows" :key="`word-${row.id}`">
                              <td class="is-title">{{ row.title }}</td>
                              <td>{{ row.starText }}</td>
                              <td>{{ row.evidenceType }}</td>
                              <td>{{ row.clinicalReference }}</td>
                              <td>{{ row.projectBasis }}</td>
                              <td>{{ row.methodology }}</td>
                              <td>{{ row.evidenceAggregation }}</td>
                              <td>{{ row.recommendedScoreLabel }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                </div>
              </section>
            </el-tab-pane>
          </el-tabs>
        </section>
      </section>
    </div>

    <el-dialog
      v-model="showScoringRuleDialog"
      title="文献推荐评分评级规则"
      width="880px"
      class="literature-analysis-scoring-dialog"
    >
      <div class="literature-analysis-scoring-dialog-body">
        <p>
          推荐评分总分为 100 分，由证据类型、临床参考价值、立项支撑、方法学质量、证据补充价值五个维度综合构成，
          用于判断单篇文献在临床参考、科研立项和证据整合中的优先级。
        </p>

        <div class="literature-analysis-scoring-grid">
          <article class="literature-analysis-scoring-card">
            <h4>证据类型 30分</h4>
            <p>30分：系统评价、Meta分析、高质量RCT。</p>
            <p>24-28分：前瞻性队列、多中心研究、规范干预研究。</p>
            <p>18分：临床综述、评价指标综述、回顾性队列、病例对照、横断面研究。</p>
            <p>12分：病例系列、名医经验总结、机制探索、网络药理或分子对接研究。</p>
            <p>6分：证据基础薄弱，仅能提供有限参考。</p>
          </article>

          <article class="literature-analysis-scoring-card">
            <h4>临床参考价值 20分</h4>
            <p>20分：研究对象、疾病、干预和结局与目标课题高度一致，可直接参考。</p>
            <p>16分：临床相关性较高，可作为重要参考。</p>
            <p>12分：具有中等临床借鉴意义。</p>
            <p>8分：仅部分内容可借鉴。</p>
            <p>4分：临床外推性较弱。</p>
          </article>

          <article class="literature-analysis-scoring-card">
            <h4>立项支撑 20分</h4>
            <p>20分：可直接支撑研究背景、研究空白和课题必要性论证。</p>
            <p>16分：能支撑部分立项逻辑，如疾病负担、研究趋势和证据缺口。</p>
            <p>12分：可作为补充背景材料。</p>
            <p>8分：仅能提供一般性描述。</p>
            <p>4分：立项支撑作用较弱。</p>
          </article>

          <article class="literature-analysis-scoring-card">
            <h4>方法学质量 15分</h4>
            <p>15分：研究设计、纳排标准、样本量、统计分析和结局定义较规范。</p>
            <p>12分：方法总体较完整，存在少量可接受缺陷。</p>
            <p>9分：方法基本可读，但关键细节不足。</p>
            <p>6分：方法学缺陷较明显。</p>
            <p>缺失：未提取到足够方法学信息时不计分。</p>
          </article>

          <article class="literature-analysis-scoring-card">
            <h4>证据补充 15分</h4>
            <p>15分：能补足当前文献池关键空白，如补机制、补结局、补真实世界或补中医辨证特色。</p>
            <p>12分：能显著增强证据完整性。</p>
            <p>9分：有一定补充意义，但不是关键增量。</p>
            <p>6分：补充价值一般。</p>
            <p>3分：与已有文献重复度较高。</p>
          </article>
        </div>

        <div class="literature-analysis-scoring-rating-card">
          <h4>推荐评分分级</h4>
          <p>A级：85-100分，强推荐。</p>
          <p>B级：70-84分，推荐。</p>
          <p>C级：55-69分，选择性推荐。</p>
          <p>D级：40-54分，弱推荐。</p>
          <p>E级：40分以下，不推荐。</p>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ArrowLeft, Delete, Download, RefreshRight, UploadFilled } from '@element-plus/icons-vue';
import ResearchAgentNavStrip from '../components/ResearchAgentNavStrip.vue';
import ResearchTaskHistoryList from '../components/ResearchTaskHistoryList.vue';
import {
  buildLiteratureAnalysisDocumentSourceUrl,
  deleteLiteratureAnalysisTask,
  exportLiteratureAnalysisDocx,
  fetchLiteratureAnalysisTasks,
  fetchLiteratureAnalysisTask,
  rerunLiteratureAnalysisDocument,
  submitLiteratureAnalysisTask,
  type LiteratureAnalysisFormPayload,
  type LiteratureAnalysisResponse,
  type LiteratureAnalysisTaskHistoryItem,
  type LiteratureAnalysisTaskStatus,
  type LiteratureComparisonSummary,
  type LiteratureDocumentAnalysisItem,
  type LiteratureAnalysisSourceStatusItem,
  type LiteratureAnalysisWordSectionItem
} from '../services/literatureAnalysisApi';
import {
  buildResearchUploadLimitMessage,
  formatResearchUploadFileSize,
  splitResearchUploadFilesBySize
} from '../utils/researchUpload';

type LocalUploadItem = {
  id: string;
  file: File;
  name: string;
  sizeLabel: string;
};

type LiteratureComparisonTableRow = {
  id: string;
  title: string;
  starCount: number;
  starText: string;
  starSlots: boolean[];
  evidenceType: string;
  clinicalReference: string;
  projectBasis: string;
  methodology: string;
  evidenceAggregation: string;
  recommendedScore: number;
  recommendedLevel: string;
  recommendedScoreLabel: string;
};

const PLACEHOLDER = '暂无';
const TASK_POLL_INTERVAL_MS = 1800;

const router = useRouter();
const literatureAnalysisFormDefaults: LiteratureAnalysisFormPayload = {
  researchDisease: '特异性皮炎',
  therapyType: '中医',
  syndromePattern: '脾虚湿蕴型',
  tcmDisease: '湿疹',
  westernDisease: '特异性皮炎',
  population: '成年人',
  literatureTypes: '指南、共识、核心期刊、SCI、系统评价、Meta分析、RCT、队列研究等',
  timeRange: '近5年',
  studyDesignTypes: '横断面研究、病例对照研究、队列研究、前瞻性干预研究、随机对照试验、真实世界研究',
  analysisMode: 'direct_model'
};
const form = reactive({ ...literatureAnalysisFormDefaults });
const analysisResult = ref<LiteratureAnalysisResponse | null>(null);
const analysisLoading = ref(false);
const analysisError = ref('');
const analysisSubmitted = ref(false);
const submittedDirectionSummary = ref('');
const showFilters = ref(true);
const activeView = ref<'report' | 'word'>('report');
const uploadedFiles = ref<LocalUploadItem[]>([]);
const selectedDocumentId = ref('');
const fileInputRef = ref<HTMLInputElement | null>(null);
const historyTasks = ref<LiteratureAnalysisTaskHistoryItem[]>([]);
const historyLoading = ref(false);
const selectedHistoryTaskId = ref('');
const analysisTaskId = ref('');
const analysisTaskStatus = ref<'idle' | LiteratureAnalysisTaskStatus>('idle');
const analysisTaskMessage = ref('');
const rerunDocumentId = ref('');
const exportLoading = ref(false);
const deletingTaskId = ref('');
const showScoringRuleDialog = ref(false);
const historyTaskItems = computed(() =>
  historyTasks.value.map((task) => ({
    ...task,
    meta: `${task.analyzedCount ?? 0}/${task.documentCount ?? 0} 篇已解析`,
    deleteDisabled:
      deletingTaskId.value === task.taskId || task.status === 'queued' || task.status === 'running'
  }))
);
const shouldRevealCompletedContent = computed(
  () => analysisTaskStatus.value === 'completed' && Boolean(analysisResult.value)
);
const report = computed(() => (shouldRevealCompletedContent.value ? analysisResult.value : null) ?? createEmptyAnalysisResult());
const hasResult = computed(() => shouldRevealCompletedContent.value);
const showPendingState = computed(() => analysisTaskStatus.value === 'queued' || analysisTaskStatus.value === 'running');

let uploadCounter = 0;
let analysisPollingTimer: number | null = null;

function normalizeAnalysisMode(): LiteratureAnalysisFormPayload['analysisMode'] {
  return 'direct_model';
}

function clearAnalysisPollingTimer() {
  if (analysisPollingTimer !== null) {
    window.clearTimeout(analysisPollingTimer);
    analysisPollingTimer = null;
  }
}

function clearAnalysisTaskState() {
  clearAnalysisPollingTimer();
  analysisTaskId.value = '';
  analysisTaskStatus.value = 'idle';
  analysisTaskMessage.value = '';
  analysisLoading.value = false;
  rerunDocumentId.value = '';
  deletingTaskId.value = '';
}

function clearAnalysisOutput() {
  clearAnalysisTaskState();
  analysisResult.value = null;
  analysisSubmitted.value = false;
  submittedDirectionSummary.value = '';
  analysisError.value = '';
  selectedHistoryTaskId.value = '';
}

function isDocumentAnalyzed(item: LiteratureDocumentAnalysisItem) {
  return item.coreConclusion !== PLACEHOLDER || item.abstractText !== PLACEHOLDER;
}

function isMeaningfulDocumentValue(value?: string) {
  const normalized = (value || '').trim();
  return Boolean(normalized && normalized !== PLACEHOLDER && normalized !== '待补充');
}

function normalizeTitleKey(value?: string) {
  return (value || '')
    .trim()
    .replace(/[《》"'“”‘’]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function isDocumentPartiallyCompleted(item: LiteratureDocumentAnalysisItem) {
  if (!isDocumentAnalyzed(item)) {
    return false;
  }
  const requiredFields = [
    item.authors,
    item.journal,
    item.population,
    item.interventions,
    item.outcomes,
    item.mainResults
  ];
  return requiredFields.some((value) => !isMeaningfulDocumentValue(value));
}

function createComparisonSummarySkeleton(): LiteratureComparisonSummary {
  return {
    overview: '提交任务后，这里将汇总整体证据概况、研究差异与方法学特征。',
    highEvidenceDocs: ['待分析后补充高证据等级文献。'],
    clinicalReferenceDocs: ['待分析后补充更适合作为临床参考的文献。'],
    projectBasisDocs: ['待分析后补充更适合作为科研立项依据的文献。'],
    weakMethodologyDocs: ['待分析后补充存在明显方法学不足的文献。'],
    evidenceAggregationDocs: ['待分析后补充适合纳入证据汇总的文献。'],
    comparisonHighlights: ['待分析后补充多篇文献之间的核心对比亮点。']
  };
}

function createComparisonTableSkeletonRows(count: number): LiteratureComparisonTableRow[] {
  const rowCount = Math.max(count, 3);
  return Array.from({ length: rowCount }, (_, index) => ({
    id: `placeholder-${index + 1}`,
    title: `待分析文献 ${index + 1}`,
    starCount: 0,
    starText: '待分析',
    starSlots: [false, false, false, false, false],
    evidenceType: '待分析',
    clinicalReference: '待分析',
    projectBasis: '待分析',
    methodology: '待分析',
    evidenceAggregation: '待分析',
    recommendedScore: 0,
    recommendedLevel: '',
    recommendedScoreLabel: '待分析'
  }));
}

function createSkeletonWordSections(): LiteratureAnalysisWordSectionItem[] {
  return [
    {
      title: '一、整体说明',
      paragraphs: ['提交任务并完成分析后，这里将概括本轮纳入文献范围、分析目标和报告使用场景。']
    },
    {
      title: '二、整体对比摘要',
      paragraphs: ['分析完成后，这里将汇总证据等级、文献类型分布、临床参考价值和方法学差异。']
    },
    {
      title: '三、逐篇文献分析',
      paragraphs: ['分析完成后，这里将按文献逐篇归纳研究设计、核心结论、定位判断与局限性。']
    }
  ];
}

function createEmptyAnalysisResult(): LiteratureAnalysisResponse {
  return {
    generatedAt: '',
    directionSummary:
      '当前已生成结构化分析框架。提交任务后，系统将逐篇提取文献研究要点、核心结论、方法学判断及综合比较意见，并在当前版式中持续填充。',
    sourceStatuses: [],
    documents: [],
    comparisonSummary: createComparisonSummarySkeleton(),
    wordPreviewSections: createSkeletonWordSections()
  };
}

function buildWordPreviewSections(source: LiteratureAnalysisResponse): LiteratureAnalysisWordSectionItem[] {
  const documents = source.documents?.length ? source.documents : [];
  const comparison = source.comparisonSummary ?? createComparisonSummarySkeleton();
  if (!documents.length) {
    return createSkeletonWordSections();
  }
  return [
    {
      title: '一、整体说明',
      paragraphs: [
        '本报告基于当前纳入文献的标准化提取、结构化整理与整体比较形成，旨在为后续临床研究、科研立项与综述写作提供可直接调用的文献证据底稿。',
        source.directionSummary || '本轮文献分析围绕既定研究方向展开，重点关注纳入文献对临床研究与科研设计的支撑意义。',
        `本轮共纳入 ${documents.length} 篇文献，内容覆盖 ${form.population}、${form.westernDisease || form.researchDisease}、${form.syndromePattern}、${form.therapyType} 等关键研究要素，并在逐篇分析基础上同步形成整体对比摘要。`
      ]
    },
    {
      title: '二、整体对比摘要',
      paragraphs: [
        `从整体证据格局看，本轮纳入的 ${documents.length} 篇文献已形成一定研究基础，但在证据强度、研究设计与临床适用性方面仍存在明显差异。`,
        `证据等级相对较高的文献主要集中在：${comparison.highEvidenceDocs.join('；') || '待补充。'}`,
        `临床参考价值相对较高的文献主要包括：${comparison.clinicalReferenceDocs.join('；') || '待补充。'}`,
        `更适合作为科研立项依据的文献主要包括：${comparison.projectBasisDocs.join('；') || '待补充。'}`,
        `方法学局限性较为明显的文献主要包括：${comparison.weakMethodologyDocs.join('；') || '待补充。'}`,
        `若需进一步开展综述归纳或证据整合，可优先关注：${comparison.evidenceAggregationDocs.join('；') || '待补充。'}`
      ]
    },
    {
      title: '三、逐篇文献分析',
      paragraphs: documents.map((document, index) => {
        const title = document.title || `文献 ${index + 1}`;
        const studyDesign = isMeaningfulDocumentValue(document.studyDesign) ? document.studyDesign : '研究设计待补充';
        const positioning = isMeaningfulDocumentValue(document.literaturePositioning) ? document.literaturePositioning : '文献定位待补充';
        const evidenceGrade = isMeaningfulDocumentValue(document.methodologyQuality) ? document.methodologyQuality : '方法学评价待补充';
        const conclusion = isMeaningfulDocumentValue(document.coreConclusion) ? document.coreConclusion : '核心结论待补充';
        return `${index + 1}. ${title}。研究设计：${studyDesign}。文献定位：${positioning}。方法学与局限性：${evidenceGrade}。1句话核心结论：${conclusion}`;
      })
    }
  ];
}

function documentStatusText(item: LiteratureDocumentAnalysisItem) {
  if (!isDocumentAnalyzed(item)) {
    return '待分析';
  }
  if (isDocumentPartiallyCompleted(item)) {
    return '待补充';
  }
  return '已完成';
}

function documentStatusClass(item: LiteratureDocumentAnalysisItem) {
  if (!isDocumentAnalyzed(item)) {
    return 'is-pending';
  }
  if (isDocumentPartiallyCompleted(item)) {
    return 'is-partial';
  }
  return 'ready';
}

function formatDisplayFileName(fileName: string) {
  const normalized = (fileName || '').trim();
  if (!normalized) {
    return PLACEHOLDER;
  }
  return normalized.replace(/\.[^.]+$/, '');
}

function documentSourceUrl(documentId: string) {
  const taskId = activeDocumentTaskId.value;
  if (!taskId || !documentId || documentId.startsWith('placeholder-')) {
    return '';
  }
  return buildLiteratureAnalysisDocumentSourceUrl(taskId, documentId);
}

function normalizeComparisonCellText(value?: string) {
  return isMeaningfulDocumentValue(value) ? value!.trim() : '待分析';
}

function containsAnyText(text: string, ...needles: string[]) {
  const normalized = (text || '').toLowerCase();
  return needles.some((needle) => normalized.includes(needle.toLowerCase()));
}

function isWeakMethodologyText(text: string) {
  return containsAnyText(text, '不足', '局限', '薄弱', '偏倚', '样本量小', '证据较弱', '质量较低');
}

function isGoodMethodologyText(text: string) {
  return containsAnyText(text, '严谨', '规范', '较高', '高质量', '证据等级高', '质量较好', '质量高');
}

function isStrongClinicalReferenceText(text: string) {
  return containsAnyText(text, '可直接', '直接参考', '直接指导', '临床可操作性', '可用于制定', '直观的参考范例');
}

function isModerateClinicalReferenceText(text: string) {
  return containsAnyText(text, '临床参考', '提供思路', '提供指导', '可作为参考', '有助于', '指导辨证', '方法参考');
}

function isWeakClinicalReferenceText(text: string) {
  return containsAnyText(
    text,
    '尚未进行临床试验验证',
    '需进一步基础实验及临床研究',
    '不能直接替代',
    '谨慎解读',
    '理论依据',
    '基础研究',
    '间接参考'
  );
}

function isStrongProjectBasisText(text: string) {
  return containsAnyText(text, '立项依据', '研究空白', '必要性', '直接支撑', '核心支撑');
}

function isModerateProjectBasisText(text: string) {
  return containsAnyText(text, '可作为', '提供理论依据', '前期基础', '背景支撑', '支撑研究设计', '指标选择的参考');
}

function isWeakProjectBasisText(text: string) {
  return containsAnyText(text, '不直接提供', '不宜单独替代', '仅作为背景', '证据等级有限', '仅供参考');
}

function resolveEvidenceType(document: LiteratureDocumentAnalysisItem) {
  return normalizeComparisonCellText(document.studyDesign);
}

function buildEvidenceTypeText(document: LiteratureDocumentAnalysisItem) {
  return `${document.studyDesign || ''} ${document.literaturePositioning || ''} ${document.title || ''} ${document.methodologyQuality || ''}`;
}

function isExperienceSummaryDocument(document: LiteratureDocumentAnalysisItem) {
  return containsAnyText(
    buildEvidenceTypeText(document),
    '经验总结',
    '名医经验',
    '医案',
    '验案',
    '临证经验',
    '病例经验'
  );
}

function isMechanismOrComputationalDocument(document: LiteratureDocumentAnalysisItem) {
  return containsAnyText(
    buildEvidenceTypeText(document),
    '机制研究',
    '网络药理',
    '分子对接',
    '动物实验',
    '细胞实验',
    '基础研究',
    '机制文献'
  );
}

function isReviewOrMechanismEvidenceDocument(document: LiteratureDocumentAnalysisItem) {
  return containsAnyText(
    buildEvidenceTypeText(document),
    '综述',
    'review',
    '现状与展望',
    '研究进展'
  );
}

function isStrongInterventionalEvidenceDocument(document: LiteratureDocumentAnalysisItem) {
  const evidenceText = buildEvidenceTypeText(document);
  if (
    containsAnyText(
      evidenceText,
      '不涉及随机对照',
      '未采用随机对照',
      '非随机对照',
      '不涉及固定干预',
      '不涉及单一临床结局'
    )
  ) {
    return false;
  }
  return containsAnyText(evidenceText, '随机对照', 'rct', '双盲', 'iii 期', 'iii期', 'phase 3', '临床试验');
}

function isModerateInterventionalEvidenceDocument(document: LiteratureDocumentAnalysisItem) {
  const evidenceText = buildEvidenceTypeText(document);
  if (
    containsAnyText(
      evidenceText,
      '不涉及固定干预',
      '不涉及单一临床结局',
      '经验总结',
      '综述',
      '机制'
    )
  ) {
    return false;
  }
  return containsAnyText(evidenceText, '队列', '前瞻性', 'prospective', 'cohort', '多中心', '真实世界', '干预研究');
}

function scoreEvidenceType(document: LiteratureDocumentAnalysisItem) {
  if (!isDocumentAnalyzed(document) || !isMeaningfulDocumentValue(document.studyDesign)) {
    return 0;
  }
  const evidenceText = buildEvidenceTypeText(document);
  if (containsAnyText(evidenceText, '系统评价', 'meta分析', 'meta analysis', 'meta-analysis', '荟萃')) {
    return 30;
  }
  if (containsAnyText(evidenceText, '指南', '共识')) {
    return 28;
  }
  if (isExperienceSummaryDocument(document) || isMechanismOrComputationalDocument(document)) {
    return 12;
  }
  if (isReviewOrMechanismEvidenceDocument(document)) {
    return 18;
  }
  if (isStrongInterventionalEvidenceDocument(document)) {
    return 28;
  }
  if (isModerateInterventionalEvidenceDocument(document)) {
    return 24;
  }
  if (
    containsAnyText(
      evidenceText,
      '回顾性',
      '横断面',
      '病例对照',
      'retrospective',
      'cross-sectional',
      'case-control'
    )
  ) {
    return 18;
  }
  if (containsAnyText(evidenceText, '病例系列', '病例报告')) {
    return 12;
  }
  return 6;
}

function scoreNarrativeByBands(
  value: string | undefined,
  options: {
    max: number;
    high: number;
    medium: number;
    low: number;
    veryLow: number;
    highKeywords: string[];
    mediumKeywords: string[];
    lowKeywords: string[];
    veryLowKeywords: string[];
  }
) {
  if (!isMeaningfulDocumentValue(value)) {
    return 0;
  }
  const text = value || '';
  if (containsAnyText(text, ...options.veryLowKeywords)) {
    return options.veryLow;
  }
  if (containsAnyText(text, ...options.lowKeywords)) {
    return options.low;
  }
  if (containsAnyText(text, ...options.highKeywords)) {
    return options.high;
  }
  if (containsAnyText(text, ...options.mediumKeywords)) {
    return options.medium;
  }
  return Math.round(options.max * 0.6);
}

function scoreClinicalReference(value: string | undefined, isHighlighted: boolean) {
  if (!isMeaningfulDocumentValue(value)) {
    return 0;
  }
  const text = value || '';
  if (isWeakClinicalReferenceText(text)) {
    return isHighlighted ? 12 : 8;
  }
  if (isStrongClinicalReferenceText(text)) {
    return 20;
  }
  if (isHighlighted || isModerateClinicalReferenceText(text)) {
    return 16;
  }
  if (containsAnyText(text, '部分', '间接', '一般', '有限')) {
    return 8;
  }
  return 12;
}

function scoreProjectBasis(value: string | undefined, isHighlighted: boolean) {
  if (!isMeaningfulDocumentValue(value)) {
    return 0;
  }
  const text = value || '';
  if (isWeakProjectBasisText(text)) {
    return isHighlighted ? 12 : 8;
  }
  if (isStrongProjectBasisText(text)) {
    return 20;
  }
  if (isHighlighted || isModerateProjectBasisText(text)) {
    return 16;
  }
  if (containsAnyText(text, '一般', '有限', '部分')) {
    return 8;
  }
  return 12;
}

function scoreMethodology(value: string | undefined, isWeakMethodologyDocument: boolean) {
  if (!isMeaningfulDocumentValue(value)) {
    return 0;
  }
  const text = value || '';
  if (isWeakMethodologyDocument || isWeakMethodologyText(text)) {
    return 6;
  }
  if (isGoodMethodologyText(text)) {
    return 15;
  }
  if (containsAnyText(text, '较完整', '完整', '可接受', '中等', '基本规范')) {
    return 12;
  }
  return 9;
}

function scoreEvidenceAggregation(value: string | undefined, isHighlighted: boolean) {
  if (isHighlighted) {
    return 15;
  }
  return scoreNarrativeByBands(value, {
    max: 15,
    high: 15,
    medium: 12,
    low: 6,
    veryLow: 3,
    highKeywords: ['补充空白', '关键补充', '适宜纳入证据汇总', '增强证据完整性', '核心补充'],
    mediumKeywords: ['补充', '有助于', '可纳入', '支持汇总'],
    lowKeywords: ['一般', '部分'],
    veryLowKeywords: ['重复度较高', '重复', '有限']
  });
}

function resolveRecommendationLevel(score: number) {
  if (score >= 85) return 'A级';
  if (score >= 70) return 'B级';
  if (score >= 55) return 'C级';
  if (score >= 40) return 'D级';
  return 'E级';
}

function resolveStarCountByScore(score: number) {
  if (score >= 90) return 5;
  if (score >= 75) return 4;
  if (score >= 60) return 3;
  if (score >= 45) return 2;
  return 1;
}

const directionChips = computed(() => [
  form.researchDisease,
  form.therapyType,
  form.syndromePattern,
  form.tcmDisease,
  form.population,
  form.timeRange
]);

const currentDirectionSummary = computed(
  () =>
    `本轮围绕“${form.population}${form.westernDisease}（检索按特应性皮炎标准术语理解）${form.therapyType}${form.syndromePattern}”展开，优先关注 ${form.literatureTypes} 与 ${form.studyDesignTypes}。`
);

const displayedDirectionSummary = computed(() => {
  if (analysisResult.value?.directionSummary) return analysisResult.value.directionSummary;
  if (submittedDirectionSummary.value) return submittedDirectionSummary.value;
  return '请先填写背景研究方向并上传一篇或多篇文献，再开始分析。';
});

const displayedDocuments = computed(() => {
  if (shouldRevealCompletedContent.value && analysisResult.value?.documents?.length) {
    return analysisResult.value.documents;
  }
  return [];
});

const selectedDocument = computed(
  () => displayedDocuments.value.find((item) => item.id === selectedDocumentId.value) || displayedDocuments.value[0] || null
);

const displayedComparisonSummary = computed<LiteratureComparisonSummary>(() => {
  if (shouldRevealCompletedContent.value && analysisResult.value?.comparisonSummary) {
    return analysisResult.value.comparisonSummary;
  }
  if (analysisLoading.value) {
    return {
      ...createComparisonSummarySkeleton(),
      overview: '文献分析进行中，整体对比摘要生成后会显示。'
    };
  }
  if (analysisSubmitted.value) {
    return {
      ...createComparisonSummarySkeleton(),
      overview: '当前任务已提交，整体对比摘要将在分析完成后填充。'
    };
  }
  return createComparisonSummarySkeleton();
});

const comparisonTableRows = computed<LiteratureComparisonTableRow[]>(() => {
  if (!shouldRevealCompletedContent.value) {
    const currentHistoryTask = historyTasks.value.find((item) => item.taskId === selectedHistoryTaskId.value);
    const pendingCount = currentHistoryTask?.documentCount ?? uploadedFiles.value.length;
    return createComparisonTableSkeletonRows(pendingCount);
  }
  const comparison = displayedComparisonSummary.value;
  const clinicalReferenceSet = new Set((comparison.clinicalReferenceDocs || []).map((item) => normalizeTitleKey(item)));
  const projectBasisSet = new Set((comparison.projectBasisDocs || []).map((item) => normalizeTitleKey(item)));
  const weakMethodologySet = new Set((comparison.weakMethodologyDocs || []).map((item) => normalizeTitleKey(item)));
  const evidenceAggregationSet = new Set((comparison.evidenceAggregationDocs || []).map((item) => normalizeTitleKey(item)));

  return displayedDocuments.value
    .map((document) => {
      const title = document.title || formatDisplayFileName(document.fileName) || PLACEHOLDER;
      const titleKey = normalizeTitleKey(title);
      const evidenceTypeScore = scoreEvidenceType(document);
      const clinicalScore = scoreClinicalReference(document.clinicalApplicability, clinicalReferenceSet.has(titleKey));
      const projectScore = scoreProjectBasis(document.projectBasisFit, projectBasisSet.has(titleKey));
      const methodologyScore = scoreMethodology(document.methodologyQuality, weakMethodologySet.has(titleKey));
      const evidenceAggregationScore = scoreEvidenceAggregation(
        document.evidenceAggregationFit,
        evidenceAggregationSet.has(titleKey)
      );
      const recommendedScore =
        evidenceTypeScore + clinicalScore + projectScore + methodologyScore + evidenceAggregationScore;
      const recommendedLevel = resolveRecommendationLevel(recommendedScore);
      const starCount = resolveStarCountByScore(recommendedScore);
      return {
        id: document.id,
        title,
        starCount,
        starText: `${starCount}星`,
        starSlots: Array.from({ length: 5 }, (_, index) => index < starCount),
        evidenceType: resolveEvidenceType(document),
        clinicalReference: normalizeComparisonCellText(document.clinicalApplicability),
        projectBasis: normalizeComparisonCellText(document.projectBasisFit),
        methodology: normalizeComparisonCellText(document.methodologyQuality),
        evidenceAggregation: normalizeComparisonCellText(document.evidenceAggregationFit),
        recommendedScore,
        recommendedLevel,
        recommendedScoreLabel: `${recommendedScore}分（${recommendedLevel}）`
      };
    })
    .sort((left, right) => {
      const starDiff = right.starCount - left.starCount;
      if (starDiff !== 0) return starDiff;
      const scoreDiff = right.recommendedScore - left.recommendedScore;
      if (scoreDiff !== 0) return scoreDiff;
      return left.title.localeCompare(right.title, 'zh-CN');
    });
});

const displayedWordSections = computed<LiteratureAnalysisWordSectionItem[]>(() => {
  return buildWordPreviewSections(report.value);
});

const analysisSourceId = computed(() => 'direct-model');
const activeDocumentTaskId = computed(() => analysisTaskId.value || selectedHistoryTaskId.value || '');

const displayedSourceStatuses = computed<LiteratureAnalysisSourceStatusItem[]>(() => {
  if (analysisResult.value?.sourceStatuses?.length) return analysisResult.value.sourceStatuses;

  const openClawStatus =
    analysisTaskStatus.value === 'queued'
      ? 'queued'
      : analysisTaskStatus.value === 'running'
        ? 'running'
        : 'warning';

  const openClawDetail = analysisLoading.value
    ? analysisTaskMessage.value || '正在调用模型解析文献，请稍候。'
    : analysisSubmitted.value
      ? '分析结果暂未返回。'
      : '点击“开始分析”后，将调用模型生成逐篇分析与整体摘要。';

  return [
    {
      id: 'upload',
      label: '上传文献',
      status: uploadedFiles.value.length ? 'success' : 'warning',
      detail: uploadedFiles.value.length ? `已准备 ${uploadedFiles.value.length} 篇文献，等待开始分析。` : '尚未上传文献。',
      itemCount: uploadedFiles.value.length
    },
    {
      id: analysisSourceId.value,
      label: '直连模型',
      status: openClawStatus,
      detail: openClawDetail,
      itemCount: uploadedFiles.value.length || null
    }
  ];
});

const displayedUploadedCount = computed(() => {
  const uploadItemCount = analysisResult.value?.sourceStatuses?.find((item) => item.id === 'upload')?.itemCount;
  if (typeof uploadItemCount === 'number') {
    return uploadItemCount;
  }
  const currentHistoryTask = historyTasks.value.find((item) => item.taskId === selectedHistoryTaskId.value);
  if (typeof currentHistoryTask?.documentCount === 'number') {
    return currentHistoryTask.documentCount;
  }
  return uploadedFiles.value.length;
});

const analyzedDocumentCount = computed(() => {
  const modelItemCount = analysisResult.value?.sourceStatuses?.find((item) => item.id === analysisSourceId.value)?.itemCount;
  if (typeof modelItemCount === 'number') {
    return modelItemCount;
  }
  return (
    analysisResult.value?.documents?.filter(isDocumentAnalyzed).length ?? 0
  );
});
const generatedAt = computed(() => (hasResult.value ? analysisResult.value?.generatedAt || '' : ''));
const displayedGeneratedAt = computed(() => generatedAt.value || '尚未生成');
const analysisProgressMessage = computed(() =>
  analysisLoading.value ? analysisTaskMessage.value || '文献分析进行中，请稍候。' : ''
);
const wordCoverResearchTopic = computed(() =>
  `分析主题：${[form.population, form.westernDisease || form.researchDisease, form.syndromePattern, form.therapyType]
    .filter(Boolean)
    .join(' / ')}`
);
const wordCoverStatus = computed(() =>
  `正文状态：${hasResult.value ? '分析完成，正文内容已填充' : '结构化框架已生成，待分析完成后填充'}`
);

async function loadHistoryTasks() {
  historyLoading.value = true;
  try {
    historyTasks.value = await fetchLiteratureAnalysisTasks();
  } catch (error) {
    console.error(error);
    historyTasks.value = [];
  } finally {
    historyLoading.value = false;
  }
}

function upsertHistoryTaskFromDetail(task: Awaited<ReturnType<typeof fetchLiteratureAnalysisTask>>) {
  const analyzedCount = task.result?.documents?.filter(isDocumentAnalyzed).length ?? 0;
  const documentCount =
    task.result?.sourceStatuses?.find((item) => item.id === 'upload')?.itemCount ?? task.result?.documents?.length ?? 0;
  const historyItem: LiteratureAnalysisTaskHistoryItem = {
    taskId: task.taskId,
    title: `${task.form.population || ''} ${task.form.westernDisease || task.form.researchDisease || ''} ${task.form.syndromePattern || ''}`.trim() || '文献分析任务',
    subtitle: `${analyzedCount > 0 ? `${analyzedCount}/${documentCount} 篇已解析` : `${documentCount} 篇待分析`} · ${sourceStatusLabel(task.status)}`,
    status: task.status,
    generatedAt: task.generatedAt,
    updatedAt: task.updatedAt,
    documentCount,
    analyzedCount
  };
  historyTasks.value = [historyItem, ...historyTasks.value.filter((item) => item.taskId !== task.taskId)].sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  );
}

async function openHistoryTask(taskId: string, notify = true) {
  clearAnalysisPollingTimer();
  try {
    const task = await fetchLiteratureAnalysisTask(taskId);
    Object.assign(form, {
      ...task.form,
      analysisMode: normalizeAnalysisMode()
    });
    analysisTaskId.value = task.taskId;
    analysisTaskStatus.value = task.status;
    analysisTaskMessage.value = task.message;
    analysisResult.value = task.result;
    analysisSubmitted.value = true;
    submittedDirectionSummary.value = task.result?.directionSummary || currentDirectionSummary.value;
    selectedHistoryTaskId.value = task.taskId;
    uploadedFiles.value = [];
    analysisError.value = '';
    rerunDocumentId.value = '';
    analysisLoading.value = task.status === 'queued' || task.status === 'running';
    activeView.value = 'report';
    upsertHistoryTaskFromDetail(task);
    if (analysisLoading.value) {
      analysisPollingTimer = window.setTimeout(() => {
        void pollAnalysisTask(task.taskId);
      }, 800);
    }
    if (notify) {
      ElMessage.success('已切换到历史分析结果');
    }
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '历史任务加载失败');
  }
}

async function removeHistoryTask(taskId: string) {
  if (deletingTaskId.value) {
    return;
  }
  deletingTaskId.value = taskId;
  try {
    await deleteLiteratureAnalysisTask(taskId);
    historyTasks.value = historyTasks.value.filter((item) => item.taskId !== taskId);
    if (selectedHistoryTaskId.value === taskId || analysisTaskId.value === taskId) {
      clearAnalysisOutput();
      activeView.value = 'report';
    }
    ElMessage.success('任务已删除');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : '任务删除失败');
  } finally {
    deletingTaskId.value = '';
  }
}

watch(
  displayedDocuments,
  (items) => {
    if (!items.length) {
      selectedDocumentId.value = '';
      return;
    }
    if (!items.some((item) => item.id === selectedDocumentId.value)) {
      selectedDocumentId.value = items[0].id;
    }
  },
  { immediate: true }
);

watch(
  analysisTaskId,
  (value) => {
    if (value) {
      selectedHistoryTaskId.value = value;
    }
  }
);

loadHistoryTasks();

onBeforeUnmount(() => {
  clearAnalysisPollingTimer();
});

function sourceStatusLabel(status: string) {
  if (status === 'queued') return '排队中';
  if (status === 'running') return '执行中';
  if (status === 'success') return '已完成';
  if (status === 'completed') return '已完成';
  if (status === 'danger') return '失败';
  if (status === 'failed') return '已中断';
  if (status === 'warning') return '待处理';
  return '处理中';
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) return;
  const { validFiles, oversizedFiles } = splitResearchUploadFilesBySize(files);
  if (oversizedFiles.length) {
    ElMessage.error(buildResearchUploadLimitMessage('文献', oversizedFiles));
  }
  if (!validFiles.length) {
    input.value = '';
    return;
  }

  analysisResult.value = null;
  analysisError.value = '';
  analysisSubmitted.value = false;
  submittedDirectionSummary.value = '';
  selectedHistoryTaskId.value = '';
  clearAnalysisTaskState();

  uploadedFiles.value = [
    ...uploadedFiles.value,
    ...validFiles.map((file) => {
      uploadCounter += 1;
      return {
        id: `upl-${uploadCounter}`,
        file,
        name: file.name,
        sizeLabel: formatResearchUploadFileSize(file.size)
      };
    })
  ];
  input.value = '';
}

function removeUpload(id: string) {
  uploadedFiles.value = uploadedFiles.value.filter((item) => item.id !== id);
  analysisResult.value = null;
  analysisError.value = '';
  analysisSubmitted.value = false;
  submittedDirectionSummary.value = '';
  selectedHistoryTaskId.value = '';
  clearAnalysisTaskState();
}

function clearUploads() {
  uploadedFiles.value = [];
  clearAnalysisOutput();
}

function resetAll() {
  Object.assign(form, literatureAnalysisFormDefaults);
  clearUploads();
  activeView.value = 'report';
  ElMessage.success('已重置分析任务');
}

async function pollAnalysisTask(taskId: string) {
  try {
    const task = await fetchLiteratureAnalysisTask(taskId);
    if (analysisTaskId.value !== taskId) {
      return;
    }

    analysisTaskStatus.value = task.status;
    analysisTaskMessage.value = task.message;
    if (task.result) {
      analysisResult.value = task.result;
    }
    upsertHistoryTaskFromDetail(task);

    if (task.status === 'completed') {
      analysisLoading.value = false;
      rerunDocumentId.value = '';
      clearAnalysisPollingTimer();
      activeView.value = 'report';
      ElMessage.success(task.message || '文献分析已完成');
      return;
    }

    if (task.status === 'failed') {
      analysisLoading.value = false;
      rerunDocumentId.value = '';
      clearAnalysisPollingTimer();
      analysisError.value = task.message || '文献分析失败，请稍后重试';
      activeView.value = 'report';
      if (task.result) {
        ElMessage.warning(task.message || '文献分析中断，已保留当前结果');
      } else {
        ElMessage.error('文献分析失败');
      }
      return;
    }

    clearAnalysisPollingTimer();
    analysisPollingTimer = window.setTimeout(() => {
      void pollAnalysisTask(taskId);
    }, TASK_POLL_INTERVAL_MS);
  } catch (error) {
    if (analysisTaskId.value !== taskId) {
      return;
    }
    console.error(error);
    analysisLoading.value = false;
    rerunDocumentId.value = '';
    clearAnalysisPollingTimer();
    const message = error instanceof Error ? error.message : '文献分析失败，请稍后重试';
    analysisError.value = message;
    if (analysisResult.value) {
      ElMessage.warning(message || '任务轮询中断，当前结果已保留');
    } else {
      ElMessage.error('文献分析失败');
    }
  }
}

async function runAnalysis() {
  if (!uploadedFiles.value.length) {
    ElMessage.warning('请先上传文献');
    return;
  }

  clearAnalysisPollingTimer();
  analysisLoading.value = true;
  analysisError.value = '';
  analysisSubmitted.value = true;
  submittedDirectionSummary.value = currentDirectionSummary.value;
  analysisResult.value = null;
  activeView.value = 'report';
  analysisTaskStatus.value = 'queued';
  analysisTaskMessage.value = '任务已提交，正在排队分析。';
  rerunDocumentId.value = '';

  try {
    const task = await submitLiteratureAnalysisTask(
      { ...form },
      uploadedFiles.value.map((item) => item.file)
    );
    analysisTaskId.value = task.taskId;
    selectedHistoryTaskId.value = task.taskId;
    analysisTaskStatus.value = task.status;
    analysisTaskMessage.value = task.message;
    void loadHistoryTasks();

    clearAnalysisPollingTimer();
    analysisPollingTimer = window.setTimeout(() => {
      void pollAnalysisTask(task.taskId);
    }, 800);
  } catch (error) {
    console.error(error);
    clearAnalysisTaskState();
    const message = error instanceof Error ? error.message : '文献分析失败，请稍后重试';
    analysisError.value = message;
    ElMessage.error(message);
  }
}

async function rerunSelectedDocument() {
  if (!analysisTaskId.value || !selectedDocument.value) {
    ElMessage.warning('当前没有可重跑的文献');
    return;
  }

  rerunDocumentId.value = selectedDocument.value.id;
  analysisError.value = '';
  analysisLoading.value = true;
  analysisTaskStatus.value = 'running';

  try {
    const task = await rerunLiteratureAnalysisDocument(analysisTaskId.value, selectedDocument.value.id);
    analysisTaskStatus.value = task.status;
    analysisTaskMessage.value = task.message;
    if (task.result) {
      analysisResult.value = task.result;
    }
    upsertHistoryTaskFromDetail(task);
    clearAnalysisPollingTimer();
    analysisPollingTimer = window.setTimeout(() => {
      void pollAnalysisTask(task.taskId);
    }, 800);
    ElMessage.success('已提交本篇重跑');
  } catch (error) {
    console.error(error);
    analysisLoading.value = false;
    rerunDocumentId.value = '';
    const message = error instanceof Error ? error.message : '本篇重跑失败，请稍后重试';
    analysisError.value = message;
    ElMessage.error(message);
  }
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

async function exportWordDocx() {
  if (!analysisResult.value) {
    ElMessage.warning('当前暂无可导出的分析结果');
    return;
  }

  exportLoading.value = true;
  try {
    const { blob, fileName } = await exportLiteratureAnalysisDocx({
      ...form,
      result: {
        ...analysisResult.value,
        wordPreviewSections: displayedWordSections.value
      }
    });
    triggerBlobDownload(blob, fileName);
    ElMessage.success('Word 已开始下载');
  } catch (error) {
    console.error(error);
    ElMessage.error(error instanceof Error ? error.message : 'Word 导出失败');
  } finally {
    exportLoading.value = false;
  }
}

</script>

<style scoped>
.literature-analysis-page {
  min-height: 100vh;
  padding: 12px;
  background: linear-gradient(180deg, #f5f6f8 0%, #eef2f6 100%);
}

.literature-analysis-shell {
  width: min(1520px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.literature-analysis-topbar {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: 0 10px 24px rgba(32, 45, 64, 0.06);
}

.literature-analysis-topbar-main h1 {
  margin: 2px 0 4px;
  font-size: 28px;
  line-height: 1.18;
  color: #1d2f43;
}

.literature-analysis-eyebrow,
.literature-analysis-section-eyebrow,
.literature-analysis-summary-kicker {
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #5e7389;
  font-weight: 700;
}

.literature-analysis-topbar-actions {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}

.literature-analysis-alert {
  border-radius: 12px;
}

.literature-analysis-workspace {
  display: grid;
  grid-template-columns: minmax(320px, 380px) minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}

.literature-analysis-sidebar,
.literature-analysis-results-panel,
.literature-analysis-word-card {
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 20px rgba(32, 45, 64, 0.05);
}

.literature-analysis-sidebar {
  position: sticky;
  top: 10px;
}

.literature-analysis-sidebar-head,
.literature-analysis-results-head,
.literature-analysis-document-head,
.literature-analysis-word-card-head,
.literature-analysis-status-item-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.literature-analysis-sidebar-head h2,
.literature-analysis-results-head h2,
.literature-analysis-document-detail h3,
.literature-analysis-word-card-head h3 {
  margin: 2px 0 4px;
  color: #1d2f43;
}

.literature-analysis-sidebar-head h2,
.literature-analysis-results-head h2 {
  font-size: 20px;
}

.literature-analysis-sidebar-form-wrap {
  margin-top: 8px;
}

.literature-analysis-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.literature-analysis-mode-group {
  display: inline-flex;
  flex-wrap: wrap;
}

.literature-analysis-upload-card,
.literature-analysis-summary-card,
.literature-analysis-document-detail,
.literature-analysis-comparison-card,
.literature-analysis-block {
  margin-top: 8px;
  padding: 10px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-analysis-step-label,
.literature-analysis-meta-label,
.literature-analysis-block-title {
  font-size: 14px;
  font-weight: 700;
  color: #1d2f43;
}

.literature-analysis-upload-actions,
.literature-analysis-run-actions,
.literature-analysis-results-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.literature-analysis-upload-actions {
  margin-top: 8px;
}

.literature-analysis-run-actions {
  margin-top: 10px;
  justify-content: center;
}

.literature-analysis-hidden-input {
  display: none;
}

.literature-analysis-upload-list {
  display: grid;
  gap: 6px;
  margin-top: 8px;
}

.literature-analysis-upload-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.98);
}

.literature-analysis-upload-item-main strong,
.literature-analysis-document-list-item strong {
  display: block;
  color: #17342f;
  line-height: 1.6;
}

.literature-analysis-upload-item-main span,
.literature-analysis-upload-item small,
.literature-analysis-document-list-item small,
.literature-analysis-summary-copy,
.literature-analysis-sidebar-utility,
.literature-analysis-status-item p,
.literature-analysis-block p,
.literature-analysis-word-card-head p {
  color: #667788;
  font-size: 14px;
  line-height: 1.6;
}

.literature-analysis-word-meta {
  margin: 4px 0 0;
}

.literature-analysis-upload-remove {
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 10px;
  background: rgba(171, 78, 78, 0.12);
  color: #8e4949;
  cursor: pointer;
}

.literature-analysis-empty-copy {
  margin-top: 8px;
  color: #6b7a89;
  line-height: 1.6;
  font-size: 14px;
}

.literature-analysis-task-note {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(47, 95, 143, 0.08);
  color: #315674;
  font-size: 14px;
  line-height: 1.6;
}

.literature-analysis-summary-copy {
  margin-top: 4px;
}

.literature-analysis-chip-row,
.literature-analysis-tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.literature-analysis-chip,
.literature-analysis-tag {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid rgba(76, 104, 134, 0.12);
  background: rgba(76, 104, 134, 0.06);
  color: #4a6076;
  font-size: 12px;
  line-height: 1.4;
}

.literature-analysis-chip.muted {
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.literature-analysis-tag.muted {
  background: rgba(145, 157, 171, 0.14);
  color: #68798a;
}

.literature-analysis-item-list {
  display: grid;
  gap: 8px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}

.literature-analysis-item-list.compact {
  gap: 6px;
}

.literature-analysis-item {
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid rgba(140, 156, 173, 0.14);
  background: rgba(249, 251, 253, 0.96);
  color: #506276;
  font-size: 14px;
  line-height: 1.65;
}

.literature-analysis-item-list.compact .literature-analysis-item {
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 13px;
}

.literature-analysis-sidebar-utility {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 8px;
}

.literature-analysis-status-list {
  display: grid;
  gap: 6px;
  margin-top: 8px;
}

.literature-analysis-history-card {
  margin-top: 8px;
  padding: 10px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
  border: 1px solid rgba(28, 53, 82, 0.08);
}

.literature-analysis-sidebar-head.compact h2 {
  font-size: 16px;
  margin: 0;
}

.literature-analysis-history-list {
  display: grid;
  gap: 6px;
  margin-top: 8px;
}

.literature-analysis-history-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: stretch;
  padding: 8px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.literature-analysis-history-main {
  min-width: 0;
  padding: 2px 4px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.literature-analysis-history-delete {
  width: 32px;
  min-width: 32px;
  border: 0;
  border-radius: 10px;
  background: rgba(171, 78, 78, 0.08);
  color: #8e4949;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease;
}

.literature-analysis-history-delete:hover:not(:disabled) {
  background: rgba(171, 78, 78, 0.14);
}

.literature-analysis-history-delete:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.literature-analysis-history-item.active {
  border-color: rgba(47, 95, 143, 0.24);
  box-shadow: 0 10px 18px rgba(32, 45, 64, 0.08);
  transform: translateY(-1px);
}

.literature-analysis-history-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.literature-analysis-history-top strong {
  color: #1d2f43;
  line-height: 1.5;
}

.literature-analysis-history-top span,
.literature-analysis-history-sub {
  color: #667788;
  font-size: 13px;
  line-height: 1.5;
}

.literature-analysis-history-sub {
  margin-top: 4px;
}

.literature-analysis-status-item {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(244, 247, 250, 0.96);
}

.literature-analysis-status-chip {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 2px 8px;
  border-radius: 7px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 700;
}

.literature-analysis-status-chip.is-success {
  background: rgba(47, 95, 143, 0.08);
  border-color: rgba(47, 95, 143, 0.12);
  color: #315674;
}

.literature-analysis-status-chip.is-queued,
.literature-analysis-status-chip.is-running {
  background: rgba(74, 119, 181, 0.1);
  border-color: rgba(74, 119, 181, 0.14);
  color: #355c96;
}

.literature-analysis-status-chip.is-warning {
  background: rgba(145, 157, 171, 0.1);
  border-color: rgba(145, 157, 171, 0.16);
  color: #68798a;
}

.literature-analysis-status-chip.is-danger {
  background: rgba(171, 78, 78, 0.1);
  border-color: rgba(171, 78, 78, 0.14);
  color: #8e4949;
}

.literature-analysis-results-tabs {
  margin-top: 10px;
}

.literature-analysis-pending-card,
.literature-analysis-report-section {
  margin-top: 10px;
  padding: 12px;
  border-radius: 14px;
  border: 1px solid rgba(28, 53, 82, 0.08);
  background: rgba(244, 247, 250, 0.92);
}

.literature-analysis-pending-card h3 {
  margin: 6px 0 4px;
  color: #1d2f43;
  font-size: 20px;
}

.literature-analysis-pending-card p,
.literature-analysis-report-meta {
  color: #667788;
  font-size: 14px;
  line-height: 1.6;
}

.literature-analysis-report-stage {
  display: grid;
  gap: 2px;
}

.literature-analysis-report-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  margin-top: 10px;
}

.literature-analysis-score-rule-trigger {
  padding: 0;
  min-height: auto;
  font-size: 14px;
  font-weight: 700;
  color: #f05b66;
}

.literature-analysis-score-rule-trigger-inline {
  margin-left: 4px;
  vertical-align: baseline;
}

.literature-analysis-score-rule-trigger:hover,
.literature-analysis-score-rule-trigger:focus-visible {
  color: #df4754;
}

.literature-analysis-document-workspace {
  display: grid;
  grid-template-columns: minmax(280px, 320px) minmax(0, 1fr);
  gap: 10px;
}

.literature-analysis-document-list {
  display: grid;
  gap: 6px;
  align-content: start;
}

.literature-analysis-document-list-item {
  min-width: 0;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  background: rgba(255, 255, 255, 0.98);
  text-align: left;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}

.literature-analysis-document-list-item.active {
  border-color: rgba(47, 95, 143, 0.24);
  box-shadow: 0 10px 18px rgba(32, 45, 64, 0.08);
  transform: translateY(-1px);
}

.literature-analysis-document-list-top {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: 6px;
  align-items: flex-start;
}

.literature-analysis-document-list-title {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.45;
  color: #24384c;
}

.literature-analysis-document-link {
  color: #214f7f;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition:
    color 0.18s ease,
    border-color 0.18s ease;
}

.literature-analysis-document-link:hover {
  color: #163b61;
  border-color: rgba(33, 79, 127, 0.32);
}

.literature-analysis-document-link:focus-visible {
  outline: 2px solid rgba(33, 79, 127, 0.24);
  outline-offset: 2px;
  border-radius: 4px;
}

.literature-analysis-document-list-filemeta {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 6px;
  margin-top: 6px;
  min-width: 0;
}

.literature-analysis-document-list-journal {
  display: block;
  margin-top: 6px;
  color: #728396;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.literature-analysis-document-year,
.literature-analysis-detail-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 26px;
  padding: 3px 10px;
  border-radius: 8px;
  border: 1px solid rgba(145, 157, 171, 0.16);
  font-size: 12px;
  font-weight: 700;
}

.literature-analysis-document-year,
.literature-analysis-detail-badge {
  background: rgba(145, 157, 171, 0.1);
  color: #68798a;
}

.literature-analysis-document-year.ready {
  background: rgba(47, 95, 143, 0.08);
  border-color: rgba(47, 95, 143, 0.12);
  color: #315674;
}

.literature-analysis-document-year.is-partial,
.literature-analysis-detail-badge.is-partial {
  background: rgba(210, 159, 65, 0.1);
  border-color: rgba(210, 159, 65, 0.14);
  color: #936818;
}

.literature-analysis-document-year.is-pending,
.literature-analysis-detail-badge.is-pending {
  background: rgba(145, 157, 171, 0.1);
  color: #68798a;
}

.literature-analysis-detail-badge.muted {
  background: rgba(145, 157, 171, 0.12);
  color: #6f7f90;
}

.literature-analysis-document-head {
  align-items: flex-start;
}

.literature-analysis-document-head-main {
  min-width: 0;
}

.literature-analysis-document-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.literature-analysis-document-fileline,
.literature-analysis-document-filemeta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.literature-analysis-document-filemeta {
  margin-top: 6px;
  align-items: flex-start;
}

.literature-analysis-document-filelabel {
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 700;
  color: #7a8a9b;
  letter-spacing: 0.04em;
}

.literature-analysis-document-filename,
.literature-analysis-document-filetext {
  min-width: 0;
  overflow: hidden;
  color: #476684;
}

.literature-analysis-document-filename {
  font-size: 12px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.literature-analysis-document-filetext {
  font-size: 13px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.literature-analysis-meta-grid,
.literature-analysis-comparison-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}

.literature-analysis-comparison-table-card {
  padding: 12px;
}

.literature-analysis-comparison-table-wrap,
.literature-analysis-word-table-wrap {
  margin-top: 8px;
  overflow-x: auto;
}

.literature-analysis-comparison-table,
.literature-analysis-word-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.literature-analysis-comparison-table th,
.literature-analysis-comparison-table td,
.literature-analysis-word-table th,
.literature-analysis-word-table td {
  padding: 10px 12px;
  border: 1px solid rgba(28, 53, 82, 0.1);
  vertical-align: top;
  text-align: left;
  line-height: 1.6;
  font-size: 13px;
  color: #4d6277;
  background: rgba(255, 255, 255, 0.98);
  word-break: break-word;
}

.literature-analysis-comparison-table th,
.literature-analysis-word-table th {
  background: rgba(234, 240, 247, 0.96);
  color: #23415e;
  font-weight: 700;
}

.literature-analysis-comparison-table td.is-title,
.literature-analysis-word-table td.is-title {
  color: #1d2f43;
  font-weight: 700;
}

.literature-analysis-star-cell {
  display: grid;
  gap: 4px;
}

.literature-analysis-star-text {
  font-size: 12px;
  font-weight: 700;
  color: #365a81;
}

.literature-analysis-star-rating {
  display: inline-flex;
  gap: 2px;
  font-size: 14px;
  line-height: 1;
}

.literature-analysis-star {
  color: rgba(145, 157, 171, 0.45);
}

.literature-analysis-star.active {
  color: #d3a23a;
}

.literature-analysis-recommend-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.literature-analysis-recommend-card {
  padding: 14px;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(247, 249, 252, 0.96), rgba(255, 255, 255, 0.98));
  border: 1px solid rgba(47, 95, 143, 0.1);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.04);
}

.literature-analysis-recommend-card h3 {
  margin: 0 0 8px;
  font-size: 15px;
  line-height: 1.55;
  color: #21405d;
}

.literature-analysis-recommend-card p {
  margin: 0;
  color: #516477;
  font-size: 13px;
  line-height: 1.75;
}

.literature-analysis-meta-card {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.98);
  color: #506276;
  line-height: 1.65;
  font-size: 14px;
}

.literature-analysis-extract-grid,
.literature-analysis-insight-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}

.literature-analysis-block.emphasis {
  background: linear-gradient(135deg, rgba(47, 95, 143, 0.08), rgba(248, 250, 252, 0.98));
}

.literature-analysis-block.wide {
  grid-column: 1 / -1;
}

.literature-analysis-bullet-list {
  margin: 8px 0 0;
  padding-left: 18px;
  color: #506276;
  line-height: 1.65;
}

.literature-analysis-word-card {
  padding: 0;
  border: none;
  box-shadow: none;
  background: transparent;
}

.literature-analysis-word-card-head {
  align-items: flex-start;
  padding: 4px 0 0;
}

.literature-analysis-word-scroll {
  margin-top: 10px;
  max-height: 70vh;
  overflow: auto;
}

.literature-analysis-word-paper {
  padding: 30px 34px;
  border-radius: 16px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.99), rgba(248, 250, 252, 0.98)),
    repeating-linear-gradient(180deg, transparent, transparent 34px, rgba(32, 45, 64, 0.03) 34px, rgba(32, 45, 64, 0.03) 35px);
  border: 1px solid rgba(28, 53, 82, 0.1);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6);
}

.literature-analysis-word-section + .literature-analysis-word-section {
  margin-top: 16px;
}

.literature-analysis-word-section h4 {
  margin: 0 0 12px;
  font-size: 21px;
  color: #1d2f43;
}

.literature-analysis-word-section p {
  margin: 0 0 14px;
  color: #314557;
  font-size: 16px;
  line-height: 1.95;
  text-align: justify;
  text-indent: 2em;
}

.literature-analysis-word-table-wrap {
  margin: 10px 0 16px;
}

.literature-analysis-word-table th,
.literature-analysis-word-table td {
  font-size: 14px;
  color: #314557;
}

.literature-analysis-page :deep(.el-form-item__label) {
  color: #45637f;
  font-weight: 700;
}

.literature-analysis-page :deep(.el-input__wrapper),
.literature-analysis-page :deep(.el-textarea__inner) {
  background: #ffffff;
  color: #243246;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgba(28, 53, 82, 0.1) inset;
}

.literature-analysis-page :deep(.el-input__inner),
.literature-analysis-page :deep(.el-textarea__inner) {
  color: #243246;
}

.literature-analysis-page :deep(.el-input__inner::placeholder),
.literature-analysis-page :deep(.el-textarea__inner::placeholder) {
  color: #8a97a6;
}

.literature-analysis-page :deep(.el-input__wrapper.is-focus),
.literature-analysis-page :deep(.el-textarea__inner:focus) {
  box-shadow:
    0 0 0 1px rgba(74, 119, 181, 0.32) inset,
    0 0 0 3px rgba(74, 119, 181, 0.08);
}

.literature-analysis-page :deep(.el-tabs__nav-wrap::after) {
  background-color: rgba(28, 53, 82, 0.12);
}

.literature-analysis-page :deep(.el-tabs__item) {
  height: 42px;
  font-weight: 700;
}

@media (max-width: 1280px) {
  .literature-analysis-workspace,
  .literature-analysis-document-workspace,
  .literature-analysis-meta-grid,
  .literature-analysis-extract-grid,
  .literature-analysis-insight-grid,
  .literature-analysis-comparison-grid,
  .literature-analysis-recommend-grid {
    grid-template-columns: 1fr;
  }

  .literature-analysis-sidebar {
    position: static;
  }
}

@media (max-width: 900px) {
  .literature-analysis-page {
    padding: 8px;
  }

  .literature-analysis-topbar,
  .literature-analysis-sidebar-head,
  .literature-analysis-results-head,
  .literature-analysis-document-head,
  .literature-analysis-word-card-head {
    flex-direction: column;
  }

  .literature-analysis-form-grid {
    grid-template-columns: 1fr;
  }

  .literature-analysis-word-paper {
    padding: 22px 18px;
  }

  .literature-analysis-run-actions {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
