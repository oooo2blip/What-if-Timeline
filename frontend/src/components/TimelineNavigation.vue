<template>
  <div class="timeline-navigation bg-white border-b border-gray-200 px-4 py-2">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">缩放:</span>
          <div class="flex items-center bg-gray-100 rounded-lg p-1">
            <button 
              @click="zoomOut"
              class="px-3 py-1 text-sm text-gray-600 hover:bg-white rounded transition-colors"
            >
              -
            </button>
            <span class="px-3 py-1 text-sm font-medium text-gray-800 min-w-16 text-center">
              {{ zoomLabel }}
            </span>
            <button 
              @click="zoomIn"
              class="px-3 py-1 text-sm text-gray-600 hover:bg-white rounded transition-colors"
            >
              +
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">跳转:</span>
          <select 
            v-model="jumpTarget"
            @change="handleJump"
            class="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">快速跳转...</option>
            <option disabled>--- 关键节点 ---</option>
            <option v-for="node in keyNodes" :key="node.id" :value="`node:${node.id}`">
              {{ node.title }} ({{ formatDate(node.date) }})
            </option>
            <option disabled>--- 最早/最晚 ---</option>
            <option value="earliest">最早节点</option>
            <option value="latest">最晚节点</option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-sm text-gray-600">日期:</span>
          <input 
            v-model="jumpDate"
            type="date"
            @change="handleJumpToDate"
            class="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button 
          @click="$emit('toggle-minimap')"
          class="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6z"></path>
          </svg>
          迷你图
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const props = defineProps({
  nodes: {
    type: Array,
    default: () => []
  },
  currentZoom: {
    type: String,
    default: 'day'
  }
})

const emit = defineEmits([
  'zoom-change',
  'jump-to-node',
  'jump-to-date',
  'toggle-minimap'
])

const zoomLevels = ['year', 'month', 'day']
const jumpTarget = ref('')
const jumpDate = ref('')

const keyNodes = computed(() => {
  return props.nodes.filter(node => node.is_key_node)
})

const zoomLabel = computed(() => {
  switch (props.currentZoom) {
    case 'year': return '年'
    case 'month': return '月'
    case 'day': return '日'
    default: return '日'
  }
})

function zoomIn() {
  const currentIndex = zoomLevels.indexOf(props.currentZoom)
  if (currentIndex < zoomLevels.length - 1) {
    emit('zoom-change', zoomLevels[currentIndex + 1])
  }
}

function zoomOut() {
  const currentIndex = zoomLevels.indexOf(props.currentZoom)
  if (currentIndex > 0) {
    emit('zoom-change', zoomLevels[currentIndex - 1])
  }
}

function handleJump() {
  if (!jumpTarget.value) return
  
  if (jumpTarget.value.startsWith('node:')) {
    const nodeId = jumpTarget.value.replace('node:', '')
    emit('jump-to-node', nodeId)
  } else if (jumpTarget.value === 'earliest') {
    const earliest = props.nodes.reduce((a, b) => 
      new Date(a.date) < new Date(b.date) ? a : b
    )
    if (earliest) {
      emit('jump-to-node', earliest.id)
    }
  } else if (jumpTarget.value === 'latest') {
    const latest = props.nodes.reduce((a, b) => 
      new Date(a.date) > new Date(b.date) ? a : b
    )
    if (latest) {
      emit('jump-to-node', latest.id)
    }
  }
  
  jumpTarget.value = ''
}

function handleJumpToDate() {
  if (jumpDate.value) {
    emit('jump-to-date', jumpDate.value)
  }
}

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>
