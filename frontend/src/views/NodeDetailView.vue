<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-4">
        <button 
          @click="$router.back()"
          class="p-2 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
          </svg>
        </button>
        <h1 class="text-2xl font-bold text-gray-900">节点详情</h1>
      </div>
      <ViewModeSwitch />
    </div>

    <div v-if="store.loading" class="text-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      <p class="mt-4 text-gray-600">加载中...</p>
    </div>

    <div v-else-if="!store.currentNode" class="text-center py-12 bg-white rounded-lg shadow">
      <p class="text-gray-500 text-lg">节点不存在或已被删除</p>
      <router-link to="/" class="mt-4 inline-block text-blue-600 hover:text-blue-700">
        返回时间线
      </router-link>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 space-y-6">
        <div class="bg-white rounded-lg shadow p-6">
          <div class="flex justify-between items-start">
            <div>
              <div class="flex items-center space-x-2">
                <h2 class="text-xl font-semibold text-gray-900">{{ store.currentNode.title }}</h2>
                <button 
                  v-if="store.currentNode.is_key_node"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800"
                  title="关键节点"
                >
                  <svg class="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path>
                  </svg>
                  关键节点
                </button>
              </div>
              <p class="mt-1 text-sm text-gray-500">{{ formatDate(store.currentNode.date) }}</p>
            </div>
            <div class="flex space-x-2">
              <button 
                @click="toggleKeyNode"
                class="p-2 transition-colors"
                :class="store.currentNode.is_key_node ? 'text-yellow-600' : 'text-gray-400 hover:text-yellow-600'"
                :title="store.currentNode.is_key_node ? '取消关键节点标记' : '标记为关键节点'"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path>
                </svg>
              </button>
              <button 
                @click="editCurrentNode"
                class="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                title="编辑节点"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                </svg>
              </button>
              <button 
                @click="selectNodeForCompare(store.currentNode)"
                class="p-2 text-gray-400 hover:text-orange-600 transition-colors"
                title="选择对比"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path>
                </svg>
              </button>
            </div>
          </div>
          
          <div class="mt-4">
            <p class="text-gray-700 whitespace-pre-wrap">{{ store.currentNode.content || '暂无内容' }}</p>
          </div>
          
          <div class="mt-4 flex flex-wrap gap-2">
            <span 
              v-for="tag in store.currentNode.tags" 
              :key="tag.id"
              class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
            >
              {{ tag.name }}
            </span>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow p-6">
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-lg font-medium text-gray-900">分支</h3>
            <button 
              @click="showAddBranchModal = true; editingBranch = null; parentBranchId = null"
              class="text-sm text-purple-600 hover:text-purple-700 font-medium"
            >
              + 添加分支
            </button>
          </div>

          <div v-if="!store.currentNode.branches || store.currentNode.branches.length === 0" class="text-center py-8">
            <p class="text-gray-500">暂无分支</p>
            <p class="text-gray-400 text-sm mt-1">点击"添加分支"创建第一个反事实分支</p>
          </div>

          <div v-else>
            <BranchTree 
              :branches="store.currentNode.branches"
              :current-path="store.currentBranchPath"
              :view-mode="store.viewMode"
              :current-path-branches="store.currentPath?.branches || []"
              @select-branch="handleSelectBranch"
              @add-child="handleAddChildBranch"
              @edit="handleEditBranch"
              @delete="confirmDeleteBranch"
              @select-for-compare="selectBranchForCompare"
              @open-rating-modal="openRatingModal"
              @toggle-branch-in-path="toggleBranchInPath"
            />
          </div>
        </div>
      </div>

      <div class="space-y-6">
        <PathManager />

        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">当前路径</h3>
          
          <div class="space-y-2">
            <div 
              class="p-3 rounded-lg bg-blue-50 border border-blue-200"
              :class="{ 'ring-2 ring-blue-500': store.currentBranchPath.length === 0 }"
            >
              <div class="flex items-center space-x-2">
                <span class="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span class="font-medium text-blue-800">{{ store.currentNode.title }}</span>
              </div>
              <p class="text-xs text-blue-600 mt-1">主线</p>
            </div>

            <div 
              v-for="(branch, index) in displayCurrentPath" 
              :key="branch.id"
              class="p-3 rounded-lg bg-purple-50 border border-purple-200"
            >
              <div class="flex items-center space-x-2">
                <span class="text-gray-400 text-xs">└─</span>
                <span class="w-2 h-2 bg-purple-500 rounded-full"></span>
                <span class="font-medium text-purple-800">{{ branch.title }}</span>
              </div>
              <p class="text-xs text-purple-600 mt-1">第 {{ index + 1 }} 层分支</p>
            </div>
          </div>

          <div v-if="displayCurrentPath.length > 0" class="mt-4 flex space-x-2">
            <button 
              @click="navigateUp"
              class="flex-1 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg"
            >
              ↑ 返回上一级
            </button>
            <button 
              v-if="store.currentBranchPath.length > 0 && !isCurrentPathSaved"
              @click="saveCurrentPath"
              class="flex-1 py-2 text-sm text-purple-600 hover:text-purple-700 border border-purple-300 rounded-lg"
            >
              保存为路径
            </button>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">当前内容</h3>
          
          <div v-if="displayCurrentPath.length > 0">
            <h4 class="font-medium text-purple-800">{{ currentPathBranch?.title }}</h4>
            <div class="mt-2 flex flex-wrap gap-2">
              <span 
                v-for="tag in currentPathBranch?.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
              >
                {{ tag.name }}
              </span>
            </div>
            
            <div v-if="hasAnyRating(currentPathBranch)" class="mt-3 flex flex-wrap gap-2">
              <span 
                v-if="currentPathBranch?.satisfaction !== null && currentPathBranch?.satisfaction !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="currentPathBranch.satisfaction >= 7 ? 'bg-green-100 text-green-800' : currentPathBranch.satisfaction >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'"
              >
                满意度: {{ currentPathBranch.satisfaction }}
              </span>
              <span 
                v-if="currentPathBranch?.regret !== null && currentPathBranch?.regret !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="currentPathBranch.regret >= 7 ? 'bg-red-100 text-red-800' : currentPathBranch.regret >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
              >
                后悔度: {{ currentPathBranch.regret }}
              </span>
              <span 
                v-if="currentPathBranch?.difficulty !== null && currentPathBranch?.difficulty !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="currentPathBranch.difficulty >= 7 ? 'bg-orange-100 text-orange-800' : currentPathBranch.difficulty >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
              >
                难度: {{ currentPathBranch.difficulty }}
              </span>
            </div>
            
            <p class="mt-3 text-gray-700 whitespace-pre-wrap">{{ currentPathBranch?.content || '暂无内容' }}</p>
          </div>
          
          <div v-else>
            <h4 class="font-medium text-blue-800">{{ store.currentNode.title }}</h4>
            <div class="mt-2 flex flex-wrap gap-2">
              <span 
                v-for="tag in store.currentNode.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {{ tag.name }}
              </span>
            </div>
            <p class="mt-3 text-gray-700 whitespace-pre-wrap">{{ store.currentNode.content || '暂无内容' }}</p>
          </div>
        </div>
      </div>
    </div>

    <NodeFormModal 
      v-model:show="showEditNodeModal"
      mode="edit"
      :node="store.currentNode"
      @save="handleSaveNode"
      @close="showEditNodeModal = false"
    />

    <BranchFormModal 
      v-model:show="showAddBranchModal"
      :mode="editingBranch ? 'edit' : 'create'"
      :branch="editingBranch"
      @save="handleSaveBranch"
      @close="showAddBranchModal = false; editingBranch = null; parentBranchId = null"
    />

    <div 
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showDeleteConfirm = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">确认删除</h3>
        <p class="text-gray-600 mb-6">确定要删除分支 "{{ branchToDelete?.title }}" 及其所有子分支吗？此操作不可撤销。</p>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showDeleteConfirm = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="handleDeleteBranch"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            删除
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showSavePathModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showSavePathModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">保存为路径</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">路径名称</label>
            <input 
              v-model="newPathName"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入路径名称"
            >
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">描述（可选）</label>
            <textarea 
              v-model="newPathDescription"
              rows="2"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入路径描述"
            ></textarea>
          </div>
        </div>
        <div class="flex justify-end space-x-3 mt-6">
          <button 
            @click="showSavePathModal = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="handleSavePath"
            :disabled="!newPathName.trim()"
            class="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useTimelineStore } from '../stores/timelineStore'
