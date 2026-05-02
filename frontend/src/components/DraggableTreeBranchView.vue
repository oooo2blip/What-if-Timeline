<template>
  <div
    class="draggable-branch"
    :class="{
      'dragging': store.draggedBranch?.id === branch.id,
      'drag-over': store.dragOverBranch?.id === branch.id && store.draggedBranch?.id !== branch.id,
    }"
    draggable="true"
    @dragstart="handleDragStart"
    @dragend="handleDragEnd"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div class="relative">
      <div 
        v-if="store.dragOverBranch?.id === branch.id && store.draggedBranch?.id !== branch.id && dragPosition === 'before'"
        class="absolute left-0 right-0 top-0 h-0.5 bg-blue-500 z-10"
      >
        <div class="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-blue-500 border-y-[6px] border-y-transparent"></div>
        <div class="absolute left-8 -top-6 bg-blue-500 text-white text-xs px-2 py-0.5 rounded whitespace-nowrap">
          插入到 "{{ branch.title }}" 之前
        </div>
      </div>

      <svg 
        v-for="(line, index) in ancestorLines"
        :key="`line-${index}`"
        class="absolute top-0 bottom-0 w-px pointer-events-none"
        :style="{ left: `${index * 24 + 12}px`"
        :class="line ? 'stroke-gray-300' : 'stroke-transparent'"
      >
        <line 
          x1="0.5" 
          y1="0" 
          x2="0.5" 
          y2="100%" 
          stroke="currentColor" 
          stroke-width="1"
          stroke-dasharray="4,4"
        />
      </svg>

      <div 
        class="relative flex items-start"
        :style="{ paddingLeft: `${ancestorLines.length * 24}px`"
      >
        <svg 
          class="absolute top-4 w-6 h-6 pointer-events-none"
          :style="{ left: `${(ancestorLines.length - 1) * 24 + 12}px` }"
        >
          <line 
            x1="0" 
            y1="12" 
            x2="12" 
            y2="12" 
            :class="isLast ? 'stroke-transparent' : 'stroke-gray-300'"
            stroke-width="1"
            stroke-dasharray="4,4"
          />
          <line 
            x1="12" 
            y1="12" 
            x2="12" 
            y2="24" 
            :class="isLast ? 'stroke-transparent' : 'stroke-gray-300'"
            stroke-width="1"
            stroke-dasharray="4,4"
          />
        </svg>

        <div class="relative flex-1 ml-3">
          <div 
            class="rounded-lg p-3 transition-all border cursor-move"
            :class="[
              isInPath(branch.id) 
                ? 'bg-purple-50 border-purple-200 shadow-sm' 
                : 'bg-white border-gray-200 hover:border-gray-300',
              store.draggedBranch?.id === branch.id ? 'opacity-50' : '',
              store.dragOverBranch?.id === branch.id && dragPosition === 'child' ? 'border-blue-400 bg-blue-50 shadow-md' : '',
              store.dragOverBranch?.id === branch.id && dragPosition !== 'child' && store.draggedBranch?.id !== branch.id ? 'border-blue-300 bg-blue-50' : ''
            ]"
          >
            <div 
              v-if="store.dragOverBranch?.id === branch.id && dragPosition === 'child' && store.draggedBranch?.id !== branch.id"
              class="absolute -top-1 -right-1 bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded z-10"
            >
              作为子节点
            </div>

            <div class="flex justify-between items-start">
              <div class="flex-1 min-w-0">
                <div class="flex items-center space-x-2">
                  <div class="flex-shrink-0 cursor-grab text-gray-400 hover:text-gray-600" title="拖动排序">
                    <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0-.001-4.001A2 2 0 0 0 13 6zm0 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z"/>
                    </svg>
                  </div>
                  <button 
                    v-if="branch.children && branch.children.length > 0"
                    @click="toggleExpand"
                    class="p-1 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0 rounded hover:bg-gray-100"
                  >
                    <svg 
                      :class="{ 'rotate-90': !expanded }"
                      class="w-4 h-4 transition-transform" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </button>
                  <span 
                    v-else
                    class="w-4 flex-shrink-0"
                  ></span>
                  
                  <span 
                    class="font-medium cursor-pointer truncate"
                    :class="isInPath(branch.id) ? 'text-purple-700' : 'text-gray-800 hover:text-purple-600'"
                    @click="handleSelect"
                  >
                    {{ branch.title }}
                  </span>
                  
                  <span 
                    v-if="isInPath(branch.id)"
                    class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-200 text-purple-800 flex-shrink-0"
                  >
                    当前路径
                  </span>
                </div>
                
                <p class="mt-1 text-sm text-gray-600 line-clamp-1 ml-6">
                  {{ branch.content || '暂无描述' }}
                </p>
                
                <div class="mt-2 flex flex-wrap gap-1.5 ml-6">
                  <span 
                    v-for="tag in branch.tags" 
                    :key="tag.id"
                    class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                  >
                    {{ tag.name }}
                  </span>
                  
                  <span 
                    v-if="branch.children && branch.children.length > 0"
                    class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-600"
                  >
                    {{ branch.children.length }} 个子分支
                  </span>
                  
                  <div v-if="hasAnyRating(branch)" class="flex items-center space-x-1">
                    <span 
                      v-if="branch.satisfaction !== null && branch.satisfaction !== undefined"
                      class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                      :class="branch.satisfaction >= 7 ? 'bg-green-100 text-green-800' : branch.satisfaction >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'"
                    >
                      满意度: {{ branch.satisfaction }}
                    </span>
                    <span 
                      v-if="branch.regret !== null && branch.regret !== undefined"
                      class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                      :class="branch.regret >= 7 ? 'bg-red-100 text-red-800' : branch.regret >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
                    >
                      后悔度: {{ branch.regret }}
                    </span>
                    <span 
                      v-if="branch.difficulty !== null && branch.difficulty !== undefined"
                      class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                      :class="branch.difficulty >= 7 ? 'bg-orange-100 text-orange-800' : branch.difficulty >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
                    >
                      难度: {{ branch.difficulty }}
                    </span>
                  </div>
                </div>
              </div>
              
              <div class="flex items-center space-x-0.5 ml-2 flex-shrink-0">
                <button 
                  @click="$emit('open-rating-modal', branch)"
                  class="p-1.5 text-gray-400 hover:text-yellow-600 transition-colors rounded"
                  title="评分"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path>
                  </svg>
                </button>
                <button 
                  @click="$emit('toggle-branch-in-path', branch)"
                  class="p-1.5 transition-colors rounded"
                  :class="isInPath(branch.id) ? 'text-purple-600 bg-purple-50' : 'text-gray-400 hover:text-purple-600 hover:bg-purple-50'"
                  title="添加到当前路径"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                  </svg>
                </button>
                <button 
                  @click="$emit('add-child', branch)"
                  class="p-1.5 text-gray-400 hover:text-green-600 transition-colors rounded hover:bg-green-50"
                  title="添加子分支"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                  </svg>
                </button>
                <button 
                  @click="$emit('edit', branch)"
                  class="p-1.5 text-gray-400 hover:text-blue-600 transition-colors rounded hover:bg-blue-50"
                  title="编辑"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                  </svg>
                </button>
                <button 
                  @click="$emit('delete', branch)"
                  class="p-1.5 text-gray-400 hover:text-red-600 transition-colors rounded hover:bg-red-50"
                  title="删除"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                  </svg>
                </button>
                <button 
                  @click="$emit('select-for-compare', branch)"
                  class="p-1.5 text-gray-400 hover:text-orange-600 transition-colors rounded hover:bg-orange-50"
                  title="选择对比"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path>
                  </svg>
                </button>
              </div>
            </div>
          </div>
          
          <div 
            v-if="store.dragOverBranch?.id === branch.id && dragPosition === 'after' && store.draggedBranch?.id !== branch.id"
            class="h-0.5 bg-blue-500 rounded mx-2 mt-1 relative"
          >
            <div class="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-blue-500 border-y-[6px] border-y-transparent"></div>
            <div class="absolute left-8 -bottom-6 bg-blue-500 text-white text-xs px-2 py-0.5 rounded whitespace-nowrap">
              插入到 "{{ branch.title }}" 之后
            </div>
          </div>

          <div 
            v-if="store.dragOverBranch?.id === branch.id && dragPosition === 'child' && store.draggedBranch?.id !== branch.id"
            class="ml-6 mt-2 border-2 border-dashed border-blue-300 rounded-lg p-3 bg-blue-50 text-center"
          >
            <div class="text-sm text-blue-600">
              <svg class="w-5 h-5 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
              释放鼠标添加为 "{{ branch.title }}" 的子分支
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div 
      v-if="branch.children && branch.children.length > 0 && expanded"
      class="mt-1"
    >
      <DraggableTreeBranchView
        v-for="(child, index) in branch.children"
        :key="child.id"
        :branch="child"
        :level="level + 1"
        :is-last="index === branch.children.length - 1"
        :ancestor-lines="childAncestorLines"
        :current-path="currentPath"
        :current-path-branches="currentPathBranches"
        @select-branch="(b, pid) => $emit('select-branch', b, pid || branch.id)"
        @add-child="$emit('add-child', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
        @select-for-compare="$emit('select-for-compare', $event)"
        @open-rating-modal="$emit('open-rating-modal', $event)"
        @toggle-branch-in-path="$emit('toggle-branch-in-path', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const props = defineProps({
  branch: {
    type: Object,
    required: true
  },
  level: {
    type: Number,
    default: 0
  },
  isLast: {
    type: Boolean,
    default: false
  },
  ancestorLines: {
    type: Array,
    default: () => []
  },
  currentPath: {
    type: Array,
    default: () => []
  },
  currentPathBranches: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'select-branch',
  'add-child',
  'edit',
  'delete',
  'select-for-compare',
  'open-rating-modal',
  'toggle-branch-in-path',
  'drag-success',
  'drag-failed'
])

