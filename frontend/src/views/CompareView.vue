<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold text-gray-900">对比模式</h1>
      <button 
        v-if="leftSelected && rightSelected"
        @click="performDiff"
        class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
      >
        对比差异
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="bg-white rounded-lg shadow p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">左侧内容</h3>
        
        <div v-if="!leftSelected" class="space-y-4">
          <label class="block">
            <span class="text-sm font-medium text-gray-700">选择类型</span>
            <select 
              v-model="leftSelection.type"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">请选择</option>
              <option value="node">节点</option>
              <option value="branch">分支</option>
            </select>
          </label>
          
          <div v-if="leftSelection.type === 'node'">
            <label class="block">
              <span class="text-sm font-medium text-gray-700">选择节点</span>
              <select 
                v-model="leftSelection.id"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">请选择节点</option>
                <option v-for="node in store.sortedNodes" :key="node.id" :value="node.id">
                  {{ node.title }}
                </option>
              </select>
            </label>
          </div>
          
          <div v-else-if="leftSelection.type === 'branch'">
            <label class="block">
              <span class="text-sm font-medium text-gray-700">选择节点</span>
              <select 
                v-model="leftSelection.nodeId"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                @change="leftSelection.branchId = ''"
              >
                <option value="">请选择节点</option>
                <option v-for="node in store.sortedNodes" :key="node.id" :value="node.id">
                  {{ node.title }}
                </option>
              </select>
            </label>
            
            <label v-if="leftSelection.nodeId" class="block mt-4">
              <span class="text-sm font-medium text-gray-700">选择分支</span>
              <select 
                v-model="leftSelection.branchId"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">请选择分支</option>
                <option 
                  v-for="branch in getAllBranchesForNode(leftSelection.nodeId)" 
                  :key="branch.id" 
                  :value="branch.id"
                >
                  {{ branch.title }}
                </option>
              </select>
            </label>
          </div>
          
          <button 
            v-if="canSelectLeft"
            @click="selectLeft"
            class="w-full bg-blue-100 hover:bg-blue-200 text-blue-800 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            选择此内容
          </button>
        </div>
        
        <div v-else class="space-y-4">
          <div class="flex justify-between items-start">
            <div>
              <span class="inline-block px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded mb-2">
                {{ leftSelected.type === 'node' ? '节点' : '分支' }}
              </span>
              <h4 class="font-medium text-gray-900">{{ leftContent?.title }}</h4>
            </div>
            <button 
              @click="clearLeft"
              class="p-1 text-gray-400 hover:text-gray-600"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
          
          <div class="flex flex-wrap gap-2">
            <span 
              v-for="tag in leftContent?.tags" 
              :key="tag.id"
              class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
            >
              {{ tag.name }}
            </span>
          </div>
          
          <div class="border-t pt-4">
            <p class="text-gray-700 whitespace-pre-wrap">
              {{ leftContent?.content || '暂无内容' }}
            </p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow p-6">
        <h3 class="text-lg font-medium text-gray-900 mb-4">右侧内容</h3>
        
        <div v-if="!rightSelected" class="space-y-4">
          <label class="block">
            <span class="text-sm font-medium text-gray-700">选择类型</span>
            <select 
              v-model="rightSelection.type"
              class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">请选择</option>
              <option value="node">节点</option>
              <option value="branch">分支</option>
            </select>
          </label>
          
          <div v-if="rightSelection.type === 'node'">
            <label class="block">
              <span class="text-sm font-medium text-gray-700">选择节点</span>
              <select 
                v-model="rightSelection.id"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">请选择节点</option>
                <option v-for="node in store.sortedNodes" :key="node.id" :value="node.id">
                  {{ node.title }}
                </option>
              </select>
            </label>
          </div>
          
          <div v-else-if="rightSelection.type === 'branch'">
            <label class="block">
              <span class="text-sm font-medium text-gray-700">选择节点</span>
              <select 
                v-model="rightSelection.nodeId"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                @change="rightSelection.branchId = ''"
              >
                <option value="">请选择节点</option>
                <option v-for="node in store.sortedNodes" :key="node.id" :value="node.id">
                  {{ node.title }}
                </option>
              </select>
            </label>
            
            <label v-if="rightSelection.nodeId" class="block mt-4">
              <span class="text-sm font-medium text-gray-700">选择分支</span>
              <select 
                v-model="rightSelection.branchId"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">请选择分支</option>
                <option 
                  v-for="branch in getAllBranchesForNode(rightSelection.nodeId)" 
                  :key="branch.id" 
                  :value="branch.id"
                >
                  {{ branch.title }}
                </option>
              </select>
            </label>
          </div>
          
          <button 
            v-if="canSelectRight"
            @click="selectRight"
            class="w-full bg-green-100 hover:bg-green-200 text-green-800 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            选择此内容
          </button>
        </div>
        
        <div v-else class="space-y-4">
          <div class="flex justify-between items-start">
            <div>
              <span class="inline-block px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded mb-2">
                {{ rightSelected.type === 'node' ? '节点' : '分支' }}
              </span>
              <h4 class="font-medium text-gray-900">{{ rightContent?.title }}</h4>
            </div>
            <button 
              @click="clearRight"
              class="p-1 text-gray-400 hover:text-gray-600"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
          
          <div class="flex flex-wrap gap-2">
            <span 
              v-for="tag in rightContent?.tags" 
              :key="tag.id"
              class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
            >
              {{ tag.name }}
            </span>
          </div>
          
          <div class="border-t pt-4">
            <p class="text-gray-700 whitespace-pre-wrap">
              {{ rightContent?.content || '暂无内容' }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="diffResult" class="bg-white rounded-lg shadow p-6">
      <h3 class="text-lg font-medium text-gray-900 mb-4">差异对比</h3>
      
      <div class="space-y-4">
        <div class="p-4 bg-gray-50 rounded-lg">
          <h4 class="font-medium text-gray-700 mb-2">标题差异</h4>
          <div class="flex flex-col space-y-2">
            <div class="flex items-center space-x-2">
              <span class="text-xs font-medium text-blue-600 w-16">左侧:</span>
              <span v-html="renderDiff(diffResult.titleDiff, 'left')"></span>
            </div>
            <div class="flex items-center space-x-2">
              <span class="text-xs font-medium text-green-600 w-16">右侧:</span>
              <span v-html="renderDiff(diffResult.titleDiff, 'right')"></span>
            </div>
          </div>
        </div>
        
        <div class="p-4 bg-gray-50 rounded-lg">
          <h4 class="font-medium text-gray-700 mb-2">内容差异</h4>
          <div class="flex flex-col space-y-2">
            <div class="flex items-start space-x-2">
              <span class="text-xs font-medium text-blue-600 w-16 mt-1">左侧:</span>
              <div v-html="renderDiff(diffResult.contentDiff, 'left')" class="flex-1 whitespace-pre-wrap"></div>
            </div>
            <div class="flex items-start space-x-2">
              <span class="text-xs font-medium text-green-600 w-16 mt-1">右侧:</span>
              <div v-html="renderDiff(diffResult.contentDiff, 'right')" class="flex-1 whitespace-pre-wrap"></div>
            </div>
          </div>
        </div>
        
        <div class="p-4 bg-gray-50 rounded-lg">
          <h4 class="font-medium text-gray-700 mb-2">标签差异</h4>
          <div class="flex flex-wrap gap-4">
            <div class="flex items-center space-x-2">
              <span class="text-xs font-medium text-blue-600">左侧:</span>
              <div class="flex flex-wrap gap-1">
                <span 
                  v-for="tag in diffResult.leftOnlyTags" 
                  :key="tag"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  {{ tag }}
                </span>
                <span v-if="diffResult.leftOnlyTags.length === 0" class="text-gray-400 text-sm">无独有标签</span>
              </div>
            </div>
            <div class="flex items-center space-x-2">
              <span class="text-xs font-medium text-green-600">右侧:</span>
              <div class="flex flex-wrap gap-1">
                <span 
                  v-for="tag in diffResult.rightOnlyTags" 
                  :key="tag"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                >
                  {{ tag }}
                </span>
                <span v-if="diffResult.rightOnlyTags.length === 0" class="text-gray-400 text-sm">无独有标签</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTimelineStore } from '../stores/timelineStore'
