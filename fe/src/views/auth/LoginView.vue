<template>
  <div class="login-page">
    <!-- 背景网格 + 光晕 -->
    <div class="bg-grid"></div>
    <div class="bg-glow glow-1"></div>
    <div class="bg-glow glow-2"></div>

    <!-- 登录卡片 -->
    <div class="login-container">
      <!-- 左侧品牌区 -->
      <div class="login-left">
        <div class="brand">
          <div class="brand-icon">
            <DocMindIcon :size="34" color="#fff" accent-color="#38bdf8" />
          </div>
          <h1 class="brand-name">DocMind</h1>
        </div>
        <h2 class="tagline">文档智能问答<br /><span class="gradient-text">知识随取随用</span></h2>
        <p class="description">
          基于 RAG 架构，融合向量检索与大语言模型，<br />
          让您的文档库变成有问必答的智能知识助手。
        </p>
        <div class="feature-grid">
          <div class="feature-card" v-for="f in features" :key="f.text">
            <div class="feature-icon-wrap" :style="{ background: f.bg, border: `1px solid ${f.border}` }">
              <el-icon :size="15" :color="f.color"><component :is="f.icon" /></el-icon>
            </div>
            <span>{{ f.text }}</span>
          </div>
        </div>
        <!-- 装饰性浮动徽章 -->
        <div class="floating-badges">
          <div class="fbadge fbadge-1">
            <span>🔍</span> 语义检索
          </div>
          <div class="fbadge fbadge-2">
            <span>⚡</span> 流式输出
          </div>
          <div class="fbadge fbadge-3">
            <span>📎</span> 来源引用
          </div>
        </div>
      </div>

      <!-- 右侧表单区 -->
      <div class="login-right">
        <!-- Tab 切换 -->
        <div class="auth-tabs">
          <button
            class="auth-tab"
            :class="{ active: activeTab === 'login' }"
            @click="activeTab = 'login'"
          >登录</button>
          <button
            class="auth-tab"
            :class="{ active: activeTab === 'register' }"
            @click="activeTab = 'register'"
          >注册</button>
          <div class="tab-indicator" :class="activeTab === 'register' ? 'right' : 'left'"></div>
        </div>

        <!-- 登录表单 -->
        <transition name="form-slide" mode="out-in">
          <div v-if="activeTab === 'login'" key="login">
            <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" size="large">
              <el-form-item prop="username">
                <el-input v-model="loginForm.username" placeholder="用户名" :prefix-icon="User" clearable />
              </el-form-item>
              <el-form-item prop="password">
                <el-input
                  v-model="loginForm.password"
                  type="password"
                  placeholder="密码"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                  @keyup.enter="handleLogin"
                />
              </el-form-item>
              <div class="form-row">
                <el-checkbox v-model="rememberMe">
                  <span style="color:#64748b;font-size:13px">记住我</span>
                </el-checkbox>
                <router-link to="/forgot-password" class="text-link">忘记密码？</router-link>
              </div>
              <el-button class="submit-btn" type="primary" :loading="loading" @click="handleLogin" block>
                {{ loading ? '登录中...' : '立即登录' }}
              </el-button>
            </el-form>
          </div>

          <!-- 注册表单 -->
          <div v-else key="register">
            <el-form ref="registerFormRef" :model="registerForm" :rules="registerRules" size="large">
              <el-form-item prop="username">
                <el-input v-model="registerForm.username" placeholder="用户名（4-20位字符）" :prefix-icon="User" clearable />
              </el-form-item>
              <el-form-item prop="nickname">
                <el-input v-model="registerForm.nickname" placeholder="昵称（选填）" :prefix-icon="Avatar" clearable />
              </el-form-item>
              <el-form-item prop="password">
                <el-input
                  v-model="registerForm.password"
                  type="password"
                  placeholder="密码（6位以上）"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                />
              </el-form-item>
              <el-form-item prop="confirmPassword">
                <el-input
                  v-model="registerForm.confirmPassword"
                  type="password"
                  placeholder="确认密码"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                  @keyup.enter="handleRegister"
                />
              </el-form-item>
              <el-button class="submit-btn" type="primary" :loading="loading" @click="handleRegister" block>
                {{ loading ? '注册中...' : '创建账号' }}
              </el-button>
            </el-form>
          </div>
        </transition>

        <!-- 演示账号 -->
        <div class="demo-section">
          <div class="demo-title"><span>演示账号</span></div>
          <div class="demo-chips">
            <div v-for="acc in demoAccounts" :key="acc.username" class="demo-chip" @click="fillAccount(acc)">
              <span class="chip-badge" :class="acc.type">{{ acc.label }}</span>
              <span class="chip-user">{{ acc.username }}</span>
              <span class="chip-arrow">→</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { User, Lock, Avatar } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { userApi } from '@/api/user'