const expanded = computed(() => !store.isBranchCollapsed(props.branch.id))
const dragPosition = ref(null)

const childAncestorLines = computed(() => {
  return [...props.ancestorLines, !props.isLast]
})

function isInPath(branchId) {
  return props.currentPath.some(p => p.id === branchId) || 
         props.currentPathBranches.some(p => p.id === branchId)
}

function hasAnyRating(branch) {
  return (branch.satisfaction !== null && branch.satisfaction !== undefined) ||
         (branch.regret !== null && branch.regret !== undefined) ||
         (branch.difficulty !== null && branch.difficulty !== undefined)
}

function toggleExpand() {
  store.toggleCollapseBranch(props.branch.id)
}

function handleSelect() {
  emit('select-branch', props.branch)
}

function handleDragStart(event) {
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', JSON.stringify({
    id: props.branch.id,
    parent_branch_id: props.branch.parent_branch_id,
    node_id: props.branch.node_id
  }))
  store.setDraggedBranch(props.branch)
}

function handleDragEnd() {
  store.clearDragState()
  dragPosition.value = null
}

function handleDragOver(event) {
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  
  const draggedData = event.dataTransfer.getData('text/plain')
  if (draggedData) {
    try {
      const data = JSON.parse(draggedData)
      if (data.id === props.branch.id) {
        return
      }
    } catch (e) {}
  }
  
  const rect = event.currentTarget.getBoundingClientRect()
  const y = event.clientY - rect.top
  const height = rect.height
  
  if (height < 60) {
    if (y < height * 0.33) {
      dragPosition.value = 'before'
    } else if (y > height * 0.67) {
      dragPosition.value = 'after'
    } else {
      dragPosition.value = 'child'
    }
  } else {
    if (props.branch.children && props.branch.children.length > 0) {
      if (y > height * 0.7) {
        dragPosition.value = 'child'
      } else if (y < height * 0.3) {
        dragPosition.value = 'before'
      } else {
        dragPosition.value = 'after'
      }
    } else {
      if (y < height * 0.5) {
        dragPosition.value = 'before'
      } else {
        dragPosition.value = 'after'
      }
    }
  }
  
  store.setDragOverBranch(props.branch)
}