import { nodesApi, branchesApi } from '../api'
import * as Diff from 'diff'

const route = useRoute()
const store = useTimelineStore()

const leftSelection = ref({
  type: '',
  id: '',
  nodeId: '',
  branchId: ''
})

const rightSelection = ref({
  type: '',
  id: '',
  nodeId: '',
  branchId: ''
})

const leftSelected = ref(null)
const rightSelected = ref(null)
const leftContent = ref(null)
const rightContent = ref(null)
const diffResult = ref(null)

const canSelectLeft = computed(() => {
  if (leftSelection.value.type === 'node') {
    return leftSelection.value.id !== ''
  } else if (leftSelection.value.type === 'branch') {
    return leftSelection.value.branchId !== ''
  }
  return false
})

const canSelectRight = computed(() => {
  if (rightSelection.value.type === 'node') {
    return rightSelection.value.id !== ''
  } else if (rightSelection.value.type === 'branch') {
    return rightSelection.value.branchId !== ''
  }
  return false
})

function getAllBranchesForNode(nodeId) {
  const node = store.nodes.find(n => n.id === nodeId)
  if (!node || !node.branches) return []
  
  const allBranches = []
  
  function collectBranches(branches) {
    for (const branch of branches) {
      allBranches.push(branch)
      if (branch.children) {
        collectBranches(branch.children)
      }
    }
  }
  
  collectBranches(node.branches)
  return allBranches
}

