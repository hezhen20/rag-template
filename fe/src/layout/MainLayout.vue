<template>
  <div class="main-layout">
    <!-- 侧边栏 -->
    <aside class="sidebar" :class="{ collapsed: isCollapsed }">
      <!-- Logo -->
      <div class="sidebar-logo">
        <div class="logo-icon">
          <DocMindIcon :size="22" color="#fff" accent-color="#38bdf8" />
        </div>
        <transition name="fade">
          <span v-if="!isCollapsed" class="logo-text">DocMind</span>
        </transition>
      </div>

      <!-- 导航菜单 -->
      <nav class="sidebar-nav">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: isActive(item.path) }"
          v-show="canAccess(item)"
        >
          <el-icon size="18"><component :is="item.icon" /></el-icon>
          <span v-if="!isCollapsed" class="nav-label">{{ item.label }}</span>
          <span v-if="!isCollapsed && item.badge" class="nav-badge">{{ item.badge }}</span>
        </router-link>
      </nav>

      <!-- 分隔线 -->
      <div class="sidebar-divider" v-if="!isCollapsed"></div>

      <!-- 用户信息 -->
      <div class="sidebar-user" :class="{ 'collapsed-user': isCollapsed }">
        <el-avatar :size="32" :src="userStore.userInfo?.avatar" class="user-avatar-small">
          {{ (userStore.userInfo?.nickname || userStore.userInfo?.username || 'U').charAt(0).toUpperCase() }}
        </el-avatar>
        <div v-if="!isCollapsed" class="user-meta">
          <div class="user-name">{{ userStore.userInfo?.nickname || userStore.userInfo?.username }}</div>
          <div class="user-role-tag" :class="userStore.isAdmin ? 'admin' : 'user'">
            {{ userStore.isAdmin ? 'Admin' : 'User' }}
          </div>
        </div>
        <el-tooltip v-if="!isCollapsed" content="退出登录" placement="right">
          <button class="logout-btn" @click="handleLogout">
            <el-icon size="15"><SwitchButton /></el-icon>
          </button>
        </el-tooltip>
      </div>

      <!-- 折叠按钮 -->
      <button class="collapse-btn" @click="isCollapsed = !isCollapsed">
        <el-icon size="13"><component :is="isCollapsed ? 'DArrowRight' : 'DArrowLeft'" /></el-icon>
      </button>
    </aside>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 顶部栏 -->
      <header class="top-header">
        <div class="header-left">
          <div class="page-indicator">
            <div class="indicator-dot" :style="{ background: currentMenu?.color || '#38bdf8' }"></div>
            <span class="page-title">{{ currentTitle }}</span>
          </div>
        </div>
        <div class="header-right">
          <div class="header-pills">
            <div class="status-pill">
              <span class="status-dot"></span>
              <span>系统正常</span>
            </div>
          </div>
          <el-dropdown trigger="click" @command="handleCommand">
            <div class="header-user">
              <el-avatar :size="30" :src="userStore.userInfo?.avatar">
                {{ (userStore.userInfo?.nickname || 'U').charAt(0).toUpperCase() }}
              </el-avatar>
              <span class="header-username">{{ userStore.userInfo?.nickname || userStore.userInfo?.username }}</span>
              <el-icon size="12" color="#64748b"><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">
                  <el-icon><User /></el-icon> 个人中心
                </el-dropdown-item>
                <el-dropdown-item command="logout" divided>
                  <el-icon><SwitchButton /></el-icon> 退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <!-- 页面内容 -->
      <div class="page-body">
        <router-view v-slot="{ Component }">
          <transition name="slide-up" mode="out-in">
            <component :is="Component" :key="$route.path" />
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import DocMindIcon from '@/components/DocMindIcon.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const isCollapsed = ref(false)

interface MenuItem {
  path: string
  label: string
  icon: string
  color: string
  requiresAdmin?: boolean
  badge?: string
}

const menuItems: MenuItem[] = [
  { path: '/chat',      label: '智能问答',   icon: 'ChatDotRound', color: '#38bdf8' },
  { path: '/knowledge', label: '知识库',     icon: 'FolderOpened', color: '#818cf8', requiresAdmin: true },
  { path: '/mcp',       label: 'MCP 控制台', icon: 'Grid',         color: '#34d399', requiresAdmin: true },
  { path: '/dashboard', label: '数据大屏',   icon: 'DataAnalysis', color: '#f59e0b', requiresAdmin: true },
  { path: '/users',     label: '用户管理',   icon: 'UserFilled',   color: '#f87171', requiresAdmin: true },
  { path: '/ai-config', label: 'AI 配置',    icon: 'SetUp',        color: '#a78bfa', requiresAdmin: true },
  { path: '/profile',   label: '个人中心',   icon: 'Setting',      color: '#64748b' }
]

