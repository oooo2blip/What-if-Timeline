<template>
  <div 
    v-if="show"
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    @click.self="handleClose"
  >
    <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
      <div class="flex justify-between items-center mb-6">
        <h3 class="text-lg font-semibold text-gray-900">分支评分</h3>
        <button 
          @click="handleClose"
          class="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      <div class="mb-4 p-3 bg-gray-50 rounded-lg">
        <p class="font-medium text-gray-800">{{ branch?.title }}</p>
        <p class="text-sm text-gray-500 mt-1">{{ branch?.content || '暂无描述' }}</p>
      </div>

      <div class="space-y-6">
        <div>
          <div class="flex justify-between items-center mb-2">
            <label class="text-sm font-medium text-gray-700">满意度</label>
            <span 
              class="text-sm font-medium"
              :class="getRatingColor(ratings.satisfaction)"
            >
              {{ ratings.satisfaction || '未评分' }}
            </span>
          </div>
          <div class="flex items-center space-x-2">
            <input 
              v-model.number="ratings.satisfaction"
              type="range"
              min="1"
              max="10"
              class="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-500"
            >
            <button 
              v-if="ratings.satisfaction"
              @click="ratings.satisfaction = null"
              class="text-xs text-gray-400 hover:text-gray-600"
            >
              清除
            </button>
          </div>
          <div class="flex justify-between text-xs text-gray-400 mt-1">
            <span>1</span>
            <span>非常不满意</span>
            <span>10</span>
            <span>非常满意</span>
          </div>
        </div>

        <div>
          <div class="flex justify-between items-center mb-2">
            <label class="text-sm font-medium text-gray-700">后悔度</label>
            <span 
              class="text-sm font-medium"
              :class="getRegretColor(ratings.regret)"
            >
              {{ ratings.regret || '未评分' }}
            </span>
          </div>
          <div class="flex items-center space-x-2">
            <input 
              v-model.number="ratings.regret"
              type="range"
              min="1"
              max="10"
              class="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-red-500"
            >
            <button 
              v-if="ratings.regret"
              @click="ratings.regret = null"
              class="text-xs text-gray-400 hover:text-gray-600"
            >
              清除
            </button>
          </div>
          <div class="flex justify-between text-xs text-gray-400 mt-1">
            <span>1</span>
            <span>不后悔</span>
            <span>10</span>
            <span>非常后悔</span>
          </div>
        </div>

        <div>
          <div class="flex justify-between items-center mb-2">
            <label class="text-sm font-medium text-gray-700">难度</label>
            <span 
              class="text-sm font-medium"
              :class="getDifficultyColor(ratings.difficulty)"
            >
              {{ ratings.difficulty || '未评分' }}
            </span>
          </div>
          <div class="flex items-center space-x-2">
            <input 
              v-model.number="ratings.difficulty"
              type="range"
              min="1"
              max="10"
              class="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
            >
            <button 
              v-if="ratings.difficulty"
              @click="ratings.difficulty = null"
              class="text-xs text-gray-400 hover:text-gray-600"
            >
              清除
            </button>
          </div>
          <div class="flex justify-between text-xs text-gray-400 mt-1">
            <span>1</span>
            <span>非常简单</span>
            <span>10</span>
            <span>非常困难</span>
          </div>
        </div>
      </div>

      <div class="flex justify-end space-x-3 mt-8">
        <button 
          @click="handleClose"
          class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
        >
          取消
        </button>
        <button 
          @click="handleSave"
          :disabled="saving"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
        >
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  branch: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['close'])

const saving = ref(false)

const ratings = ref({
  satisfaction: null,
  regret: null,
  difficulty: null
})

watch(() => props.branch, (newBranch) => {
  if (newBranch) {
    ratings.value = {
      satisfaction: newBranch.satisfaction || null,
      regret: newBranch.regret || null,
      difficulty: newBranch.difficulty || null
    }
  }
}, { immediate: true })

function getRatingColor(value) {
  if (value === null || value === undefined) return 'text-gray-400'
  if (value >= 8) return 'text-green-600'
  if (value >= 5) return 'text-yellow-600'
  return 'text-red-600'
}

function getRegretColor(value) {
  if (value === null || value === undefined) return 'text-gray-400'
  if (value >= 8) return 'text-red-600'
  if (value >= 5) return 'text-yellow-600'
  return 'text-green-600'
}

function getDifficultyColor(value) {
  if (value === null || value === undefined) return 'text-gray-400'
  if (value >= 8) return 'text-orange-600'
  if (value >= 5) return 'text-yellow-600'
  return 'text-green-600'
}

async function handleSave() {
  if (!props.branch) return
  
  saving.value = true
  try {
    const data = {}
    if (ratings.value.satisfaction !== null) data.satisfaction = ratings.value.satisfaction
    if (ratings.value.regret !== null) data.regret = ratings.value.regret
    if (ratings.value.difficulty !== null) data.difficulty = ratings.value.difficulty
    
    await store.updateBranchRating(props.branch.id, data)
    emit('close')
  } catch (err) {
    console.error('保存评分失败:', err)
  } finally {
    saving.value = false
  }
}

function handleClose() {
  emit('close')
}
</script>

<style scoped>
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  cursor: pointer;
}
</style>
