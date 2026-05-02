<template>
  <div class="bg-white rounded-lg shadow p-4">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-semibold text-gray-900">高级筛选</h3>
      <button 
        @click="showFilter = !showFilter"
        class="text-gray-500 hover:text-gray-700 transition-colors"
      >
        <svg 
          :class="{ 'rotate-180': showFilter }"
          class="w-5 h-5 transition-transform" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>
    </div>

    <div v-if="showFilter" class="space-y-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">关键词</label>
        <input 
          v-model="filters.keyword"
          type="text"
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="搜索关键词"
        >
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">开始日期</label>
          <input 
            v-model="filters.startDate"
            type="date"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">结束日期</label>
          <input 
            v-model="filters.endDate"
            type="date"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
        </div>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">标签</label>
        <select 
          v-model="filters.tag"
          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">全部标签</option>
          <option v-for="tag in store.tags" :key="tag.id" :value="tag.name">
            {{ tag.name }}
          </option>
        </select>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">关键节点</label>
        <div class="flex items-center space-x-4">
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.isKeyNode" 
              value=""
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">全部</span>
          </label>
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.isKeyNode" 
              value="true"
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">仅关键节点</span>
          </label>
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.isKeyNode" 
              value="false"
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">非关键节点</span>
          </label>
        </div>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">分支</label>
        <div class="flex items-center space-x-4">
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.hasBranches" 
              value=""
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">全部</span>
          </label>
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.hasBranches" 
              value="true"
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">有分支</span>
          </label>
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.hasBranches" 
              value="false"
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">无分支</span>
          </label>
        </div>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-2">关联关系</label>
        <div class="flex items-center space-x-4">
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.hasRelations" 
              value=""
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">全部</span>
          </label>
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.hasRelations" 
              value="true"
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">有关联</span>
          </label>
          <label class="inline-flex items-center">
            <input 
              type="radio" 
              v-model="filters.hasRelations" 
              value="false"
              class="text-blue-600 focus:ring-blue-500"
            >
            <span class="ml-2 text-sm text-gray-700">无关联</span>
          </label>
        </div>
      </div>

      <div class="border-t pt-4">
        <h4 class="text-sm font-medium text-gray-700 mb-3">评分区间</h4>
        
        <div class="space-y-3">
          <div>
            <label class="block text-sm text-gray-600 mb-1">满意度</label>
            <div class="flex items-center space-x-2">
              <input 
                v-model.number="filters.minSatisfaction"
                type="number"
                min="1"
                max="10"
                placeholder="最低"
                class="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
              <span class="text-gray-400">-</span>
              <input 
                v-model.number="filters.maxSatisfaction"
                type="number"
                min="1"
                max="10"
                placeholder="最高"
                class="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
              <span class="text-xs text-gray-400 ml-2">(1-10)</span>
            </div>
          </div>

          <div>
            <label class="block text-sm text-gray-600 mb-1">后悔度</label>
            <div class="flex items-center space-x-2">
              <input 
                v-model.number="filters.minRegret"
                type="number"
                min="1"
                max="10"
                placeholder="最低"
                class="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
              <span class="text-gray-400">-</span>
              <input 
                v-model.number="filters.maxRegret"
                type="number"
                min="1"
                max="10"
                placeholder="最高"
                class="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
              <span class="text-xs text-gray-400 ml-2">(1-10)</span>
            </div>
          </div>

          <div>
            <label class="block text-sm text-gray-600 mb-1">难度</label>
            <div class="flex items-center space-x-2">
              <input 
                v-model.number="filters.minDifficulty"
                type="number"
                min="1"
                max="10"
                placeholder="最低"
                class="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
              <span class="text-gray-400">-</span>
              <input 
                v-model.number="filters.maxDifficulty"
                type="number"
                min="1"
                max="10"
                placeholder="最高"
                class="w-20 px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
              <span class="text-xs text-gray-400 ml-2">(1-10)</span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-end space-x-3 pt-2">
        <button 
          @click="handleReset"
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          重置
        </button>
        <button 
          @click="handleSearch"
          :disabled="store.loading"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
        >
          {{ store.loading ? '搜索中...' : '搜索' }}
        </button>
      </div>
    </div>

    <div v-if="!showFilter && hasActiveFilters" class="flex items-center justify-between text-sm">
      <div class="flex items-center space-x-2 text-gray-500">
        <span class="inline-flex items-center px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-xs">
          {{ activeFilterCount }} 个筛选条件
        </span>
      </div>
      <button 
        @click="handleReset"
        class="text-gray-500 hover:text-gray-700 transition-colors"
      >
        清除筛选
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const showFilter = ref(false)

const defaultFilters = {
  keyword: '',
  tag: '',
  startDate: '',
  endDate: '',
  isKeyNode: '',
  hasBranches: '',
  hasRelations: '',
  minSatisfaction: null,
  maxSatisfaction: null,
  minRegret: null,
  maxRegret: null,
  minDifficulty: null,
  maxDifficulty: null
}

const filters = ref({ ...defaultFilters })

const activeFilterCount = computed(() => {
  let count = 0
  if (filters.value.keyword) count++
  if (filters.value.tag) count++
  if (filters.value.startDate) count++
  if (filters.value.endDate) count++
  if (filters.value.isKeyNode) count++
  if (filters.value.hasBranches) count++
  if (filters.value.hasRelations) count++
  if (filters.value.minSatisfaction !== null) count++
  if (filters.value.maxSatisfaction !== null) count++
  if (filters.value.minRegret !== null) count++
  if (filters.value.maxRegret !== null) count++
  if (filters.value.minDifficulty !== null) count++
  if (filters.value.maxDifficulty !== null) count++
  return count
})

const hasActiveFilters = computed(() => activeFilterCount.value > 0)

function handleReset() {
  filters.value = { ...defaultFilters }
  store.searchResults = { nodes: [], branches: [] }
}

async function handleSearch() {
  const params = {}
  
  if (filters.value.keyword) params.keyword = filters.value.keyword
  if (filters.value.tag) params.tag = filters.value.tag
  if (filters.value.startDate) params.startDate = filters.value.startDate
  if (filters.value.endDate) params.endDate = filters.value.endDate
  if (filters.value.isKeyNode) params.isKeyNode = filters.value.isKeyNode
  if (filters.value.hasBranches) params.hasBranches = filters.value.hasBranches
  if (filters.value.hasRelations) params.hasRelations = filters.value.hasRelations
  if (filters.value.minSatisfaction !== null) params.minSatisfaction = filters.value.minSatisfaction
  if (filters.value.maxSatisfaction !== null) params.maxSatisfaction = filters.value.maxSatisfaction
  if (filters.value.minRegret !== null) params.minRegret = filters.value.minRegret
  if (filters.value.maxRegret !== null) params.maxRegret = filters.value.maxRegret
  if (filters.value.minDifficulty !== null) params.minDifficulty = filters.value.minDifficulty
  if (filters.value.maxDifficulty !== null) params.maxDifficulty = filters.value.maxDifficulty

  await store.advancedSearch(params)
}
</script>
