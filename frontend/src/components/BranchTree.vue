<template>
  <div class="space-y-3">
    <div 
      v-for="branch in branches" 
      :key="branch.id"
      class="relative"
    >
      <div class="absolute left-3 top-0 bottom-0 w-0.5 bg-purple-200"></div>
      
      <div 
        class="relative pl-8"
        :class="{ 'bg-purple-50 rounded-lg p-3 -ml-8': isInPath(branch.id) }"
      >
        <div class="absolute left-1.5 top-2 w-3.5 h-3.5 bg-purple-400 rounded-full border-2 border-white"></div>
        
        <div class="flex justify-between items-start">
          <div class="flex-1">
            <div class="flex items-center space-x-2">
              <button 
                @click="toggleExpand(branch.id)"
                class="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                v-if="branch.children && branch.children.length > 0"
              >
                <svg 
                  :class="{ 'rotate-90': expandedBranches.includes(branch.id) }"
                  class="w-4 h-4 transition-transform"
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                </svg>
              </button>
              <span 
                v-else
                class="w-4"
              ></span>
              
              <span 
                class="font-medium cursor-pointer"
                :class="isInPath(branch.id) ? 'text-purple-700' : 'text-gray-800 hover:text-purple-600'"
                @click="selectBranch(branch)"
              >
                {{ branch.title }}
              </span>
              
              <span 
                v-if="isInPath(branch.id)"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-200 text-purple-800"
              >
                当前路径
              </span>
            </div>
            
            <p class="mt-1 text-sm text-gray-600 ml-6">{{ branch.content || '暂无描述' }}</p>
            
            <div class="mt-2 flex flex-wrap gap-2 ml-6">
              <span 
                v-for="tag in branch.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
              >
                {{ tag.name }}
              </span>
              <span 
                v-if="branch.children && branch.children.length > 0"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600"
              >
                {{ countTotalBranches(branch.children) }} 个子分支
              </span>
            </div>
          </div>
          
          <div class="flex items-center space-x-1 ml-4">
            <button 
              @click="$emit('add-child', branch)"
              class="p-1.5 text-gray-400 hover:text-green-600 transition-colors"
              title="添加子分支"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
              </svg>
            </button>
            <button 
              @click="$emit('edit', branch)"
              class="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
              title="编辑"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
              </svg>
            </button>
            <button 
              @click="$emit('delete', branch)"
              class="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
              title="删除"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
              </svg>
            </button>
            <button 
              @click="$emit('select-for-compare', branch)"
              class="p-1.5 text-gray-400 hover:text-orange-600 transition-colors"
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
        v-if="branch.children && branch.children.length > 0 && expandedBranches.includes(branch.id)"
        class="ml-4 mt-3"
      >
        <BranchTree 
          :branches="branch.children"
          :current-path="currentPath"
          @select-branch="(b) => selectBranch(b, branch.id)"
          @add-child="$emit('add-child', $event)"
          @edit="$emit('edit', $event)"
          @delete="$emit('delete', $event)"
          @select-for-compare="$emit('select-for-compare', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({
  branches: {
    type: Array,
    required: true
  },
  currentPath: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['select-branch', 'add-child', 'edit', 'delete', 'select-for-compare'])

const expandedBranches = ref([])

function toggleExpand(branchId) {
  const index = expandedBranches.value.indexOf(branchId)
  if (index > -1) {
    expandedBranches.value.splice(index, 1)
  } else {
    expandedBranches.value.push(branchId)
  }
}

function isInPath(branchId) {
  return props.currentPath.some(p => p.id === branchId)
}

function selectBranch(branch, parentId = null) {
  emit('select-branch', { branch, parentId })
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

function findAndExpandPath(branches, path, currentIndex = 0) {
  if (currentIndex >= path.length) return
  
  const targetBranch = path[currentIndex]
  
  for (const branch of branches) {
    if (branch.id === targetBranch.id) {
      if (currentIndex < path.length - 1 && branch.children && branch.children.length > 0) {
        if (!expandedBranches.value.includes(branch.id)) {
          expandedBranches.value.push(branch.id)
        }
        findAndExpandPath(branch.children, path, currentIndex + 1)
      }
      break
    }
    if (branch.children && branch.children.length > 0) {
      findAndExpandPath(branch.children, path, currentIndex)
    }
  }
}

function expandForCurrentPath() {
  if (props.currentPath && props.currentPath.length > 0) {
    findAndExpandPath(props.branches, props.currentPath, 0)
  }
}

watch(() => props.currentPath, () => {
  expandForCurrentPath()
}, { immediate: true, deep: true })

onMounted(() => {
  expandForCurrentPath()
})
</script>