async function selectLeft() {
  const type = leftSelection.value.type
  let id
  if (type === 'node') {
    id = leftSelection.value.id
  } else {
    id = leftSelection.value.branchId
  }
  
  leftSelected.value = { type, id }
  
  try {
    if (type === 'node') {
      const response = await nodesApi.getById(id)
      leftContent.value = response.data
    } else {
      const response = await branchesApi.getById(id)
      leftContent.value = response.data
    }
  } catch (err) {
    console.error('获取内容失败:', err)
  }
}

async function selectRight() {
  const type = rightSelection.value.type
  let id
  if (type === 'node') {
    id = rightSelection.value.id
  } else {
    id = rightSelection.value.branchId
  }
  
  rightSelected.value = { type, id }
  
  try {
    if (type === 'node') {
      const response = await nodesApi.getById(id)
      rightContent.value = response.data
    } else {
      const response = await branchesApi.getById(id)
      rightContent.value = response.data
    }
  } catch (err) {
    console.error('获取内容失败:', err)
  }
}

function clearLeft() {
  leftSelected.value = null
  leftContent.value = null
  leftSelection.value = { type: '', id: '', nodeId: '', branchId: '' }
  diffResult.value = null
}

function clearRight() {
  rightSelected.value = null
  rightContent.value = null
  rightSelection.value = { type: '', id: '', nodeId: '', branchId: '' }
  diffResult.value = null
}

function performDiff() {
  if (!leftContent.value || !rightContent.value) return
  
  const titleDiff = Diff.diffChars(
    leftContent.value.title || '',
    rightContent.value.title || ''
  )
  
  const contentDiff = Diff.diffChars(
    leftContent.value.content || '',
    rightContent.value.content || ''
  )
  
  const leftTags = (leftContent.value.tags || []).map(t => t.name)
  const rightTags = (rightContent.value.tags || []).map(t => t.name)
  
  const leftOnlyTags = leftTags.filter(t => !rightTags.includes(t))
  const rightOnlyTags = rightTags.filter(t => !leftTags.includes(t))
  
  diffResult.value = {
    titleDiff,
    contentDiff,
    leftOnlyTags,
    rightOnlyTags
  }
}

function renderDiff(diff, side) {
  let html = ''
  for (const part of diff) {
    if (part.added) {
      if (side === 'right') {
        html += `<span class="diff-added">${escapeHtml(part.value)}</span>`
      }
    } else if (part.removed) {
      if (side === 'left') {
        html += `<span class="diff-removed">${escapeHtml(part.value)}</span>`
      }
    } else {
      html += `<span>${escapeHtml(part.value)}</span>`
    }
  }
  return html
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

onMounted(async () => {
  await store.fetchNodes()
  
  if (route.query.leftType && route.query.leftId) {
    leftSelection.value.type = route.query.leftType
    if (route.query.leftType === 'node') {
      leftSelection.value.id = route.query.leftId
    }
    await selectLeft()
  }
  
  if (route.query.rightType && route.query.rightId) {
    rightSelection.value.type = route.query.rightType
    if (route.query.rightType === 'node') {
      rightSelection.value.id = route.query.rightId
    }
    await selectRight()
  }
})
</script>