function handleDragLeave() {
  if (store.dragOverBranch?.id === props.branch.id) {
    store.setDragOverBranch(null)
    dragPosition.value = null
  }
}

async function handleDrop(event) {
  event.preventDefault()
  
  try {
    const data = JSON.parse(event.dataTransfer.getData('text/plain'))
    const draggedBranchId = data.id
    const draggedNodeId = data.node_id
    const draggedParentId = data.parent_branch_id
    const targetNodeId = props.branch.node_id
    
    if (draggedBranchId === props.branch.id) {
      store.clearDragState()
      dragPosition.value = null
      return
    }
    
    if (dragPosition.value === 'before') {
      const siblings = getSiblings(props.branch.parent_branch_id, targetNodeId)
      const targetIndex = siblings.findIndex(b => b.id === props.branch.id)
      
      const isMovingToDifferentParent = draggedParentId !== props.branch.parent_branch_id
      const isMovingToDifferentNode = draggedNodeId !== targetNodeId
      
      if (isMovingToDifferentNode) {
        await store.reorderBranch(draggedBranchId, targetIndex, props.branch.parent_branch_id, targetNodeId)
      } else if (isMovingToDifferentParent) {
        await store.reorderBranch(draggedBranchId, targetIndex, props.branch.parent_branch_id)
      } else {
        await store.reorderBranch(draggedBranchId, targetIndex, undefined)
      }
      
    } else if (dragPosition.value === 'after') {
      const siblings = getSiblings(props.branch.parent_branch_id, targetNodeId)
      const targetIndex = siblings.findIndex(b => b.id === props.branch.id)
      
      const isMovingToDifferentParent = draggedParentId !== props.branch.parent_branch_id
      const isMovingToDifferentNode = draggedNodeId !== targetNodeId
      
      if (isMovingToDifferentNode) {
        await store.reorderBranch(draggedBranchId, targetIndex + 1, props.branch.parent_branch_id, targetNodeId)
      } else if (isMovingToDifferentParent) {
        await store.reorderBranch(draggedBranchId, targetIndex + 1, props.branch.parent_branch_id)
      } else {
        await store.reorderBranch(draggedBranchId, targetIndex + 1, undefined)
      }
      
    } else if (dragPosition.value === 'child') {
      const isMovingToDifferentNode = draggedNodeId !== targetNodeId
      
      if (isMovingToDifferentNode) {
        await store.reorderBranch(draggedBranchId, 0, props.branch.id, targetNodeId)
      } else {
        await store.reorderBranch(draggedBranchId, 0, props.branch.id)
      }
    }
    
    emit('select-branch', null)
    
    const positionLabel = {
      'before': '之前',
      'after': '之后',
      'child': '作为子分支'
    }
    
    console.log(`拖拽成功: 移动到 "${props.branch.title}" ${positionLabel[dragPosition.value] || ''}`)
    
  } catch (err) {
    console.error('拖拽失败:', err)
    store.error = err.response?.data?.error || '拖拽失败'
    emit('drag-failed', err)
  } finally {
    store.clearDragState()
    dragPosition.value = null
  }
}

function getSiblings(parentId, nodeId) {
  const node = store.nodes.find(n => n.id === nodeId)
  if (!node) return []
  
  if (parentId === null) {
    return node.branches || []
  }
  
  function findParent(branches) {
    for (const b of branches) {
      if (b.id === parentId) return b
      if (b.children) {
        const found = findParent(b.children)
        if (found) return found
      }
    }
    return null
  }
  
  const parent = findParent(node.branches || [])
  return parent?.children || []
}

watch(() => props.currentPath, (newPath) => {
  const branchInPath = newPath.some(p => p.id === props.branch.id)
  if (branchInPath && props.branch.children && props.branch.children.length > 0) {
    const childInPath = props.branch.children.some(child => 
      newPath.some(p => p.id === child.id)
    )
    if (childInPath) {
      expanded.value = true
    }
  }
}, { immediate: true, deep: true })
</script>

<style scoped>
.dragging {
  opacity: 0.5;
}

.drag-over {
  border-color: #3B82F6 !important;
  background-color: #EFF6FF !important;
}

.draggable-branch {
  position: relative;
}
</style>
