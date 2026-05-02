<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold text-gray-900">搜索</h1>

    <div class="bg-white rounded-lg shadow p-6">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <label class="block text-sm font-medium text-gray-700 mb-1">关键词搜索</label>
          <input 
            v-model="keyword"
            type="text"
            @keyup.enter="performSearch"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="输入关键词搜索节点和分支..."
          />
        </div>
        
        <div class="w-full sm:w-48">
          <label class="block text-sm font-medium text-gray-700 mb-1">按标签筛选</label>
          <select 
            v-model="selectedTag"
            @change="performSearch"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">全部标签</option>
            <option v-for="tag in allTags" :key="tag.id" :value="tag.name">
              {{ tag.name }}
            </option>
          </select>
        </div>
        
        <div class="flex items-end">
          <button 
            @click="performSearch"
            class="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            搜索
          </button>
        </div>
      </div>
    </div>

    <div v-if="store.loading" class="text-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      <p class="mt-4 text-gray-600">搜索中...</p>
    </div>

    <div v-else-if="hasSearched && !store.searchResults.nodes.length && !store.searchResults.branches.length" class="text-center py-12 bg-white rounded-lg shadow">
      <p class="text-gray-500 text-lg">未找到匹配结果</p>
      <p class="text-gray-400 mt-2">尝试其他关键词或标签</p>
    </div>

    <div v-else-if="hasSearched">
      <div v-if="store.searchResults.nodes.length > 0" class="space-y-4">
        <h3 class="text-lg font-medium text-gray-900 flex items-center">
          <svg class="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
          </svg>
          节点 ({{ store.searchResults.nodes.length }})
        </h3>
        
        <div class="space-y-3">
          <div 
            v-for="node in store.searchResults.nodes" 
            :key="node.id"
            class="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-4 cursor-pointer"
            @click="$router.push(`/node/${node.id}`)"
          >
            <div class="flex justify-between items-start">
              <div>
                <h4 class="font-medium text-gray-900" v-html="highlightText(node.title, keyword)"></h4>
                <p class="mt-1 text-sm text-gray-600" v-html="highlightText(node.content || '', keyword)"></p>
              </div>
              <span class="text-sm text-gray-500">{{ formatDate(node.date) }}</span>
            </div>
            <div class="mt-2 flex flex-wrap gap-2">
              <span 
                v-for="tag in node.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {{ tag.name }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="store.searchResults.branches.length > 0" class="space-y-4 mt-8">
        <h3 class="text-lg font-medium text-gray-900 flex items-center">
          <svg class="w-5 h-5 mr-2 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"></path>
          </svg>
          分支 ({{ store.searchResults.branches.length }})
        </h3>
        
        <div class="space-y-3">
          <div 
            v-for="branch in store.searchResults.branches" 
            :key="branch.id"
            class="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-4 cursor-pointer"
            @click="navigateToBranch(branch)"
          >
            <div class="flex justify-between items-start">
              <div>
                <h4 class="font-medium text-gray-900" v-html="highlightText(branch.title, keyword)"></h4>
                <p class="mt-1 text-sm text-gray-600" v-html="highlightText(branch.content || '', keyword)"></p>
              </div>
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                分支
              </span>
            </div>
            <div class="mt-2 flex flex-wrap gap-2">
              <span 
                v-for="tag in branch.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
              >
                {{ tag.name }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTimelineStore } from '../stores/timelineStore'

const route = useRoute()
const router = useRouter()
const store = useTimelineStore()

const keyword = ref('')
const selectedTag = ref('')
const hasSearched = ref(false)

const allTags = computed(() => store.tags)

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}

function highlightText(text, searchKeyword) {
  if (!searchKeyword || !text) {
    return escapeHtml(text || '')
  }
  
  const regex = new RegExp(`(${escapeRegExp(searchKeyword)})`, 'gi')
  const escapedText = escapeHtml(text)
  return escapedText.replace(regex, '<span class="highlight-text">$1</span>')
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function performSearch() {
  if (!keyword.value && !selectedTag.value) {
    return
  }
  
  hasSearched.value = true
  await store.search(keyword.value || undefined, selectedTag.value || undefined)
}

function findBranchPath(branches, targetId, path = []) {
  for (const branch of branches) {
    const currentPath = [...path, branch]
    if (branch.id === targetId) {
      return currentPath
    }
    if (branch.children && branch.children.length > 0) {
      const found = findBranchPath(branch.children, targetId, currentPath)
      if (found) {
        return found
      }
    }
  }
  return null
}

function navigateToBranch(branch) {
  const node = store.nodes.find(n => n.id === branch.node_id)
  if (node && node.branches) {
    const path = findBranchPath(node.branches, branch.id)
    if (path && path.length > 0) {
      const branchIds = path.map(b => b.id).join(',')
      router.push({
        path: `/node/${branch.node_id}`,
        query: { branchIds }
      })
      return
    }
  }
  router.push(`/node/${branch.node_id}`)
}

onMounted(async () => {
  await store.fetchTags()
  await store.fetchNodes()
  
  if (route.query.keyword) {
    keyword.value = route.query.keyword
    hasSearched.value = true
    await store.search(route.query.keyword, undefined)
  } else if (route.query.tag) {
    selectedTag.value = route.query.tag
    hasSearched.value = true
    await store.search(undefined, route.query.tag)
  }
})
</script>