import NodeFormModal from '../components/NodeFormModal.vue'
import BranchFormModal from '../components/BranchFormModal.vue'
import BranchTree from '../components/BranchTree.vue'
import PathManager from '../components/PathManager.vue'
import ViewModeSwitch from '../components/ViewModeSwitch.vue'

const route = useRoute()
const store = useTimelineStore()

const props = defineProps({
  branchIds: {
    type: Array,
    default: () => []
  }
})

const showEditNodeModal = ref(false)
const showAddBranchModal = ref(false)
const editingBranch = ref(null)
const parentBranchId = ref(null)
const showDeleteConfirm = ref(false)
const branchToDelete = ref(null)
const showSavePathModal = ref(false)
const newPathName = ref('')
const newPathDescription = ref('')

const displayCurrentPath = computed(() => {
  if (store.viewMode === 'path' && store.currentPath?.branches?.length > 0) {
    return store.currentPath.branches
  }
  return store.currentBranchPath
})

const isCurrentPathSaved = computed(() => {
  if (store.currentBranchPath.length === 0) return false
  const currentBranchIds = store.currentBranchPath.map(b => b.id).join(',')
  return store.paths.some(p => {
    const pathBranchIds = (p.branches || []).map(b => b.id).join(',')
    return pathBranchIds === currentBranchIds
  })
})

