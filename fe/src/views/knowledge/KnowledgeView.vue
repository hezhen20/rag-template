<template>
  <div class="knowledge-page page-container">
    <!-- 顶部统计卡 -->
    <div class="stat-strip">
      <div class="stat-item" v-for="s in statCards" :key="s.label">
        <div class="stat-icon-wrap" :style="{ background: s.bg, border: `1px solid ${s.border}` }">
          <el-icon size="16" :color="s.color"><component :is="s.icon" /></el-icon>
        </div>
        <div>
          <div class="stat-val" :style="{ color: s.color }">{{ s.value }}</div>
          <div class="stat-lbl">{{ s.label }}</div>
        </div>
      </div>
    </div>

    <!-- 操作栏 -->
    <div class="toolbar">
      <div class="toolbar-left">
        <el-select v-model="filterCategory" placeholder="全部分类" clearable size="default" style="width:160px" @change="loadList">
          <el-option v-for="c in categoryOptions" :key="c.value" :label="c.label" :value="c.value" />
        </el-select>
        <el-select v-model="filterStatus" placeholder="全部状态" clearable size="default" style="width:130px" @change="loadList">
          <el-option label="处理中" value="processing" />
          <el-option label="就绪"   value="ready" />
          <el-option label="失败"   value="failed" />
        </el-select>
        <el-button :icon="Refresh" @click="loadList" circle />
      </div>
      <el-button type="primary" @click="uploadDialogVisible = true">
        <el-icon><Upload /></el-icon>
        上传文档
      </el-button>
    </div>

    <!-- 知识库卡片网格 -->
    <div v-loading="loading" class="kb-grid">
      <div
        v-for="item in knowledgeList"
        :key="item.id"
        class="kb-card"
        @click="openDetail(item)"
      >
        <!-- 状态指示灯 -->
        <div class="kb-card-header">
          <div class="kb-file-icon">
            <el-icon size="20" :color="getFileColor(item.fileType)"><component :is="getFileIcon(item.fileType)" /></el-icon>
          </div>
          <el-tag :type="getStatusType(item.status)" size="small" effect="light">
            {{ getStatusLabel(item.status) }}
          </el-tag>
        </div>

        <div class="kb-card-body">
          <div class="kb-name" :title="item.name">{{ item.name }}</div>
          <div class="kb-desc">{{ item.description || '暂无描述' }}</div>
        </div>

        <div class="kb-card-footer">
          <div class="kb-meta">
            <span class="meta-tag">{{ getCategoryLabel(item.category) }}</span>
            <span class="meta-chunks">
              <el-icon size="11"><Document /></el-icon>
              {{ item.chunkCount ?? '-' }} 切片
            </span>
          </div>
          <div class="kb-time">{{ formatDate(item.createTime) }}</div>
        </div>

        <!-- 操作蒙层 -->
        <div class="kb-card-overlay" @click.stop>
          <el-tooltip content="重新处理">
            <button
              v-if="item.status === 'failed'"
              class="overlay-btn"
              @click.stop="reprocess(item.id)"
            >
              <el-icon><Refresh /></el-icon>
            </button>
          </el-tooltip>
          <el-tooltip content="删除">
            <button class="overlay-btn danger" @click.stop="deleteItem(item.id)">
              <el-icon><Delete /></el-icon>
            </button>
          </el-tooltip>
        </div>
      </div>

      <!-- 上传卡（始终显示） -->
      <div class="kb-card upload-placeholder" @click="uploadDialogVisible = true">
        <el-icon size="28" color="#334155"><Plus /></el-icon>
        <span>上传新文档</span>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="!loading && knowledgeList.length === 0" class="empty-state">
      <el-icon size="48" color="#1e293b"><FolderOpened /></el-icon>
      <p class="empty-title">知识库为空</p>
      <p class="empty-desc">上传文档后，DocMind 将自动解析并建立向量索引</p>
      <el-button type="primary" @click="uploadDialogVisible = true">立即上传</el-button>
    </div>

    <!-- 分页 -->
    <div class="pagination" v-if="total > pageSize">
      <el-pagination
        v-model:current-page="currentPage"
        :page-size="pageSize"
        :total="total"
        background
        layout="prev, pager, next"
        @current-change="loadList"
      />
    </div>

    <!-- ===== 上传弹窗 ===== -->
    <el-dialog v-model="uploadDialogVisible" title="上传文档到知识库" width="480px" :close-on-click-modal="false">
      <el-form ref="uploadFormRef" :model="uploadForm" :rules="uploadRules" label-width="90px">
        <!-- 拖拽上传区 -->
        <el-form-item prop="file">
          <div
            class="drop-zone"
            :class="{ dragging: isDragging, 'has-file': !!uploadFile }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
            @click="triggerFileInput"
          >
            <input ref="fileInputRef" type="file" accept=".pdf,.docx,.txt,.md,.markdown,.doc" style="display:none" @change="handleFileChange" />
            <template v-if="!uploadFile">
              <el-icon size="32" color="#334155"><UploadFilled /></el-icon>
              <div class="drop-text">拖拽文件到此，或<span class="drop-link">点击选择</span></div>
              <div class="drop-hint">支持 PDF / DOCX / TXT / Markdown，单文件最大 50MB</div>
            </template>
            <template v-else>
              <el-icon size="24" :color="getFileColor(getFileExt(uploadFile.name))"><component :is="getFileIcon(getFileExt(uploadFile.name))" /></el-icon>
              <div class="file-selected-name">{{ uploadFile.name }}</div>
              <div class="file-selected-size">{{ formatFileSize(uploadFile.size) }}</div>
              <button class="file-clear" @click.stop="clearFile">
                <el-icon size="14"><Close /></el-icon>
              </button>
            </template>
          </div>
        </el-form-item>

        <el-form-item label="文档分类" prop="category">
          <el-select v-model="uploadForm.category" placeholder="选择分类" style="width:100%">
            <el-option v-for="c in categoryOptions" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>

        <el-form-item label="文档描述">
          <el-input v-model="uploadForm.description" type="textarea" :rows="3" placeholder="简要描述文档内容（可选）" />
        </el-form-item>

        <!-- 上传进度 -->
        <el-form-item v-if="uploading">
          <div class="upload-progress-wrap">
            <div class="progress-info">
              <span>{{ uploadProgress < 100 ? '上传中...' : '向量化处理中...' }}</span>
              <span class="progress-pct">{{ uploadProgress }}%</span>
            </div>
            <el-progress :percentage="uploadProgress" :striped="uploadProgress < 100" :striped-flow="uploadProgress < 100" color="#38bdf8" />
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="closeUpload">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="submitUpload">
          {{ uploading ? '处理中...' : '立即上传' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- ===== 详情弹窗 ===== -->
    <el-dialog v-model="detailVisible" title="文档详情" width="520px">
      <div v-if="currentDoc" class="detail-grid">
        <div class="detail-row span2">
          <span class="detail-key">文档名称</span>
          <span class="detail-val">{{ currentDoc.name }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">文件类型</span>
          <span class="detail-val">{{ currentDoc.fileType?.toUpperCase() || '-' }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">文件大小</span>
          <span class="detail-val">{{ formatFileSize(currentDoc.fileSize) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">分类</span>
          <span class="detail-val">{{ getCategoryLabel(currentDoc.category) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">切片数量</span>
          <span class="detail-val" style="color:#38bdf8;font-weight:700">{{ currentDoc.chunkCount ?? '-' }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-key">状态</span>
          <span class="detail-val">
            <el-tag :type="getStatusType(currentDoc.status)" size="small">{{ getStatusLabel(currentDoc.status) }}</el-tag>
          </span>
        </div>
        <div class="detail-row">
          <span class="detail-key">上传时间</span>
          <span class="detail-val">{{ formatDate(currentDoc.createTime) }}</span>
        </div>
        <div class="detail-row span2">
          <span class="detail-key">描述</span>
          <span class="detail-val">{{ currentDoc.description || '暂无' }}</span>
        </div>
        <div v-if="currentDoc.errorMsg" class="detail-row span2">
          <span class="detail-key">错误信息</span>
          <span class="detail-val" style="color:#f87171">{{ currentDoc.errorMsg }}</span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  Refresh, Upload, Delete, Plus, Document, FolderOpened,
  UploadFilled, Close
} from '@element-plus/icons-vue'
import { knowledgeApi, type KnowledgeBase } from '@/api/knowledge'

// ── 状态 ──
const loading     = ref(false)
const knowledgeList = ref<KnowledgeBase[]>([])
const total       = ref(0)
const currentPage = ref(1)
const pageSize    = ref(20)
const filterCategory = ref('')
const filterStatus   = ref('')

const uploadDialogVisible = ref(false)
const detailVisible       = ref(false)
const uploading    = ref(false)
const uploadProgress = ref(0)
const uploadFile   = ref<File | null>(null)
const isDragging   = ref(false)
const fileInputRef = ref<HTMLInputElement>()
const uploadFormRef = ref<FormInstance>()
const currentDoc   = ref<KnowledgeBase | null>(null)

const uploadForm = ref({ category: '', description: '' })
const uploadRules: FormRules = {
  category: [{ required: true, message: '请选择分类', trigger: 'change' }],
}

// 分类选项
const categoryOptions = [
  { label: '技术文档', value: 'tech' },
  { label: '产品手册', value: 'product' },
  { label: '法律合规', value: 'legal' },
  { label: '财务报告', value: 'finance' },
  { label: '培训资料', value: 'training' },
  { label: '研究报告', value: 'research' },
  { label: '其他',     value: 'other' },
]

const statCards = computed(() => {
  const total_cnt = knowledgeList.value.length
  const ready_cnt = knowledgeList.value.filter(k => k.status === 'ready').length
  const proc_cnt  = knowledgeList.value.filter(k => k.status === 'processing' || k.status === 'uploading').length
  const chunks    = knowledgeList.value.reduce((s, k) => s + (k.chunkCount ?? 0), 0)
  return [
    { label: '知识库总数', value: total_cnt, icon: 'FolderOpened', color: '#38bdf8', bg: 'rgba(56,189,248,0.1)', border: 'rgba(56,189,248,0.2)' },
    { label: '已就绪',     value: ready_cnt, icon: 'CircleCheck',  color: '#34d399', bg: 'rgba(52,211,153,0.1)', border: 'rgba(52,211,153,0.2)' },
    { label: '处理中',     value: proc_cnt,  icon: 'Loading',      color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.2)' },
    { label: '总切片数',   value: chunks,    icon: 'Document',     color: '#818cf8', bg: 'rgba(129,140,248,0.1)', border: 'rgba(129,140,248,0.2)' },
  ]
})

const loadList = async () => {
  loading.value = true
  try {
    const res = await knowledgeApi.list({
      current:  currentPage.value,
      size:     pageSize.value,
      category: filterCategory.value || undefined,
      status:   filterStatus.value || undefined,
    })
    knowledgeList.value = res.records || res || []
    total.value = res.total ?? knowledgeList.value.length
  } finally {
    loading.value = false
  }
}

onMounted(loadList)

const openDetail = (item: KnowledgeBase) => {
  currentDoc.value = item
  detailVisible.value = true
}

const deleteItem = async (id: number) => {
  await ElMessageBox.confirm('确认删除该知识库？此操作不可恢复。', '警告', { type: 'warning' })
  await knowledgeApi.delete(id)
  ElMessage.success('已删除')
  loadList()
}

const reprocess = async (id: number) => {
  await knowledgeApi.reprocess(id)
  ElMessage.success('已重新提交处理')
  loadList()
}

// ── 文件上传 ──
const triggerFileInput = () => fileInputRef.value?.click()
const handleFileChange = (e: Event) => {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) uploadFile.value = f
}
const handleDrop = (e: DragEvent) => {
  isDragging.value = false
  const f = e.dataTransfer?.files?.[0]
  if (f) uploadFile.value = f
}
const clearFile = () => {
  uploadFile.value = null
  if (fileInputRef.value) fileInputRef.value.value = ''
}
const closeUpload = () => {
  uploadDialogVisible.value = false
  clearFile()
  uploadForm.value = { category: '', description: '' }
  uploadProgress.value = 0
}

const submitUpload = async () => {
  const valid = await uploadFormRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!uploadFile.value) { ElMessage.warning('请选择文件'); return }

  uploading.value = true
  uploadProgress.value = 0
  try {
    await knowledgeApi.upload(
      uploadFile.value,
      uploadForm.value.category,
      uploadForm.value.description,
      (pct) => { uploadProgress.value = pct }
    )
    ElMessage.success('上传成功！文档正在向量化处理中...')
    // closeUpload()
    // loadList()
  } catch { /* handled */ }
  finally { uploading.value = false }
}

// ── 工具函数 ──
const getStatusType = (s: string) => {
  const m: Record<string, string> = { ready: 'success', processing: 'warning', uploading: 'info', failed: 'danger' }
  return (m[s] || 'info') as any
}
const getStatusLabel = (s: string) => {
  const m: Record<string, string> = { ready: '就绪', processing: '处理中', uploading: '上传中', failed: '失败' }
  return m[s] || s
}
const getCategoryLabel = (v: string) => categoryOptions.find(c => c.value === v)?.label || v || '-'
const getFileExt = (name: string) => name.split('.').pop()?.toLowerCase() || ''
const getFileIcon = (ext: string) => {
  if (['pdf'].includes(ext))        return 'Document'
  if (['docx','doc'].includes(ext)) return 'Edit'
  if (['md','markdown'].includes(ext)) return 'Memo'
  return 'Document'
}
const getFileColor = (ext: string) => {
  if (['pdf'].includes(ext))        return '#f87171'
  if (['docx','doc'].includes(ext)) return '#38bdf8'
  if (['md','markdown'].includes(ext)) return '#818cf8'
  return '#94a3b8'
}
const formatFileSize = (bytes: number) => {
  if (!bytes) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024*1024) return `${(bytes/1024).toFixed(1)} KB`
  return `${(bytes/1024/1024).toFixed(1)} MB`
}
const formatDate = (d: string) => {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('zh-CN', { year:'numeric', month:'short', day:'numeric' })
}
</script>

<style scoped>
.knowledge-page { display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }

/* 统计条 */
.stat-strip {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.stat-item {
  flex: 1;
  min-width: 140px;
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius);
  padding: 13px 15px;
}
.stat-icon-wrap {
  width: 34px; height: 34px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.stat-val { font-size: 21px; font-weight: 800; font-family: 'JetBrains Mono', monospace; line-height: 1; }
.stat-lbl { font-size: 11px; color: var(--text-muted); margin-top: 3px; }

/* 操作栏 */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: rgba(16,18,23,0.88);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius);
  padding: 11px 14px;
}
.toolbar-left { display: flex; align-items: center; gap: 10px; }

/* 卡片网格 */
.kb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.kb-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius);
  padding: 15px;
  cursor: pointer;
  transition: var(--transition);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 154px;
}
.kb-card:hover {
  border-color: var(--border-bright);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}
.kb-card:hover .kb-card-overlay { opacity: 1; }

.kb-card-header { display: flex; align-items: center; justify-content: space-between; }
.kb-file-icon {
  width: 34px; height: 34px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-soft);
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
}

.kb-card-body { flex: 1; }
.kb-name {
  font-size: 14px; font-weight: 650; color: var(--text-strong);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  margin-bottom: 4px;
}
.kb-desc { font-size: 12px; color: var(--text-muted); line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.kb-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 8px;
  border-top: 1px solid var(--border-soft);
}
.kb-meta { display: flex; align-items: center; gap: 10px; }
.meta-tag {
  font-size: 11px; color: var(--text-muted);
  background: var(--bg-elevated);
  border-radius: 999px;
  padding: 2px 8px;
  border: 1px solid var(--border-soft);
}
.meta-chunks { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--text-faint); }
.kb-time { font-size: 11px; color: var(--text-faint); }

