<template>
  <div class="chat-layout">
    <!-- ===== 左侧会话列表 ===== -->
    <aside class="chat-sidebar">
      <div class="sidebar-top">
        <button class="new-chat-btn" @click="newConversation">
          <el-icon size="15"><Plus /></el-icon>
          <span>新建对话</span>
        </button>
      </div>

      <!-- 知识库选择器 -->
      <div class="kb-selector" v-if="knowledgeBases.length">
        <div class="kb-label">
          <el-icon size="12"><FolderOpened /></el-icon>
          <span>检索范围</span>
          <span class="kb-optional">可选</span>
        </div>
        <el-select
          v-model="selectedKbIds"
          multiple
          collapse-tags
          collapse-tags-tooltip
          filterable
          placeholder="默认全库智能检索，可按需缩小范围"
          clearable
          size="small"
          style="width: 100%"
        >
          <el-option
            v-for="kb in knowledgeBases"
            :key="kb.id"
            :label="kb.name"
            :value="kb.id"
          >
            <div style="display:flex;align-items:center;gap:6px">
              <span style="width:6px;height:6px;border-radius:50%;background:#34d399;flex-shrink:0"></span>
              {{ kb.name }}
            </div>
          </el-option>
        </el-select>
        <div class="kb-hint">
          <span v-if="selectedKbIds.length === 0">当前模式：直接提问，系统自动在全部知识库中检索相关文档</span>
          <span v-else>当前模式：仅在 {{ selectedKbIds.length }} 个选中文档中检索</span>
        </div>
      </div>

      <!-- 会话列表 -->
      <div class="conv-list" v-loading="convLoading">
        <div
          v-for="conv in conversations"
          :key="conv.id"
          class="conv-item"
          :class="{ active: currentConvId === conv.id }"
          @click="switchConversation(conv.id)"
        >
          <el-icon size="13" class="conv-icon"><ChatDotRound /></el-icon>
          <div class="conv-info">
            <div class="conv-title">{{ conv.title || '未命名对话' }}</div>
            <div class="conv-meta">{{ formatTime(conv.lastActive) }}</div>
          </div>
          <div class="conv-btns">
            <button class="conv-btn" title="删除" @click.stop="deleteConversation(conv.id)">
              <el-icon size="12"><Delete /></el-icon>
            </button>
          </div>
        </div>

        <div v-if="conversations.length === 0 && !convLoading" class="empty-conv">
          <div class="empty-icon">
            <el-icon size="28" color="#334155"><ChatLineSquare /></el-icon>
          </div>
          <p>暂无对话记录</p>
          <p>开始您的第一次提问吧</p>
        </div>
      </div>
    </aside>

    <!-- ===== 主聊天区域 ===== -->
    <div class="chat-main">

      <!-- 欢迎屏 -->
      <transition name="fade">
        <div v-if="showWelcome" class="welcome-screen">
          <div class="welcome-logo">
            <DocMindIcon :size="48" color="#fff" accent-color="#38bdf8" />
          </div>
          <h1 class="welcome-title">DocMind <span class="gradient-text">智能问答</span></h1>
          <p class="welcome-desc">先提问，系统会自动在全部知识库中检索相关文档，再生成可追溯答案</p>
          <div class="quick-grid">
            <button
              v-for="q in quickQuestions"
              :key="q.text"
              class="quick-item"
              @click="sendMessage(q.text)"
            >
              <span class="quick-icon">{{ q.icon }}</span>
              <span>{{ q.text }}</span>
            </button>
          </div>
          <div class="welcome-tips">
            <span>💡</span>
            <span>支持文档内容查询、概念解释、摘要生成等多种任务</span>
          </div>
        </div>
      </transition>

      <!-- 消息区 -->
      <div v-show="!showWelcome" class="messages-area" ref="messagesAreaRef">
        <div class="messages-inner">
          <div
            v-for="msg in messages"
            :key="msg.id ?? msg.tempId"
            class="message-row"
            :class="msg.role"
          >
            <!-- 用户消息 -->
            <template v-if="msg.role === 'user'">
              <div class="msg-spacer"></div>
              <div class="user-bubble">
                <div class="bubble-text">{{ msg.content }}</div>
              </div>
              <el-avatar :size="30" :src="userStore.userInfo?.avatar" class="msg-avatar user-av">
                {{ (userStore.userInfo?.nickname || 'U').charAt(0).toUpperCase() }}
              </el-avatar>
            </template>

            <!-- AI 消息 -->
            <template v-else>
              <div class="ai-avatar-wrap">
                <div class="ai-av">
                  <DocMindIcon :size="16" color="#fff" accent-color="#38bdf8" />
                </div>
              </div>
              <div class="ai-bubble">
                <!-- 推理链步骤（意图识别等） -->
                <div v-if="msg.agentSteps && msg.agentSteps.length" class="agent-steps">
                  <div
                    class="steps-header"
                    @click="msg.showSteps = !msg.showSteps"
                  >
                    <el-icon size="12"><MagicStick /></el-icon>
                    <span>推理过程 ({{ msg.agentSteps.length }} 步)</span>
                    <el-icon class="toggle-icon" :class="{ rotated: msg.showSteps }"><ArrowDown /></el-icon>
                  </div>
                  <transition name="fade">
                    <div v-if="msg.showSteps" class="steps-body">
                      <div v-for="(step, i) in msg.agentSteps" :key="i" class="step-item">
                        <span class="step-badge" :class="step.type">{{ step.type }}</span>
                        <span class="step-text">{{ step.text }}</span>
                      </div>
                    </div>
                  </transition>
                </div>

                <!-- Markdown 渲染内容 -->
                <div
                  v-if="msg.isStreaming"
                  class="bubble-content bubble-content-streaming"
                >{{ msg.content }}</div>
                <div
                  v-else
                  class="bubble-content md-body"
                  v-html="msg.renderedHtml || renderMd(msg.content)"
                ></div>

                <!-- 流式光标 -->
                <span v-if="msg.isStreaming" class="cursor-blink">|</span>

                <!-- 来源引用 -->
                <div v-if="msg.sources && msg.sources.length" class="sources-panel">
                  <button class="sources-toggle" @click="msg.showSources = !msg.showSources">
                    <el-icon size="12"><Document /></el-icon>
                    <span>参考来源 {{ msg.sources.length }} 条</span>
                    <el-icon class="toggle-icon" :class="{ rotated: msg.showSources }"><ArrowDown /></el-icon>
                  </button>
                  <transition name="fade">
                    <div v-if="msg.showSources" class="sources-list">
                      <div v-for="(src, i) in msg.sources" :key="i" class="source-card">
                        <div class="src-header">
                          <span class="src-idx">[{{ src.index ?? (Number(i) + 1) }}]</span>
                          <span class="src-name">{{ src.name }}</span>
                          <span v-if="src.score" class="src-score">{{ (src.score * 100).toFixed(0) }}%</span>
                        </div>
                        <div class="src-excerpt">{{ src.content }}</div>
                        <div class="src-meta" v-if="src.chapter || src.pageNumber">
                          <span v-if="src.chapter">{{ src.chapter }}</span>
                          <span v-if="src.pageNumber"> · 第 {{ src.pageNumber }} 页</span>
                        </div>
                      </div>
                    </div>
                  </transition>
                </div>

                <!-- 操作栏 -->
                <div v-if="!msg.isStreaming" class="msg-actions">
                  <button
                    class="action-btn"
                    :class="{ active: msg.feedback === 1 }"
                    title="有用"
                    @click="submitFeedback(msg, 1)"
                  >
                    <el-icon size="13"><Promotion /></el-icon>
                  </button>
                  <button
                    class="action-btn"
                    :class="{ active: msg.feedback === -1, danger: msg.feedback === -1 }"
                    title="没用"
                    @click="submitFeedback(msg, -1)"
                  >
                    <el-icon size="13"><SemiSelect /></el-icon>
                  </button>
                  <button class="action-btn" title="查看检索过程" @click="showRetrievalLog(msg)">
                    <el-icon size="13"><DataAnalysis /></el-icon>
                  </button>
                  <button class="action-btn" title="复制" @click="copyContent(msg.content)">
                    <el-icon size="13"><CopyDocument /></el-icon>
                  </button>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- ===== 输入区域 ===== -->
      <div class="input-zone">
        <div class="input-card">
          <el-input
            v-model="inputText"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 6 }"
            :placeholder="isStreaming ? '正在生成，请稍候...' : '输入您的问题（Enter 发送，Shift+Enter 换行）'"
            :disabled="isStreaming"
            @keydown.enter.exact.prevent="handleEnterSend"
            class="chat-input"
          />
          <div class="input-toolbar">
            <div class="toolbar-left">
              <span class="char-count" :class="{ warn: inputText.length > 800 }">
                {{ inputText.length }}
              </span>
            </div>
            <div class="toolbar-right">
              <button
                class="send-btn"
                :disabled="!inputText.trim() || isStreaming"
                :class="{ active: inputText.trim() && !isStreaming }"
                @click="handleSend"
              >
                <el-icon v-if="!isStreaming" size="16"><Position /></el-icon>
                <div v-else class="sending-dots">
                  <span></span><span></span><span></span>
                </div>
              </button>
            </div>
          </div>
        </div>
        <p class="input-disclaimer">默认自动全库检索；只有在你主动选择文档时，才会缩小检索范围</p>
      </div>
    </div>

    <!-- ===== 检索过程弹窗 ===== -->
    <el-dialog
      v-model="retrievalLogVisible"
      title="RAG 检索过程"
      width="660px"
      class="rl-dialog"
    >
      <div v-if="currentRetrievalLog" class="rl-content">
        <!-- 管道步骤 -->
        <div class="rl-pipeline">
          <div v-for="(step, i) in pipelineSteps" :key="i" class="rl-step-wrap">
            <div class="rl-step" :style="{ '--step-color': step.color }">
              <span class="step-dot"></span>
              <span>{{ step.label }}</span>
            </div>
            <div v-if="i < pipelineSteps.length - 1" class="rl-step-arrow">→</div>
          </div>
        </div>

        <!-- Query 对比 -->
        <div class="rl-block">
          <div class="rl-block-title">Query 改写</div>
          <div class="rl-query-row">
            <div class="rl-query-box">
              <div class="rl-query-label">原始</div>
              <div class="rl-query-text">{{ currentRetrievalLog.originalQuery || '-' }}</div>
            </div>
            <el-icon color="#38bdf8"><Right /></el-icon>
            <div class="rl-query-box improved">
              <div class="rl-query-label">改写后</div>
              <div class="rl-query-text">{{ currentRetrievalLog.rewrittenQuery || '-' }}</div>
            </div>
          </div>
        </div>

        <!-- 检索数字 -->
        <div class="rl-block">
          <div class="rl-block-title">多路召回 & RRF 融合</div>
          <div class="rl-metrics">
            <div class="rl-metric">
              <div class="rl-metric-val" style="color:#818cf8">{{ currentRetrievalLog.vectorResults ?? 0 }}</div>
              <div class="rl-metric-lbl">向量检索</div>
            </div>
            <span style="color:#475569;font-size:20px">+</span>
            <div class="rl-metric">
              <div class="rl-metric-val" style="color:#38bdf8">{{ currentRetrievalLog.bm25Results ?? 0 }}</div>
              <div class="rl-metric-lbl">BM25 检索</div>
            </div>
            <span style="color:#475569;font-size:20px">→</span>
            <div class="rl-metric">
              <div class="rl-metric-val" style="color:#34d399">{{ currentRetrievalLog.rrfCount ?? 0 }}</div>
              <div class="rl-metric-lbl">RRF 融合</div>
            </div>
          </div>
        </div>

        <!-- 结果状态 -->
        <div class="rl-block">
          <div class="rl-block-title">重排序结果</div>
          <div class="rl-result-row">
            <span style="color:#94a3b8">
              注入 <strong style="color:#e2e8f0">{{ currentRetrievalLog.rerankTop ?? 5 }}</strong> 条上下文
            </span>
            <el-tag :type="currentRetrievalLog.isFallback ? 'warning' : 'success'" size="large" effect="light">
              {{ currentRetrievalLog.isFallback ? '⚠ 低置信度，兜底响应' : '✓ 检索命中，正常响应' }}
            </el-tag>
          </div>
        </div>
      </div>
      <div v-else class="rl-empty">暂无检索日志</div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick, computed } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, ChatDotRound, ChatLineSquare, MagicStick, ArrowDown,
         Document, Promotion, SemiSelect, DataAnalysis, CopyDocument,
         Position, FolderOpened, Right } from '@element-plus/icons-vue'