import DocMindIcon from '@/components/DocMindIcon.vue'

const router = useRouter()
const route  = useRoute()
const userStore = useUserStore()

const activeTab = ref<'login' | 'register'>('login')
const loading   = ref(false)
const rememberMe = ref(false)

const loginFormRef    = ref<FormInstance>()
const registerFormRef = ref<FormInstance>()

const loginForm = reactive({ username: '', password: '' })
const registerForm = reactive({ username: '', nickname: '', password: '', confirmPassword: '' })

const loginRules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码',   trigger: 'blur' }],
}

const registerRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 4, max: 20, message: '4-20位字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '至少6位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (_rule: any, value: string, callback: Function) => {
        value !== registerForm.password ? callback(new Error('两次密码不一致')) : callback()
      },
      trigger: 'blur',
    },
  ],
}

const features = [
  { icon: 'Search',    color: '#38bdf8', bg: 'rgba(56,189,248,0.1)',  border: 'rgba(56,189,248,0.2)',  text: '多路召回检索' },
  { icon: 'Star',      color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  border: 'rgba(251,191,36,0.2)',  text: 'Cross-Encoder重排' },
  { icon: 'Connection',color: '#34d399', bg: 'rgba(52,211,153,0.1)',  border: 'rgba(52,211,153,0.2)',  text: 'MCP工具集成' },
  { icon: 'Document',  color: '#818cf8', bg: 'rgba(129,140,248,0.1)', border: 'rgba(129,140,248,0.2)', text: '来源可溯引用' },
]

const demoAccounts = [
  { username: 'admin', password: '666666', label: 'Admin', type: 'admin' },
  { username: 'user1', password: '666666', label: 'User',  type: 'user'  },
]

const fillAccount = (acc: { username: string; password: string }) => {
  loginForm.username = acc.username
  loginForm.password = acc.password
  activeTab.value = 'login'
}

const handleLogin = async () => {
  const valid = await loginFormRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await userStore.login({ username: loginForm.username, password: loginForm.password })
    ElMessage.success('登录成功，欢迎使用 DocMind！')
    const redirect = (route.query.redirect as string) || '/'
    router.push(redirect)
  } catch { /* handled in request.ts */ }
  finally { loading.value = false }
}

const handleRegister = async () => {
  const valid = await registerFormRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await userApi.register({
      username: registerForm.username,
      password: registerForm.password,
      nickname: registerForm.nickname || undefined,
    })
    ElMessage.success('注册成功，请登录')
    loginForm.username = registerForm.username
    loginForm.password = registerForm.password
    activeTab.value = 'login'
  } catch { /* handled */ }
  finally { loading.value = false }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a0e16;
  position: relative;
  overflow: hidden;
}

.bg-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(56,189,248,0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(56,189,248,0.04) 1px, transparent 1px);
  background-size: 44px 44px;
  pointer-events: none;
}

.bg-glow {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(80px);
}
.glow-1 { width: 500px; height: 500px; top: -150px; left: -150px; background: rgba(37,99,235,0.12); }
.glow-2 { width: 400px; height: 400px; bottom: -100px; right: -100px; background: rgba(129,140,248,0.1); }

.login-container {
  display: flex;
  width: 920px;
  max-width: calc(100vw - 40px);
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 30px 80px rgba(0,0,0,0.6);
  position: relative;
  z-index: 1;
}