const canAccess = (item: MenuItem) => item.requiresAdmin ? userStore.isAdmin : true
const isActive  = (path: string) => route.path.startsWith(path)

const currentMenu = computed(() => menuItems.find(m => route.path.startsWith(m.path)))
const currentTitle = computed(() => currentMenu.value?.label || 'DocMind')

const handleCommand = async (command: string) => {
  if (command === 'profile') {
    router.push('/profile')
  } else if (command === 'logout') {
    handleLogout()
  }
}

const handleLogout = async () => {
  await ElMessageBox.confirm('确认退出登录？', '提示', { type: 'warning' })
  userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.main-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background:
    linear-gradient(180deg, rgba(255,255,255,0.018), transparent 180px),
    var(--bg-base);
}

/* ─── 侧边栏 ─── */
.sidebar {
  width: var(--sidebar-width);
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  transition: width 0.22s cubic-bezier(0.4,0,0.2,1);
  position: relative;
  flex-shrink: 0;
  border-right: 1px solid var(--border-soft);
}
.sidebar.collapsed { width: 60px; }

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 14px;
  border-bottom: 1px solid var(--border-soft);
  overflow: hidden;
  min-height: var(--header-height);
}
.logo-icon {
  width: 32px;
  height: 32px;
  background: linear-gradient(145deg, #202636 0%, #11151d 100%);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.05);
}
.logo-text {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-strong);
  letter-spacing: 0;
  white-space: nowrap;
}

.sidebar-nav {
  flex: 1;
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  overflow-x: hidden;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  text-decoration: none;
  transition: var(--transition);
  white-space: nowrap;
  overflow: hidden;
  position: relative;
}
.nav-item:hover { background: var(--bg-hover); color: #94a3b8; }
.nav-item.active {
  background: rgba(255, 255, 255, 0.065);
  color: var(--text-strong);
}
.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0; top: 20%; bottom: 20%;
  width: 2px;
  background: currentColor;
  border-radius: 1px;
}
.nav-label { font-size: 13px; font-weight: 560; flex: 1; }
.nav-badge {
  font-size: 10px;
  background: var(--primary-dim);
  color: var(--primary);
  border-radius: 10px;
  padding: 1px 6px;
  font-weight: 600;
}

.sidebar-divider { height: 1px; background: var(--border-soft); margin: 4px 10px; }

.sidebar-user {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 6px 8px 12px;
  padding: 9px 10px;
  border: 1px solid var(--border-soft);
  border-radius: var(--radius);
  background: rgba(255,255,255,0.025);
  overflow: hidden;
}
.sidebar-user.collapsed-user { justify-content: center; }
.user-meta { flex: 1; min-width: 0; }
.user-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-main);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.user-role-tag {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0;
  margin-top: 2px;
}
.user-role-tag.admin { color: #f87171; }
.user-role-tag.user  { color: var(--text-muted); }

.logout-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-faint);
  display: flex;
  align-items: center;
  padding: 4px;
  border-radius: 4px;
  transition: var(--transition);
}
.logout-btn:hover { color: #f87171; background: rgba(248,113,113,0.1); }

.collapse-btn {
  position: absolute;
  bottom: 22px;
  right: -10px;
  width: 20px;
  height: 20px;
  background: var(--bg-raised);
  border: 1px solid var(--border);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-faint);
  transition: var(--transition);
  z-index: 10;
}
.collapse-btn:hover { color: var(--primary); border-color: var(--primary); }

/* ─── 主内容 ─── */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-base);
}

.top-header {
  height: var(--header-height);
  background: rgba(16,18,23,0.86);
  backdrop-filter: blur(14px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  border-bottom: 1px solid var(--border-soft);
  flex-shrink: 0;
}

.header-left { display: flex; align-items: center; }
.page-indicator { display: flex; align-items: center; gap: 9px; }
.indicator-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 0 3px rgba(255,255,255,0.035); }
.page-title { font-size: 14px; font-weight: 650; color: var(--text-strong); }

.header-right { display: flex; align-items: center; gap: 14px; }
.header-pills { display: flex; gap: 8px; }
.status-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(52,211,153,0.08);
  border: 1px solid rgba(70,211,154,0.18);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  color: var(--success);
  font-weight: 500;
}
.status-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--success);
  animation: pulse 2s infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.header-user {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: var(--radius-sm);
  transition: var(--transition);
}
.header-user:hover { background: var(--bg-hover); }
.header-username { font-size: 13px; color: var(--text-muted); font-weight: 500; }

.page-body { flex: 1; overflow: hidden; }

/* 动画 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