import { marked } from 'marked'
import { chatApi, type Conversation, type Message } from '@/api/chat'
import { knowledgeApi } from '@/api/knowledge'
import { useUserStore } from '@/stores/user'
import DocMindIcon from '@/components/DocMindIcon.vue'

// 配置 marked
marked.setOptions({ breaks: true, gfm: true })

const route     = useRoute()
const userStore = useUserStore()

// ── 状态 ──
const conversations    = ref<Conversation[]>([])
const convLoading      = ref(false)
const currentConvId    = ref<number | null>(null)
const messages         = ref<any[]>([])
const messagesAreaRef  = ref<HTMLElement>()
const inputText        = ref('')
const isStreaming      = ref(false)
const knowledgeBases   = ref<{ id: number; name: string }[]>([])
const selectedKbIds    = ref<number[]>([])
const retrievalLogVisible = ref(false)
const currentRetrievalLog = ref<any>(null)
let scrollScheduled = false

const showWelcome = computed(() => !currentConvId.value && messages.value.length === 0)

const quickQuestions = [
  { icon: '📄', text: '帮我总结这份文档的主要内容' },
  { icon: '🔍', text: '文档中关于权限管理的部分在哪里？' },
  { icon: '💡', text: '请解释文档中的核心概念' },
  { icon: '📊', text: '帮我提取文档中的关键数据指标' },
]