/* ── 左侧 ── */
.login-left {
  flex: 1;
  padding: 48px 44px;
  background: linear-gradient(160deg, #0d1b2e 0%, #0f172a 100%);
  border-right: 1px solid var(--border);
  position: relative;
  overflow: hidden;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 36px;
}
.brand-icon {
  width: 52px; height: 52px;
  background: linear-gradient(135deg, #1e3a5f, #0e2640);
  border: 1px solid rgba(56,189,248,0.3);
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 20px rgba(56,189,248,0.2);
}
.brand-name {
  font-size: 26px;
  font-weight: 800;
  color: #f1f5f9;
  letter-spacing: 1px;
}

.tagline {
  font-size: 28px;
  font-weight: 700;
  color: #e2e8f0;
  line-height: 1.35;
  margin-bottom: 16px;
}
.description {
  font-size: 13.5px;
  color: #64748b;
  line-height: 1.8;
  margin-bottom: 36px;
}

.feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 32px;
}
.feature-card {
  display: flex;
  align-items: center;
  gap: 9px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  font-size: 12.5px;
  color: #94a3b8;
  transition: var(--transition);
}
.feature-card:hover { background: rgba(56,189,248,0.05); border-color: rgba(56,189,248,0.15); color: #cbd5e1; }
.feature-icon-wrap {
  width: 28px; height: 28px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.floating-badges { display: flex; gap: 8px; flex-wrap: wrap; }
.fbadge {
  display: flex; align-items: center; gap: 5px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 20px;
  padding: 5px 12px;
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
}

/* ── 右侧 ── */
.login-right {
  width: 380px;
  padding: 40px 36px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.auth-tabs {
  display: flex;
  background: var(--bg-elevated);
  border-radius: var(--radius-sm);
  padding: 3px;
  position: relative;
  gap: 0;
}
.auth-tab {
  flex: 1;
  background: none;
  border: none;
  padding: 9px 0;
  font-size: 14px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  border-radius: calc(var(--radius-sm) - 2px);
  transition: color 0.2s;
  position: relative;
  z-index: 1;
}
.auth-tab.active { color: #e2e8f0; }
.tab-indicator {
  position: absolute;
  top: 3px; bottom: 3px;
  width: calc(50% - 3px);
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: calc(var(--radius-sm) - 2px);
  transition: left 0.22s cubic-bezier(0.4,0,0.2,1);
  box-shadow: var(--shadow-sm);
}
.tab-indicator.left  { left: 3px; }
.tab-indicator.right { left: calc(50%); }

.submit-btn {
  width: 100% !important;
  height: 44px !important;
  font-size: 15px !important;
  font-weight: 600 !important;
  border-radius: var(--radius-sm) !important;
  margin-top: 6px;
  background: var(--primary) !important;
  border-color: var(--primary) !important;
  color: #0a0e16 !important;
  letter-spacing: 0.5px;
}
.submit-btn:hover {
  background: #7dd3fc !important;
  border-color: #7dd3fc !important;
}

.form-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: -2px 0 12px;
}
.text-link { font-size: 13px; color: var(--primary); text-decoration: none; }
.text-link:hover { text-decoration: underline; }

/* 演示账号 */
.demo-section { margin-top: auto; }
.demo-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 11px;
  color: #334155;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 600;
}
.demo-title span { position: relative; z-index: 1; }
.demo-chips { display: flex; flex-direction: column; gap: 6px; }
.demo-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: var(--transition);
}
.demo-chip:hover { border-color: var(--primary); background: rgba(56,189,248,0.05); }
.chip-badge {
  font-size: 10px; font-weight: 700; letter-spacing: 0.5px;
  padding: 2px 7px; border-radius: 10px;
}
.chip-badge.admin { background: rgba(248,113,113,0.1); color: #f87171; }
.chip-badge.user  { background: rgba(100,116,139,0.1); color: #94a3b8; }
.chip-user { font-size: 13px; color: #94a3b8; font-family: 'JetBrains Mono', monospace; flex: 1; }
.chip-arrow { font-size: 12px; color: #334155; }

/* 表单过渡 */
.form-slide-enter-active, .form-slide-leave-active { transition: all 0.2s ease; }
.form-slide-enter-from { opacity: 0; transform: translateX(10px); }
.form-slide-leave-to   { opacity: 0; transform: translateX(-10px); }

/* Element Plus 输入框深色样式 */
:deep(.el-input__wrapper) {
  background: var(--bg-elevated) !important;
  box-shadow: 0 0 0 1px var(--border) !important;
}
:deep(.el-input__wrapper:hover) { box-shadow: 0 0 0 1px rgba(255,255,255,0.12) !important; }
:deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px var(--primary) !important; }
:deep(.el-input__inner) { color: #e2e8f0 !important; }
:deep(.el-input__prefix-icon) { color: #475569 !important; }
</style>
