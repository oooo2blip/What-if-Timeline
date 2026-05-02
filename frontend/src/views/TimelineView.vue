<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold text-gray-900">时间线</h1>
      <button 
        @click="showCreateModal = true"
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
      >
        + 添加节点
      </button>
    </div>

    <div v-if="store.loading" class="text-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      <p class="mt-4 text-gray-600">加载中...</p>
    </div>

    <div v-else-if="store.sortedNodes.length === 0" class="text-center py-12 bg-white rounded-lg shadow">
      <p class="text-gray-500 text-lg">暂无时间线节点</p>
      <p class="text-gray-400 mt-2">点击"添加节点"创建第一个时间线节点</p>
    </div>

    <div v-else class="relative">
      <div class="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200"></div>
      
      <div v-for="node in store.sortedNodes" :key="node.id" class="relative pl-20 mb-8">
        <div class="absolute left-6 w-5 h-5 bg-blue-500 rounded-full border-4 border-white shadow"></div>
        
        <div class="bg-white rounded-lg shadow hover:shadow-md transition-shadow">
          <div class="p-5">
            <div class="flex justify-between items-start">
              <div class="flex-1">
                <div class="flex items-center space-x-3">
                  <router-link 
                    :to="`/node/${node.id}`"
                    class="text-lg font-semibold text-gray-900 hover:text-blue-600"
                  >
                    {{ node.title }}
                  </router-link>
                  <span class="text-sm text-gray-500">{{ formatDate(node.date) }}</span>
                </div>
                
                <p class="mt-2 text-gray-600 line-clamp-2">{{ node.content || '暂无描述' }}</p>
                
                <div class="mt-3 flex flex-wrap gap-2">
                  <span 
                    v-for="tag in node.tags" 
                    :key="tag.id"
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {{ tag.name }}
                  </span>
                  <span 
                    v-if="node.branches && node.branches.length > 0"
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                  >
                    {{ countTotalBranches(node.branches) }} 个分支
                  </span>
                </div>
              </div>
              
              <div class="flex space-x-2 ml-4">
                <button 
                  @click="editNode(node)"
                  class="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                  title="编辑"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                  </svg>
                </button>
                <button 
                  @click="confirmDeleteNode(node)"
                  class="p-2 text-gray-400 hover:text-red-600 transition-colors"
                  title="删除"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <NodeFormModal 
      v-model:show="showCreateModal"
      :mode="formMode"
      :node="editingNode"
      @save="handleSaveNode"
      @close="showCreateModal = false; editingNode = null"
    />

    <div 
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showDeleteConfirm = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">确认删除</h3>
        <p class="text-gray-600 mb-6">确定要删除节点 "{{ nodeToDelete?.title }}" 及其所有分支吗？此操作不可撤销。</p>
        <div class="flex justify-end space-x-3">
          <button 
            @click="showDeleteConfirm = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="handleDeleteNode"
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
import { useTimelineStore } from '../stores/timelineStore'
import NodeFormModal from '../components/NodeFormModal.vue'

const store = useTimelineStore()
const showCreateModal = ref(false)
const formMode = ref('create')
const editingNode = ref(null)
const showDeleteConfirm = ref(false)
const nodeToDelete = ref(null)

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}

function countTotalBranches(branches) {
  let count = branches.length
  for (const branch of branches) {
    if (branch.children) {
      count += countTotalBranches(branch.children)
    }
  }
  return count
}

function editNode(node) {
  editingNode.value = { ...node }
  formMode.value = 'edit'
  showCreateModal.value = true
}

function confirmDeleteNode(node) {
  nodeToDelete.value = node
  showDeleteConfirm.value = true
}

async function handleSaveNode(data) {
  if (formMode.value === 'create') {
    await store.createNode(data)
  } else {
    await store.updateNode(editingNode.value.id, data)
  }
  showCreateModal.value = false
  editingNode.value = null
}

async function handleDeleteNode() {
  if (nodeToDelete.value) {
    await store.deleteNode(nodeToDelete.value.id)
    showDeleteConfirm.value = false
    nodeToDelete.value = null
  }
}

onMounted(() => {
  store.fetchNodes()
})
</script>