const pipelineSteps = [
  { label: 'Query 改写', color: '#38bdf8' },
  { label: '多路召回',   color: '#818cf8' },
  { label: 'RRF 融合',  color: '#34d399' },
  { label: 'Cross重排', color: '#fbbf24' },
  { label: 'LLM 生成',  color: '#f87171' },
]

// ── 生命周期 ──
onMounted(async () => {
  await Promise.all([loadConversations(), loadKnowledgeBases()])
  const idParam = route.params['id']
  if (idParam) switchConversation(Number(idParam))
})

// ── 知识库 ──
const loadKnowledgeBases = async () => {
  try {
    const res = await knowledgeApi.list({ size: 50, status: 'ready' })
    knowledgeBases.value = (res.records || []).map((kb: any) => ({ id: kb.id, name: kb.name }))
  } catch { /* ignore */ }
}

// ── 会话管理 ──
const loadConversations = async () => {
  convLoading.value = true
  try {
    const res = await chatApi.listConversations({ size: 50 })
    conversations.value = res.records || []
  } finally {
    convLoading.value = false
  }
}

const switchConversation = async (convId: number) => {
  currentConvId.value = convId
  const res = await chatApi.getHistory(convId, { size: 100 })
  messages.value = (res.records || []).map((m: Message) => ({
    ...m,
    sources: m.sources ? (typeof m.sources === 'string' ? JSON.parse(m.sources) : m.sources) : null,
    retrievalLog: m.retrievalLog ? (typeof m.retrievalLog === 'string' ? JSON.parse(m.retrievalLog) : m.retrievalLog) : null,
    renderedHtml: m.role === 'assistant' ? renderMd(m.content) : '',
    showSources: false,
    showSteps: false,
    isStreaming: false,
  }))
  await scrollToBottom()
}