.kb-card-overlay {
  position: absolute;
  inset: 0;
  background: rgba(8,9,12,0.78);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  opacity: 0;
  transition: opacity 0.2s;
  border-radius: var(--radius);
}
.overlay-btn {
  width: 38px; height: 38px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--text-muted);
  transition: var(--transition);
}
.overlay-btn:hover { border-color: var(--primary); color: var(--primary); }
.overlay-btn.danger:hover { border-color: #f87171; color: #f87171; background: rgba(248,113,113,0.1); }

/* 上传占位卡 */
.upload-placeholder {
  border-style: dashed;
  background: rgba(255,255,255,0.015);
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-faint);
  font-size: 13px;
}
.upload-placeholder:hover { border-color: var(--border-bright); color: var(--primary); background: rgba(90,167,255,0.035); }

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 60px;
  text-align: center;
}
.empty-title { font-size: 18px; font-weight: 600; color: var(--text-muted); }
.empty-desc { font-size: 13px; color: var(--text-faint); max-width: 300px; line-height: 1.6; }

.pagination { display: flex; justify-content: center; padding: 8px 0; }

/* 上传弹窗 */
.drop-zone {
  width: 100%;
  min-height: 130px;
  border: 1px dashed var(--border);
  border-radius: var(--radius);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: var(--transition);
  position: relative;
  background: var(--bg-elevated);
}
.drop-zone:hover, .drop-zone.dragging { border-color: var(--primary); background: rgba(90,167,255,0.05); }
.drop-zone.has-file { border-style: solid; border-color: rgba(52,211,153,0.4); background: rgba(52,211,153,0.04); }
.drop-text { font-size: 13px; color: var(--text-muted); }
.drop-link { color: var(--primary); cursor: pointer; }
.drop-hint { font-size: 11px; color: var(--text-faint); }
.file-selected-name { font-size: 13px; color: var(--text-strong); font-weight: 500; }
.file-selected-size { font-size: 11px; color: var(--text-muted); }
.file-clear {
  position: absolute; top: 8px; right: 8px;
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: 50%; width: 22px; height: 22px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: var(--text-muted);
  transition: var(--transition);
}
.file-clear:hover { color: #f87171; border-color: #f87171; }

.upload-progress-wrap {
  width: 100%;
  background: var(--bg-elevated);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm);
  padding: 12px;
}
.progress-info { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; }
.progress-pct { color: var(--primary); font-weight: 700; }

/* 详情弹窗 */
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.detail-row { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; background: var(--bg-elevated); border: 1px solid var(--border-soft); border-radius: var(--radius-sm); }
.detail-row.span2 { grid-column: span 2; }
.detail-key { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600; }
.detail-val { font-size: 13.5px; color: var(--text-main); }
</style>