const currentPathBranch = computed(() => {
  if (displayCurrentPath.value.length > 0) {
    return displayCurrentPath.value[displayCurrentPath.value.length - 1]
  }
  return null
})

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}

function editCurrentNode() {
  showEditNodeModal.value = true
}

async function toggleKeyNode() {
  if (store.currentNode) {
    await store.markAsKeyNode(store.currentNode.id, !store.currentNode.is_key_node)
  }
}

async function handleSaveNode(data) {
  await store.updateNode(store.currentNode.id, data)
  showEditNodeModal.value = false
}

function handleSelectBranch({ branch, parentId }) {
  let newPath = []
  
  if (parentId) {
    const parentIndex = store.currentBranchPath.findIndex(p => p.id === parentId)
    if (parentIndex > -1) {
      newPath = [...store.currentBranchPath.slice(0, parentIndex + 1), branch]
    } else {
      newPath = [branch]
    }
  } else {
    newPath = [branch]
  }
  
  store.setBranchPath(newPath)
}

function handleAddChildBranch(branch) {
  editingBranch.value = null
  parentBranchId.value = branch.id
  showAddBranchModal.value = true
}

function handleEditBranch(branch) {
  editingBranch.value = branch
  parentBranchId.value = branch.parent_branch_id
  showAddBranchModal.value = true
}

function confirmDeleteBranch(branch) {
  branchToDelete.value = branch
  showDeleteConfirm.value = true
}

function openRatingModal(branch) {
  branchToDelete.value = branch
}

function toggleBranchInPath(branch) {
  const index = store.currentBranchPath.findIndex(b => b.id === branch.id)
  if (index > -1) {
    store.setBranchPath(store.currentBranchPath.slice(0, index))
  } else {
    store.setBranchPath([...store.currentBranchPath, branch])
  }
}