const newConversation = () => {
  currentConvId.value = null
  messages.value = []
  inputText.value = ''
}

const deleteConversation = async (convId: number) => {
  await ElMessageBox.confirm('确认删除该对话？', '提示', { type: 'warning' })
  await chatApi.deleteConversation(convId)
  if (currentConvId.value === convId) newConversation()
  await loadConversations()
  ElMessage.success('已删除')
}

// ── 发送 ──
const handleEnterSend = (e: KeyboardEvent) => { if (!e.shiftKey) handleSend() }
const handleSend = () => sendMessage(inputText.value)

const sendMessage = async (text: string) => {
  const content = text.trim()
  if (!content || isStreaming.value) return

  inputText.value = ''
  isStreaming.value = true

  messages.value.push({
    tempId: Date.now(),
    role: 'user',
    content,
    isStreaming: false,
  })

  const aiMsg = reactive({
    tempId: Date.now() + 1,
    role: 'assistant',
    content: '',
    renderedHtml: '',
    sources: null as any,
    showSources: false,
    agentSteps: [] as { type: string; text: string }[],
    showSteps: false,
    isStreaming: true,
    feedback: 0,
    retrievalLog: null as any,
  })
  messages.value.push(aiMsg)
  await scrollToBottom()

  let pendingTokenBuffer = ''
  let flushTimer: number | null = null

  const flushPendingTokens = () => {
    if (!pendingTokenBuffer) return
    aiMsg.content += pendingTokenBuffer
    pendingTokenBuffer = ''
    scheduleScrollToBottom()
  }

  const scheduleTokenFlush = () => {
    if (flushTimer !== null) return
    flushTimer = window.setTimeout(() => {
      flushTimer = null
      flushPendingTokens()
    }, 40)
  }

  // SSE 连接
  const params = new URLSearchParams({ message: content })
  if (currentConvId.value) params.append('conversationId', String(currentConvId.value))
  
  if (selectedKbIds.value.length) {
    params.append('kbIds', selectedKbIds.value.join(','))
  }
  const token = localStorage.getItem('token') || ''
  params.append('token', token)

  const sse = new EventSource(`/api/v2/chat/stream?${params}`)

  sse.addEventListener('token', (e) => {
    const d = JSON.parse(e.data)
    pendingTokenBuffer += d.content ?? ''
    scheduleTokenFlush()
  })

  // Agent 推理链事件（v2 Agent 事件格式）
  const agentEvents = ['intent', 'rewrite', 'retrieval', 'rerank', 'reflection']
  agentEvents.forEach(evt => {
    sse.addEventListener(evt, (e) => {
      const d = JSON.parse(e.data)
      let text = ''
      if (evt === 'intent') text = `意图：${d.intentType}（置信度 ${(d.confidence * 100).toFixed(0)}%）`
      else if (evt === 'rewrite') text = d.fromCache ? `已改写（缓存）` : `改写：${d.rewritten}`
      else if (evt === 'retrieval') text = `召回 ${d.totalCount} 条切片`
      else if (evt === 'rerank') text = `重排序 Top-${d.topK}，压缩至 ${d.compressed} 条`
      else if (evt === 'reflection') text = `自纠错第${d.round}轮：${d.passed ? '通过' : '未通过'}（置信度 ${(d.confidence * 100).toFixed(0)}%）`
      else text = d.text || d.content || JSON.stringify(d)
      aiMsg.agentSteps.push({ type: evt, text })
    })
  })

  sse.addEventListener('done', (e) => {
    const d = JSON.parse(e.data)
    if (flushTimer !== null) {
      window.clearTimeout(flushTimer)
      flushTimer = null
    }
    flushPendingTokens()
    aiMsg.sources      = d.sources || null
    aiMsg.retrievalLog = d.retrievalLog || null
    aiMsg.renderedHtml = renderMd(aiMsg.content)
    aiMsg.isStreaming  = false
    isStreaming.value  = false
    if (d.conversationId) currentConvId.value = d.conversationId
    sse.close()
    loadConversations()
    scheduleScrollToBottom()
  })

  sse.addEventListener('error', () => {
    if (flushTimer !== null) {
      window.clearTimeout(flushTimer)
      flushTimer = null
    }
    flushPendingTokens()
    aiMsg.content    = aiMsg.content || '生成失败，请重试。'
    aiMsg.renderedHtml = renderMd(aiMsg.content)
    aiMsg.isStreaming = false
    isStreaming.value = false
    sse.close()
  })

  sse.onerror = () => {
    if (flushTimer !== null) {
      window.clearTimeout(flushTimer)
      flushTimer = null
    }
    flushPendingTokens()
    aiMsg.renderedHtml = renderMd(aiMsg.content)
    aiMsg.isStreaming = false
    isStreaming.value = false
    sse.close()
  }
}

