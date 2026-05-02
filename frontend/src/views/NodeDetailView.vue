<template>
  <div class="space-y-6">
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
              <h2 class="text-xl font-semibold text-gray-900">{{ store.currentNode.title }}</h2>
              <p class="mt-1 text-sm text-gray-500">{{ formatDate(store.currentNode.date) }}</p>
            </div>
            <div class="flex space-x-2">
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
              @select-branch="handleSelectBranch"
              @add-child="handleAddChildBranch"
              @edit="handleEditBranch"
              @delete="confirmDeleteBranch"
              @select-for-compare="selectBranchForCompare"
            />
          </div>
        </div>
      </div>

      <div class="space-y-6">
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
              v-for="(branch, index) in store.currentBranchPath" 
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

          <div v-if="store.currentBranchPath.length > 0" class="mt-4">
            <button 
              @click="navigateUp"
              class="w-full py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg"
            >
              ↑ 返回上一级
            </button>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow p-6">
          <h3 class="text-lg font-medium text-gray-900 mb-4">当前内容</h3>
          
          <div v-if="store.currentBranchPath.length > 0">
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useTimelineStore } from '../stores/timelineStore'
import NodeFormModal from '../components/NodeFormModal.vue'
import BranchFormModal from '../components/BranchFormModal.vue'
import BranchTree from '../components/BranchTree.vue'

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

const currentPathBranch = computed(() => {
  if (store.currentBranchPath.length > 0) {
    return store.currentBranchPath[store.currentBranchPath.length - 1]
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
  if (store.currentBranchPath.length > 0) {
    store.setBranchPath(store.currentBranchPath.slice(0, -1))
  }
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
    await setupBranchPath()
  }
})
</script>
