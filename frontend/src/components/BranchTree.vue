<template>
  <div class="space-y-3">
    <div 
      v-for="branch in displayBranches" 
      :key="branch.id"
      class="relative"
    >
      <div class="absolute left-3 top-0 bottom-0 w-0.5 bg-purple-200"></div>
      
      <div class="relative pl-8"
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
          
          <div class="flex items-center space-x-1 ml-4">
            <button 
              @click="openRatingModal(branch)"
              class="p-1.5 text-gray-400 hover:text-yellow-600 transition-colors"
              title="评分"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path>
              </svg>
            </button>
            <button 
              @click="toggleBranchInPath(branch)"
              class="p-1.5 transition-colors"
              :class="isInPath(branch.id) ? 'text-purple-600' : 'text-gray-400 hover:text-purple-600'"
              title="添加到当前路径"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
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
          :view-mode="viewMode"
          :current-path-branches="currentPathBranches"
          @select-branch="(b) => selectBranch(b, branch.id)"
          @add-child="$emit('add-child', $event)"
          @edit="$emit('edit', $event)"
          @delete="$emit('delete', $event)"
          @select-for-compare="$emit('select-for-compare', $event)"
          @open-rating-modal="$emit('open-rating-modal', $event)"
          @toggle-branch-in-path="$emit('toggle-branch-in-path', $event)"
        />
      </div>
    </div>

    <RatingModal 
      :show="showRatingModal"
      :branch="selectedBranchForRating"
      @close="closeRatingModal"
    />
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'
import RatingModal from './RatingModal.vue'

const store = useTimelineStore()

const props = defineProps({
  branches: {
    type: Array,
    required: true
  },
  currentPath: {
    type: Array,
    default: () => []
  },
  viewMode: {
    type: String,
    default: 'timeline'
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
  'toggle-branch-in-path'
])

const expandedBranches = ref([])
const showRatingModal = ref(false)
const selectedBranchForRating = ref(null)

const displayBranches = computed(() => {
  if (props.viewMode === 'path' && props.currentPathBranches.length > 0) {
    const pathBranchIds = props.currentPathBranches.map(b => b.id)
    return props.branches.filter(b => pathBranchIds.includes(b.id))
  }
  return props.branches
})

function toggleExpand(branchId) {
  const index = expandedBranches.value.indexOf(branchId)
  if (index > -1) {
    expandedBranches.value.splice(index, 1)
  } else {
    expandedBranches.value.push(branchId)
  }
}

function isInPath(branchId) {
  return props.currentPath.some(p => p.id === branchId) || 
         props.currentPathBranches.some(p => p.id === branchId)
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

function hasAnyRating(branch) {
  return (branch.satisfaction !== null && branch.satisfaction !== undefined) ||
         (branch.regret !== null && branch.regret !== undefined) ||
         (branch.difficulty !== null && branch.difficulty !== undefined)
}

function openRatingModal(branch) {
  selectedBranchForRating.value = branch
  showRatingModal.value = true
}

function closeRatingModal() {
  showRatingModal.value = false
  selectedBranchForRating.value = null
}

function toggleBranchInPath(branch) {
  emit('toggle-branch-in-path', branch)
}

function expandForCurrentPath() {
  if (!props.currentPath || props.currentPath.length === 0) return
  
  const pathIds = props.currentPath.map(b => b.id)
  
  for (const branch of props.branches) {
    const indexInPath = pathIds.indexOf(branch.id)
    if (indexInPath > -1) {
      if (indexInPath < pathIds.length - 1 && branch.children && branch.children.length > 0) {
        if (!expandedBranches.value.includes(branch.id)) {
          expandedBranches.value.push(branch.id)
        }
      }
      break
    }
  }
}

watch(() => props.currentPath, () => {
  expandForCurrentPath()
}, { immediate: true, deep: true })

watch(() => props.currentPathBranches, () => {
  expandForCurrentPath()
}, { immediate: true, deep: true })

onMounted(() => {
  expandForCurrentPath()
})
</script>