// ── 工具函数 ──
const renderMd = (content: string) => {
  if (!content) return ''
  return marked.parse(content) as string
}

const scrollToBottom = async () => {
  await nextTick()
  if (messagesAreaRef.value) {
    messagesAreaRef.value.scrollTop = messagesAreaRef.value.scrollHeight
  }
}

const scheduleScrollToBottom = () => {
  if (scrollScheduled) return
  scrollScheduled = true
  requestAnimationFrame(async () => {
    await scrollToBottom()
    scrollScheduled = false
  })
}

const copyContent = async (content: string) => {
  await navigator.clipboard.writeText(content)
  ElMessage.success('已复制')
}

const submitFeedback = async (msg: any, rating: number) => {
  if (!msg.id) return
  await chatApi.submitFeedback(msg.id, rating)
  msg.feedback = rating
  ElMessage.success(rating === 1 ? '感谢反馈！' : '已记录，我们会改进')
}

const showRetrievalLog = (msg: any) => {
  currentRetrievalLog.value = msg.retrievalLog
  retrievalLogVisible.value = true
}

const formatTime = (t: string) => {
  if (!t) return ''
  const d = new Date(t)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / 1000
  if (diff < 60)   return '刚刚'
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.chat-layout {
  display: flex;
  height: 100%;
  overflow: hidden;
  background: var(--bg-base);
}

/* ─── 左侧会话列表 ─── */
.chat-sidebar {
  width: 248px;
  flex-shrink: 0;
  background: #0d0f14;
  border-right: 1px solid var(--border-soft);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-top { padding: 12px; flex-shrink: 0; }
.new-chat-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 0;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-main);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
}
.new-chat-btn:hover { background: var(--bg-hover); border-color: var(--border-bright); color: var(--text-strong); }

