<template>
  <div 
    class="minimap fixed bottom-4 right-4 bg-white rounded-lg shadow-lg border border-gray-200 z-40"
    :class="visible ? '' : 'hidden'"
  >
    <div class="flex items-center justify-between px-3 py-2 border-b border-gray-100">
      <span class="text-xs font-medium text-gray-700">结构概览</span>
      <button 
        @click="$emit('close')"
        class="text-gray-400 hover:text-gray-600 transition-colors"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
      </button>
    </div>
    
    <div class="p-2" style="width: 250px; height: 180px;">
      <svg 
        class="w-full h-full"
        viewBox="0 0 250 180"
        @click="handleClick"
        style="cursor: pointer;"
      >
        <g v-for="(branch, index) in displayBranches" :key="branch.id">
          <rect 
            :x="getBranchX(branch, index)"
            :y="getBranchY(branch, index)"
            :width="80"
            :height="16"
            :fill="getBranchColor(branch)"
            :stroke="isBranchSelected(branch) ? '#3B82F6' : '#E5E7EB'"
            stroke-width="1"
            rx="2"
          />
          <text 
            :x="getBranchX(branch, index) + 4"
            :y="getBranchY(branch, index) + 12"
            font-size="8"
            fill="#374151"
            class="pointer-events-none"
          >
            {{ truncateTitle(branch.title, 10) }}
          </text>
        </g>
      </svg>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  branches: {
    type: Array,
    default: () => []
  },
  selectedBranchId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['close', 'select-branch'])

const displayBranches = computed(() => {
  const branches = []
  function collectBranches(branchList, level = 0) {
    branchList.forEach(branch => {
      branches.push({ ...branch, level })
      if (branch.children && branch.children.length > 0) {
        collectBranches(branch.children, level + 1)
      }
    })
  }
  collectBranches(props.branches)
  return branches
})

function getBranchX(branch, index) {
  const baseX = 10
  const levelOffset = branch.level * 20
  return baseX + levelOffset
}

function getBranchY(branch, index) {
  const baseY = 10
  const rowHeight = 22
  return baseY + index * rowHeight
}

function getBranchColor(branch) {
  if (branch.is_key_node) {
    return '#FCD34D'
  }
  return '#F3F4F6'
}

function isBranchSelected(branch) {
  return branch.id === props.selectedBranchId
}

function truncateTitle(title, maxLength) {
  if (title.length <= maxLength) return title
  return title.substring(0, maxLength) + '...'
}

function handleClick(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - rect.left) / rect.width * 250
  const y = (event.clientY - rect.top) / rect.height * 180
  
  for (let i = 0; i < displayBranches.value.length; i++) {
    const branch = displayBranches.value[i]
    const bx = getBranchX(branch, i)
    const by = getBranchY(branch, i)
    
    if (x >= bx && x <= bx + 80 && y >= by && y <= by + 16) {
      emit('select-branch', branch)
      break
    }
  }
}
</script>
