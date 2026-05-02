<template>
  <div class="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
    <button 
      v-for="mode in viewModes" 
      :key="mode.value"
      @click="handleModeChange(mode.value)"
      class="px-3 py-1.5 rounded-md text-sm font-medium transition-all"
      :class="store.viewMode === mode.value 
        ? 'bg-white text-gray-900 shadow-sm' 
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'"
    >
      <span class="flex items-center space-x-1">
        <svg v-if="mode.value === 'timeline'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <svg v-else-if="mode.value === 'tree'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"></path>
        </svg>
        <svg v-else-if="mode.value === 'drag'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"></path>
        </svg>
        <svg v-else-if="mode.value === 'graph'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
        </svg>
        <svg v-else-if="mode.value === 'path'" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
        <span>{{ mode.label }}</span>
      </span>
    </button>
  </div>
</template>

<script setup>
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const viewModes = [
  { value: 'timeline', label: '时间轴' },
  { value: 'tree', label: '树结构' },
  { value: 'drag', label: '拖拽编辑' },
  { value: 'graph', label: '关系图' },
  { value: 'path', label: '路径' }
]

function handleModeChange(mode) {
  if (mode === 'path' && !store.currentPath) {
    return
  }
  store.setViewMode(mode)
}
</script>