.kb-selector {
  padding: 0 12px 10px;
  flex-shrink: 0;
}
.kb-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--text-faint);
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  margin-bottom: 6px;
}
.kb-optional {
  margin-left: auto;
  font-size: 10px;
  color: var(--text-muted);
  letter-spacing: 0;
  text-transform: none;
}
.kb-hint {
  margin-top: 6px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-muted);
}

.conv-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px 6px 8px;
}

.conv-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: var(--transition);
  position: relative;
}
.conv-item:hover { background: var(--bg-hover); }
.conv-item:hover .conv-btns { opacity: 1; }
.conv-item.active {
  background: rgba(255,255,255,0.065);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.035);
}
.conv-item.active .conv-icon { color: var(--primary); }

.conv-icon { color: var(--text-faint); margin-top: 2px; flex-shrink: 0; }

.conv-info { flex: 1; min-width: 0; }
.conv-title {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.conv-item.active .conv-title { color: var(--text-main); }
.conv-meta { font-size: 11px; color: var(--text-faint); margin-top: 2px; }

.conv-btns { opacity: 0; display: flex; gap: 2px; flex-shrink: 0; }
.conv-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-faint);
  padding: 3px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  transition: var(--transition);
}
.conv-btn:hover { color: #f87171; background: rgba(248,113,113,0.1); }

.empty-conv {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 40px 16px;
  text-align: center;
}
.empty-icon { margin-bottom: 8px; }
.empty-conv p { font-size: 12px; color: var(--text-faint); line-height: 1.6; }

/* ─── 主聊天区 ─── */
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  background:
    radial-gradient(circle at 50% 0%, rgba(90,167,255,0.04), transparent 300px),
    var(--bg-base);
}

/* 欢迎屏 */
.welcome-screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 24px;
  gap: 18px;
  background: transparent;
}
.welcome-logo {
  width: 68px; height: 68px;
  background: linear-gradient(145deg, #202636, #10131a);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.05), var(--shadow-md);
}
.welcome-title { font-size: 28px; font-weight: 700; color: var(--text-strong); letter-spacing: 0; }
.welcome-desc { font-size: 14px; color: var(--text-muted); text-align: center; max-width: 440px; }
.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  max-width: 600px;
  width: 100%;
}
.quick-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: var(--transition);
  font-size: 13px;
  color: var(--text-muted);
  text-align: left;
}
.quick-item:hover { border-color: var(--border-bright); background: rgba(90,167,255,0.055); color: var(--text-strong); }
.quick-icon { font-size: 16px; flex-shrink: 0; }
.welcome-tips {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-faint);
  background: rgba(255,255,255,0.025);
  border: 1px solid var(--border-soft);
  border-radius: 20px;
  padding: 6px 14px;
}