async function handleSaveBranch(data) {
  if (editingBranch.value) {
    await store.updateBranch(editingBranch.value.id, data)
  } else {
    const branchData = {
      ...data,
      parentBranchId: parentBranchId.value || null
    }
    await store.createBranch(store.currentNode.id, branchData)
  }
  showAddBranchModal.value = false
  editingBranch.value = null
  parentBranchId.value = null
}

async function handleDeleteBranch() {
  if (branchToDelete.value) {
    await store.deleteBranch(branchToDelete.value.id)
    const pathIndex = store.currentBranchPath.findIndex(p => p.id === branchToDelete.value.id)
    if (pathIndex > -1) {
      store.setBranchPath(store.currentBranchPath.slice(0, pathIndex))
    }
    showDeleteConfirm.value = false
    branchToDelete.value = null
  }
}

function navigateUp() {
  if (displayCurrentPath.value.length > 0) {
    if (store.viewMode === 'path' && store.currentPath) {
      store.setCurrentPath(null)
      store.setViewMode('timeline')
    } else {
      store.setBranchPath(store.currentBranchPath.slice(0, -1))
    }
  }
}

function saveCurrentPath() {
  newPathName.value = ''
  newPathDescription.value = ''
  showSavePathModal.value = true
}

async function handleSavePath() {
  if (!newPathName.value.trim()) return
  
  const branchIds = store.currentBranchPath.map(b => b.id)
  await store.createPath({
    name: newPathName.value.trim(),
    description: newPathDescription.value.trim() || null,
    branchIds
  })
  
  showSavePathModal.value = false
  newPathName.value = ''
  newPathDescription.value = ''
}

function selectNodeForCompare(node) {
  const query = {
    leftType: 'node',
    leftId: node.id
  }
  window.open(`/compare?${new URLSearchParams(query).toString()}`, '_blank')
}

function selectBranchForCompare(branch) {
  const query = {
    leftType: 'branch',
    leftId: branch.id
  }
  window.open(`/compare?${new URLSearchParams(query).toString()}`, '_blank')
}

function hasAnyRating(branch) {
  if (!branch) return false
  return (branch.satisfaction !== null && branch.satisfaction !== undefined) ||
         (branch.regret !== null && branch.regret !== undefined) ||
         (branch.difficulty !== null && branch.difficulty !== undefined)
}

function buildBranchPathFromIds(branches, branchIds, currentPath = []) {
  for (const branch of branches) {
    const idIndex = branchIds.indexOf(branch.id)
    if (idIndex > -1) {
      const newPath = [...currentPath, branch]
      if (idIndex === branchIds.length - 1) {
        return newPath
      }
      if (branch.children && branch.children.length > 0) {
        const found = buildBranchPathFromIds(branch.children, branchIds, newPath)
        if (found) {
          return found
        }
      }
    }
    if (branch.children && branch.children.length > 0) {
      const found = buildBranchPathFromIds(branch.children, branchIds, currentPath)
      if (found) {
        return found
      }
    }
  }
  return null
}

async function setupBranchPath() {
  if (props.branchIds && props.branchIds.length > 0 && store.currentNode) {
    await nextTick()
    if (store.currentNode.branches) {
      const path = buildBranchPathFromIds(store.currentNode.branches, props.branchIds)
      if (path && path.length > 0) {
        store.setBranchPath(path)
      }
    }
  }
}

watch(() => route.params.id, async (newId) => {
  if (newId) {
    store.clearCurrentNode()
    await store.fetchNodeById(newId)
    await store.fetchPaths()
    await setupBranchPath()
  }
}, { immediate: true })

watch(() => props.branchIds, async (newBranchIds) => {
  if (newBranchIds && newBranchIds.length > 0 && store.currentNode) {
    await setupBranchPath()
  }
}, { immediate: true, deep: true })

onMounted(async () => {
  if (route.params.id) {
    if (!store.currentNode || store.currentNode.id !== route.params.id) {
      await store.fetchNodeById(route.params.id)
    }
    await store.fetchPaths()
    await setupBranchPath()
  }
})
</script>
