<template>
  <div class="snapshot-manager">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-semibold text-gray-800">快照管理</h3>
      <button 
        @click="openCreateModal"
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
      >
        + 创建快照
      </button>
    </div>

    <div v-if="loading" class="text-center py-8">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
      <p class="mt-2 text-gray-500 text-sm">加载中...</p>
    </div>

    <div v-else-if="store.snapshots.length === 0" class="text-center py-8 bg-gray-50 rounded-lg">
      <svg class="w-12 h-12 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path>
      </svg>
      <p class="text-gray-500">暂无快照</p>
      <p class="text-gray-400 text-sm mt-1">创建快照来保存当前时间线状态</p>
    </div>

    <div v-else class="space-y-3 max-h-96 overflow-y-auto">
      <div 
        v-for="snapshot in store.snapshots" 
        :key="snapshot.id"
        class="bg-white border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
      >
        <div class="flex justify-between items-start">
          <div class="flex-1 min-w-0">
            <h4 class="font-medium text-gray-800 truncate">{{ snapshot.name }}</h4>
            <p v-if="snapshot.description" class="text-sm text-gray-500 mt-1 line-clamp-2">
              {{ snapshot.description }}
            </p>
            <p class="text-xs text-gray-400 mt-2">
              创建于: {{ formatDate(snapshot.created_at) }}
            </p>
          </div>
          
          <div class="flex items-center gap-1 ml-4 flex-shrink-0">
            <button 
              @click="restoreSnapshot(snapshot)"
              class="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
              title="恢复快照"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
              </svg>
            </button>
            <button 
              @click="confirmDelete(snapshot)"
              class="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="删除快照"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showCreateModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showCreateModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-800 mb-4">创建快照</h3>
        
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              名称 <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="newSnapshot.name"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入快照名称"
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              描述
            </label>
            <textarea 
              v-model="newSnapshot.description"
              rows="3"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入快照描述（可选）"
            ></textarea>
          </div>
        </div>
        
        <div class="flex justify-end gap-3 mt-6">
          <button 
            @click="showCreateModal = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="createSnapshot"
            :disabled="!newSnapshot.name.trim() || store.loading"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ store.loading ? '创建中...' : '创建' }}
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showRestoreConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showRestoreConfirm = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-800 mb-4">确认恢复快照</h3>
        
        <p class="text-gray-600 mb-4">
          确定要恢复快照 "<span class="font-medium">{{ snapshotToRestore?.name }}</span>" 吗？
        </p>
        <p class="text-sm text-red-600 mb-6">
          警告：此操作将覆盖当前所有数据，且无法撤销。
        </p>
        
        <div class="flex justify-end gap-3">
          <button 
            @click="showRestoreConfirm = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="executeRestore"
            :disabled="store.loading"
            class="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ store.loading ? '恢复中...' : '确认恢复' }}
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showDeleteConfirm = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-800 mb-4">确认删除</h3>
        
        <p class="text-gray-600 mb-6">
          确定要删除快照 "<span class="font-medium">{{ snapshotToDelete?.name }}</span>" 吗？
        </p>
        
        <div class="flex justify-end gap-3">
          <button 
            @click="showDeleteConfirm = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="executeDelete"
            :disabled="store.loading"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {{ store.loading ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const loading = ref(false)
const showCreateModal = ref(false)
const showRestoreConfirm = ref(false)
const showDeleteConfirm = ref(false)
const snapshotToRestore = ref(null)
const snapshotToDelete = ref(null)

const newSnapshot = ref({
  name: '',
  description: ''
})

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function openCreateModal() {
  newSnapshot.value = {
    name: `快照 ${new Date().toLocaleDateString('zh-CN')}`,
    description: ''
  }
  showCreateModal.value = true
}

async function createSnapshot() {
  if (!newSnapshot.value.name.trim()) return
  
  const success = await store.createSnapshot(
    newSnapshot.value.name,
    newSnapshot.value.description
  )
  
  if (success) {
    showCreateModal.value = false
    loadSnapshots()
  }
}

function restoreSnapshot(snapshot) {
  snapshotToRestore.value = snapshot
  showRestoreConfirm.value = true
}

async function executeRestore() {
  if (!snapshotToRestore.value) return
  
  const success = await store.restoreSnapshot(snapshotToRestore.value.id)
  if (success) {
    showRestoreConfirm.value = false
    snapshotToRestore.value = null
  }
}

function confirmDelete(snapshot) {
  snapshotToDelete.value = snapshot
  showDeleteConfirm.value = true
}

async function executeDelete() {
  if (!snapshotToDelete.value) return
  
  const success = await store.deleteSnapshot(snapshotToDelete.value.id)
  if (success) {
    showDeleteConfirm.value = false
    snapshotToDelete.value = null
  }
}

async function loadSnapshots() {
  loading.value = true
  try {
    await store.fetchSnapshots()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSnapshots()
})
</script>