/* 消息区 */
.messages-area {
  flex: 1;
  overflow-y: auto;
  background: transparent;
}
.messages-inner {
  max-width: 880px;
  margin: 0 auto;
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.message-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

/* 用户消息 */
.message-row.user { flex-direction: row; }
.msg-spacer { flex: 1; }
.msg-avatar { flex-shrink: 0; margin-top: 2px; }
.user-av { background: linear-gradient(135deg, #2d5f9f, #5358a8) !important; font-size: 12px; }

.user-bubble {
  max-width: 68%;
}
.user-bubble .bubble-text {
  background: #1a2535;
  border: 1px solid rgba(90,167,255,0.16);
  color: var(--text-main);
  border-radius: 14px 14px 5px 14px;
  padding: 11px 15px;
  font-size: 14px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
}

/* AI 消息 */
.ai-avatar-wrap { flex-shrink: 0; margin-top: 4px; }
.ai-av {
  width: 30px; height: 30px;
  background: linear-gradient(145deg, #202636, #10131a);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ai-bubble {
  flex: 1;
  max-width: calc(100% - 44px);
  background: rgba(16,18,23,0.78);
  border: 1px solid var(--border-soft);
  border-radius: 5px 14px 14px 14px;
  padding: 16px 18px;
  position: relative;
  box-shadow: var(--shadow-sm);
}
.bubble-content {
  line-height: 1.75;
  color: var(--text-main);
  word-break: break-word;
}
.bubble-content-streaming {
  white-space: pre-wrap;
}

/* 推理链 */
.agent-steps {
  margin-bottom: 12px;
  background: rgba(255,255,255,0.025);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm);
  overflow: hidden;
}
.steps-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-muted);
  transition: var(--transition);
}
.steps-header:hover { color: var(--primary); }
.steps-header span { flex: 1; }
.toggle-icon { transition: transform 0.2s; color: var(--text-faint); }
.toggle-icon.rotated { transform: rotate(180deg); }
.steps-body { padding: 6px 10px 10px; display: flex; flex-direction: column; gap: 5px; }
.step-item { display: flex; align-items: flex-start; gap: 8px; }
.step-badge {
  font-size: 10px; font-weight: 700; letter-spacing: 0.5px;
  padding: 2px 6px; border-radius: 4px; flex-shrink: 0; text-transform: uppercase;
}
.step-badge.intent    { background: rgba(56,189,248,0.15); color: #38bdf8; }
.step-badge.rewrite   { background: rgba(129,140,248,0.15); color: #818cf8; }
.step-badge.retrieval { background: rgba(52,211,153,0.15); color: #34d399; }
.step-badge.rerank    { background: rgba(251,191,36,0.15); color: #fbbf24; }
.step-text { font-size: 12px; color: var(--text-muted); line-height: 1.5; }

/* 流式光标 */
.cursor-blink {
  display: inline-block;
  width: 2px;
  height: 1em;
  background: var(--primary);
  margin-left: 2px;
  vertical-align: text-bottom;
  animation: blink 0.8s step-end infinite;
}
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }

/* 来源 */
.sources-panel { margin-top: 12px; }
.sources-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 12px;
  color: var(--text-muted);
  padding: 6px 8px;
  border-radius: 5px;
  transition: var(--transition);
}
.sources-toggle:hover { background: var(--bg-hover); color: var(--primary); }
.sources-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.source-card {
  background: #11151d;
  border: 1px solid var(--border-soft);
  border-left: 3px solid var(--primary);
  border-radius: var(--radius-sm);
  padding: 11px 12px;
}
.src-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.src-idx {
  font-size: 11px; font-weight: 700; font-family: monospace;
  color: var(--primary); background: var(--primary-dim);
  border-radius: 4px; padding: 1px 5px; flex-shrink: 0;
}
.src-name { font-size: 12px; font-weight: 650; color: var(--text-main); flex: 1; }
.src-score { font-size: 11px; color: var(--success); font-weight: 600; }
.src-excerpt { font-size: 12px; color: var(--text-muted); line-height: 1.58; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.src-meta { font-size: 11px; color: var(--text-faint); margin-top: 5px; }

/* 操作栏 */
.msg-actions { display: flex; gap: 4px; margin-top: 10px; }
.action-btn {
  display: flex;
  align-items: center;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-faint);
  padding: 4px 7px;
  border-radius: 5px;
  transition: var(--transition);
  font-size: 12px;
}
.action-btn:hover { background: var(--bg-hover); color: var(--text-muted); }
.action-btn.active { color: var(--primary); }
.action-btn.danger { color: #f87171; }

/* 输入区 */
.input-zone {
  padding: 12px 24px 16px;
  max-width: 880px;
  width: 100%;
  margin: 0 auto;
  align-self: center;
  flex-shrink: 0;
}
.input-card {
  background: rgba(16,18,23,0.96);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 12px 14px 10px;
  transition: border-color 0.2s;
  box-shadow: 0 10px 28px rgba(0,0,0,0.22);
}
.input-card:focus-within { border-color: var(--border-bright); }

:deep(.chat-input .el-textarea__inner) {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
  min-height: 24px !important;
  color: var(--text-main) !important;
  font-size: 14px;
  line-height: 1.65;
}

.input-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}
.char-count { font-size: 11px; color: var(--text-faint); font-family: monospace; }
.char-count.warn { color: #f87171; }

.send-btn {
  width: 34px; height: 34px;
  border-radius: 8px;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: var(--bg-elevated);
  color: var(--text-faint);
  transition: var(--transition);
}
.send-btn.active { background: var(--primary); color: #08090c; }
.send-btn:disabled { cursor: not-allowed; opacity: 0.4; }
.send-btn.active:hover { background: #7dd3fc; }

.sending-dots { display: flex; gap: 3px; align-items: center; }
.sending-dots span {
  width: 4px; height: 4px;
  border-radius: 50%;
  background: #0d1117;
  animation: dots 1.2s infinite;
}
.sending-dots span:nth-child(2) { animation-delay: 0.2s; }
.sending-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes dots { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }

.input-disclaimer { font-size: 11px; color: var(--text-faint); text-align: center; margin-top: 8px; }

/* ─── 检索日志弹窗 ─── */
:deep(.rl-dialog .el-dialog__body) { padding: 0 22px 22px; }

.rl-pipeline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 20px;
  padding: 12px 14px;
  background: var(--bg-elevated);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm);
}
.rl-step-wrap { display: flex; align-items: center; gap: 4px; }
.rl-step {
  display: flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 600;
  color: var(--step-color);
  background: color-mix(in srgb, var(--step-color) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--step-color) 25%, transparent);
  border-radius: 20px;
  padding: 4px 10px;
}
.step-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
.rl-step-arrow { color: var(--text-faint); font-size: 12px; }

.rl-block { margin-bottom: 18px; }
.rl-block-title { font-size: 12px; font-weight: 700; color: var(--text-muted); letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 10px; }
.rl-query-row { display: flex; align-items: center; gap: 10px; }
.rl-query-box { flex: 1; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 10px 12px; }
.rl-query-box.improved { border-color: rgba(56,189,248,0.2); }
.rl-query-label { font-size: 10px; font-weight: 700; color: var(--text-faint); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
.rl-query-text { font-size: 13px; color: var(--text-main); line-height: 1.5; }
.rl-metrics { display: flex; align-items: center; gap: 14px; }
.rl-metric { text-align: center; }
.rl-metric-val { font-size: 28px; font-weight: 800; font-family: 'JetBrains Mono', monospace; line-height: 1; }
.rl-metric-lbl { font-size: 11px; color: var(--text-muted); margin-top: 4px; }
.rl-result-row { display: flex; align-items: center; justify-content: space-between; }
.rl-empty { text-align: center; color: var(--text-faint); padding: 32px; font-size: 14px; }
</style>
