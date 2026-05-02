<template>
  <div class="bg-white rounded-lg shadow p-4">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-semibold text-gray-900">路径管理</h3>
      <button 
        @click="showCreateModal = true"
        class="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors"
      >
        + 创建路径
      </button>
    </div>

    <div v-if="store.paths.length === 0" class="text-center py-8 text-gray-500">
      <p>暂无路径</p>
      <p class="text-sm mt-1">点击"创建路径"开始创建您的第一条人生路径</p>
    </div>

    <div v-else class="space-y-2">
      <div 
        v-for="path in store.paths" 
        :key="path.id"
        class="flex items-center justify-between p-3 rounded-lg border transition-colors"
        :class="store.currentPath?.id === path.id 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'"
      >
        <div class="flex-1 min-w-0">
          <div class="flex items-center space-x-2">
            <span 
              class="font-medium cursor-pointer"
              :class="store.currentPath?.id === path.id ? 'text-blue-700' : 'text-gray-800 hover:text-blue-600'"
              @click="selectPath(path)"
            >
              {{ path.name }}
            </span>
            <span 
              v-if="store.currentPath?.id === path.id"
              class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-200 text-blue-800"
            >
              当前
            </span>
          </div>
          <p class="text-sm text-gray-500 truncate">{{ path.description || '暂无描述' }}</p>
          <div class="flex items-center space-x-3 mt-1 text-xs text-gray-400">
            <span>{{ path.branches?.length || 0 }} 个分支</span>
            <span>{{ formatDate(path.created_at) }}</span>
          </div>
        </div>

        <div class="flex items-center space-x-1 ml-4">
          <button 
            @click="editPath(path)"
            class="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
            title="编辑"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
            </svg>
          </button>
          <button 
            @click="toggleCompare(path)"
            class="p-1.5 transition-colors"
            :class="isInCompare(path) ? 'text-orange-600' : 'text-gray-400 hover:text-orange-600'"
            title="选择对比"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path>
            </svg>
          </button>
          <button 
            @click="confirmDeletePath(path)"
            class="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
            title="删除"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="store.comparePaths.length === 2" class="mt-4 p-3 bg-orange-50 rounded-lg border border-orange-200">
      <div class="flex items-center justify-between">
        <div class="text-sm text-orange-800">
          已选择 2 条路径进行对比:
          <span class="font-medium ml-1">{{ store.comparePaths[0].name }}</span>
          <span class="mx-1">vs</span>
          <span class="font-medium">{{ store.comparePaths[1].name }}</span>
        </div>
        <div class="flex items-center space-x-2">
          <button 
            @click="goToCompare"
            class="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1 rounded text-sm font-medium transition-colors"
          >
            开始对比
          </button>
          <button 
            @click="store.clearComparePaths()"
            class="text-orange-600 hover:text-orange-700 text-sm transition-colors"
          >
            清除
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showCreateModal || showEditModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="closeModal"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">
          {{ showEditModal ? '编辑路径' : '创建路径' }}
        </h3>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">路径名称</label>
            <input 
              v-model="formData.name"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入路径名称"
            >
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">描述（可选）</label>
            <textarea 
              v-model="formData.description"
              rows="3"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入路径描述"
            ></textarea>
          </div>
        </div>

        <div class="flex justify-end space-x-3 mt-6">
          <button 
            @click="closeModal"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="handleSavePath"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            保存
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showDeleteConfirm = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">确认删除</h3>
        <p class="text-gray-600 mb-6">确定要删除路径 "{{ pathToDelete?.name }}" 吗？此操作不可撤销。</p>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showDeleteConfirm = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="handleDeletePath"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()
const router = useRouter()

const showCreateModal = ref(false)
const showEditModal = ref(false)
const showDeleteConfirm = ref(false)
const pathToDelete = ref(null)
const editingPath = ref(null)

const formData = ref({
  name: '',
  description: ''
})

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

function selectPath(path) {
  store.setCurrentPath(path)
  store.setViewMode('path')
}

function editPath(path) {
  editingPath.value = path
  formData.value = {
    name: path.name,
    description: path.description || ''
  }
  showEditModal.value = true
}

function toggleCompare(path) {
  store.toggleComparePath(path)
}

function isInCompare(path) {
  return store.comparePaths.some(p => p.id === path.id)
}

function confirmDeletePath(path) {
  pathToDelete.value = path
  showDeleteConfirm.value = true
}

function closeModal() {
  showCreateModal.value = false
  showEditModal.value = false
  editingPath.value = null
  formData.value = { name: '', description: '' }
}

async function handleSavePath() {
  if (!formData.value.name.trim()) {
    return
  }

  if (showEditModal.value && editingPath.value) {
    await store.updatePath(editingPath.value.id, {
      name: formData.value.name,
      description: formData.value.description
    })
  } else {
    await store.createPath({
      name: formData.value.name,
      description: formData.value.description,
      branchIds: []
    })
  }

  closeModal()
}

async function handleDeletePath() {
  if (pathToDelete.value) {
    await store.deletePath(pathToDelete.value.id)
    showDeleteConfirm.value = false
    pathToDelete.value = null
  }
}

function goToCompare() {
  if (store.comparePaths.length === 2) {
    router.push(`/compare/${store.comparePaths[0].id}/${store.comparePaths[1].id}`)
  }
}

onMounted(() => {
  store.fetchPaths()
})
</script>
