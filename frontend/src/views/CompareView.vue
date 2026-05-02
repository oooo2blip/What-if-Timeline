<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold text-gray-900">对比模式</h1>
      <button 
        v-if="leftSelected && rightSelected"
        @click="performComparison"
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
              <option value="path">路径</option>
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
          
          <div v-else-if="leftSelection.type === 'path'">
            <label class="block">
              <span class="text-sm font-medium text-gray-700">选择路径</span>
              <select 
                v-model="leftSelection.pathId"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">请选择路径</option>
                <option v-for="path in store.paths" :key="path.id" :value="path.id">
                  {{ path.name }} ({{ path.branches?.length || 0 }} 个分支)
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
                {{ leftTypeLabel }}
              </span>
              <h4 class="font-medium text-gray-900">{{ leftContent?.title || leftContent?.name }}</h4>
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
          
          <div v-if="leftSelected.type === 'path'" class="space-y-2">
            <p class="text-sm text-gray-500">{{ leftContent?.description || '暂无描述' }}</p>
            <div class="flex flex-wrap gap-2">
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                {{ leftContent?.branches?.length || 0 }} 个分支
              </span>
              <span v-if="pathComparison?.path1" class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                {{ pathComparison?.path1?.nodeCount || 0 }} 个节点
              </span>
              <span v-if="pathComparison?.path1" class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                {{ pathComparison?.path1?.keyNodeCount || 0 }} 个关键节点
              </span>
            </div>
            
            <div v-if="pathComparison?.path1" class="space-y-2 mt-4 p-3 bg-gray-50 rounded-lg">
              <div class="flex justify-between items-center">
                <span class="text-sm text-gray-600">平均满意度</span>
                <span 
                  class="text-sm font-medium"
                  :class="getRatingColor(pathComparison.path1.avgSatisfaction)"
                >
                  {{ formatRating(pathComparison.path1.avgSatisfaction) }}
                </span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm text-gray-600">平均后悔度</span>
                <span 
                  class="text-sm font-medium"
                  :class="getRegretColor(pathComparison.path1.avgRegret)"
                >
                  {{ formatRating(pathComparison.path1.avgRegret) }}
                </span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm text-gray-600">平均难度</span>
                <span 
                  class="text-sm font-medium"
                  :class="getDifficultyColor(pathComparison.path1.avgDifficulty)"
                >
                  {{ formatRating(pathComparison.path1.avgDifficulty) }}
                </span>
              </div>
            </div>
          </div>
          
          <div v-else>
            <div class="flex flex-wrap gap-2">
              <span 
                v-for="tag in leftContent?.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {{ tag.name }}
              </span>
            </div>
            
            <div v-if="hasAnyRating(leftContent)" class="flex flex-wrap gap-2 mt-3">
              <span 
                v-if="leftContent?.satisfaction !== null && leftContent?.satisfaction !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="leftContent.satisfaction >= 7 ? 'bg-green-100 text-green-800' : leftContent.satisfaction >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'"
              >
                满意度: {{ leftContent.satisfaction }}
              </span>
              <span 
                v-if="leftContent?.regret !== null && leftContent?.regret !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="leftContent.regret >= 7 ? 'bg-red-100 text-red-800' : leftContent.regret >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
              >
                后悔度: {{ leftContent.regret }}
              </span>
              <span 
                v-if="leftContent?.difficulty !== null && leftContent?.difficulty !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="leftContent.difficulty >= 7 ? 'bg-orange-100 text-orange-800' : leftContent.difficulty >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
              >
                难度: {{ leftContent.difficulty }}
              </span>
            </div>
            
            <div class="border-t pt-4">
              <p class="text-gray-700 whitespace-pre-wrap">
                {{ leftContent?.content || '暂无内容' }}
              </p>
            </div>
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
              <option value="path">路径</option>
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
          
          <div v-else-if="rightSelection.type === 'path'">
            <label class="block">
              <span class="text-sm font-medium text-gray-700">选择路径</span>
              <select 
                v-model="rightSelection.pathId"
                class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">请选择路径</option>
                <option v-for="path in store.paths" :key="path.id" :value="path.id">
                  {{ path.name }} ({{ path.branches?.length || 0 }} 个分支)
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
                {{ rightTypeLabel }}
              </span>
              <h4 class="font-medium text-gray-900">{{ rightContent?.title || rightContent?.name }}</h4>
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
          
          <div v-if="rightSelected.type === 'path'" class="space-y-2">
            <p class="text-sm text-gray-500">{{ rightContent?.description || '暂无描述' }}</p>
            <div class="flex flex-wrap gap-2">
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                {{ rightContent?.branches?.length || 0 }} 个分支
              </span>
              <span v-if="pathComparison?.path2" class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                {{ pathComparison?.path2?.nodeCount || 0 }} 个节点
              </span>
              <span v-if="pathComparison?.path2" class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                {{ pathComparison?.path2?.keyNodeCount || 0 }} 个关键节点
              </span>
            </div>
            
            <div v-if="pathComparison?.path2" class="space-y-2 mt-4 p-3 bg-gray-50 rounded-lg">
              <div class="flex justify-between items-center">
                <span class="text-sm text-gray-600">平均满意度</span>
                <span 
                  class="text-sm font-medium"
                  :class="getRatingColor(pathComparison.path2.avgSatisfaction)"
                >
                  {{ formatRating(pathComparison.path2.avgSatisfaction) }}
                </span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm text-gray-600">平均后悔度</span>
                <span 
                  class="text-sm font-medium"
                  :class="getRegretColor(pathComparison.path2.avgRegret)"
                >
                  {{ formatRating(pathComparison.path2.avgRegret) }}
                </span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-sm text-gray-600">平均难度</span>
                <span 
                  class="text-sm font-medium"
                  :class="getDifficultyColor(pathComparison.path2.avgDifficulty)"
                >
                  {{ formatRating(pathComparison.path2.avgDifficulty) }}
                </span>
              </div>
            </div>
          </div>
          
          <div v-else>
            <div class="flex flex-wrap gap-2">
              <span 
                v-for="tag in rightContent?.tags" 
                :key="tag.id"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
              >
                {{ tag.name }}
              </span>
            </div>
            
            <div v-if="hasAnyRating(rightContent)" class="flex flex-wrap gap-2 mt-3">
              <span 
                v-if="rightContent?.satisfaction !== null && rightContent?.satisfaction !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="rightContent.satisfaction >= 7 ? 'bg-green-100 text-green-800' : rightContent.satisfaction >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'"
              >
                满意度: {{ rightContent.satisfaction }}
              </span>
              <span 
                v-if="rightContent?.regret !== null && rightContent?.regret !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="rightContent.regret >= 7 ? 'bg-red-100 text-red-800' : rightContent.regret >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
              >
                后悔度: {{ rightContent.regret }}
              </span>
              <span 
                v-if="rightContent?.difficulty !== null && rightContent?.difficulty !== undefined"
                class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                :class="rightContent.difficulty >= 7 ? 'bg-orange-100 text-orange-800' : rightContent.difficulty >= 4 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'"
              >
                难度: {{ rightContent.difficulty }}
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
    </div>

    <div v-if="pathComparison" class="bg-white rounded-lg shadow p-6">
      <h3 class="text-lg font-medium text-gray-900 mb-4">路径对比结果</h3>
      
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="space-y-3">
          <h4 class="font-medium text-gray-700">统计差异</h4>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-600">分支数量</span>
              <span class="font-medium">
                <span class="text-blue-600">{{ pathComparison.path1.branchCount }}</span>
                <span class="text-gray-400 mx-1">vs</span>
                <span class="text-green-600">{{ pathComparison.path2.branchCount }}</span>
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">节点数量</span>
              <span class="font-medium">
                <span class="text-blue-600">{{ pathComparison.path1.nodeCount }}</span>
                <span class="text-gray-400 mx-1">vs</span>
                <span class="text-green-600">{{ pathComparison.path2.nodeCount }}</span>
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">关键节点数量</span>
              <span class="font-medium">
                <span class="text-blue-600">{{ pathComparison.path1.keyNodeCount }}</span>
                <span class="text-gray-400 mx-1">vs</span>
                <span class="text-green-600">{{ pathComparison.path2.keyNodeCount }}</span>
              </span>
            </div>
          </div>
        </div>
        
        <div class="space-y-3">
          <h4 class="font-medium text-gray-700">评分差异</h4>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span class="text-gray-600">平均满意度</span>
              <span class="font-medium">
                <span :class="getRatingColor(pathComparison.path1.avgSatisfaction)">{{ formatRating(pathComparison.path1.avgSatisfaction) }}</span>
                <span class="text-gray-400 mx-1">vs</span>
                <span :class="getRatingColor(pathComparison.path2.avgSatisfaction)">{{ formatRating(pathComparison.path2.avgSatisfaction) }}</span>
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">平均后悔度</span>
              <span class="font-medium">
                <span :class="getRegretColor(pathComparison.path1.avgRegret)">{{ formatRating(pathComparison.path1.avgRegret) }}</span>
                <span class="text-gray-400 mx-1">vs</span>
                <span :class="getRegretColor(pathComparison.path2.avgRegret)">{{ formatRating(pathComparison.path2.avgRegret) }}</span>
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">平均难度</span>
              <span class="font-medium">
                <span :class="getDifficultyColor(pathComparison.path1.avgDifficulty)">{{ formatRating(pathComparison.path1.avgDifficulty) }}</span>
                <span class="text-gray-400 mx-1">vs</span>
                <span :class="getDifficultyColor(pathComparison.path2.avgDifficulty)">{{ formatRating(pathComparison.path2.avgDifficulty) }}</span>
              </span>
            </div>
          </div>
        </div>
        
        <div class="space-y-3">
          <h4 class="font-medium text-gray-700">分支差异</h4>
          <div class="space-y-2">
            <div>
              <span class="text-xs font-medium text-purple-600">共同分支</span>
              <p class="text-sm text-gray-600">{{ pathComparison.differences.commonBranches.length }} 个</p>
            </div>
            <div>
              <span class="text-xs font-medium text-blue-600">仅左侧有</span>
              <p class="text-sm text-gray-600">{{ pathComparison.differences.uniqueToPath1.length }} 个</p>
            </div>
            <div>
              <span class="text-xs font-medium text-green-600">仅右侧有</span>
              <p class="text-sm text-gray-600">{{ pathComparison.differences.uniqueToPath2.length }} 个</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="diffResult && leftSelected.type !== 'path'" class="bg-white rounded-lg shadow p-6">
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
import { useRoute, useRouter } from 'vue-router'
import { useTimelineStore } from '../stores/timelineStore'
import { nodesApi, branchesApi, pathsApi } from '../api'
import * as Diff from 'diff'

const route = useRoute()
const router = useRouter()
const store = useTimelineStore()

const leftSelection = ref({
  type: '',
  id: '',
  nodeId: '',
  branchId: '',
  pathId: ''
})

const rightSelection = ref({
  type: '',
  id: '',
  nodeId: '',
  branchId: '',
  pathId: ''
})

const leftSelected = ref(null)
const rightSelected = ref(null)
const leftContent = ref(null)
const rightContent = ref(null)
const diffResult = ref(null)
const pathComparison = ref(null)

const leftTypeLabel = computed(() => {
  if (!leftSelected.value) return ''
  const labels = { node: '节点', branch: '分支', path: '路径' }
  return labels[leftSelected.value.type] || ''
})

const rightTypeLabel = computed(() => {
  if (!rightSelected.value) return ''
  const labels = { node: '节点', branch: '分支', path: '路径' }
  return labels[rightSelected.value.type] || ''
})

const canSelectLeft = computed(() => {
  if (leftSelection.value.type === 'node') {
    return leftSelection.value.id !== ''
  } else if (leftSelection.value.type === 'branch') {
    return leftSelection.value.branchId !== ''
  } else if (leftSelection.value.type === 'path') {
    return leftSelection.value.pathId !== ''
  }
  return false
})

const canSelectRight = computed(() => {
  if (rightSelection.value.type === 'node') {
    return rightSelection.value.id !== ''
  } else if (rightSelection.value.type === 'branch') {
    return rightSelection.value.branchId !== ''
  } else if (rightSelection.value.type === 'path') {
    return rightSelection.value.pathId !== ''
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
  } else if (type === 'branch') {
    id = leftSelection.value.branchId
  } else {
    id = leftSelection.value.pathId
  }
  
  leftSelected.value = { type, id }
  pathComparison.value = null
  diffResult.value = null
  
  try {
    if (type === 'node') {
      const response = await nodesApi.getById(id)
      leftContent.value = response.data
    } else if (type === 'branch') {
      const response = await branchesApi.getById(id)
      leftContent.value = response.data
    } else {
      const response = await pathsApi.getById(id)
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
  } else if (type === 'branch') {
    id = rightSelection.value.branchId
  } else {
    id = rightSelection.value.pathId
  }
  
  rightSelected.value = { type, id }
  pathComparison.value = null
  diffResult.value = null
  
  try {
    if (type === 'node') {
      const response = await nodesApi.getById(id)
      rightContent.value = response.data
    } else if (type === 'branch') {
      const response = await branchesApi.getById(id)
      rightContent.value = response.data
    } else {
      const response = await pathsApi.getById(id)
      rightContent.value = response.data
    }
  } catch (err) {
    console.error('获取内容失败:', err)
  }
}

function clearLeft() {
  leftSelected.value = null
  leftContent.value = null
  leftSelection.value = { type: '', id: '', nodeId: '', branchId: '', pathId: '' }
  diffResult.value = null
  pathComparison.value = null
}

function clearRight() {
  rightSelected.value = null
  rightContent.value = null
  rightSelection.value = { type: '', id: '', nodeId: '', branchId: '', pathId: '' }
  diffResult.value = null
  pathComparison.value = null
}

async function performComparison() {
  if (!leftSelected.value || !rightSelected.value) return
  
  if (leftSelected.value.type === 'path' && rightSelected.value.type === 'path') {
    try {
      const response = await pathsApi.compare(leftSelected.value.id, rightSelected.value.id)
      pathComparison.value = response.data
    } catch (err) {
      console.error('路径对比失败:', err)
    }
  } else {
    performDiff()
  }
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

function hasAnyRating(branch) {
  if (!branch) return false
  return (branch.satisfaction !== null && branch.satisfaction !== undefined) ||
         (branch.regret !== null && branch.regret !== undefined) ||
         (branch.difficulty !== null && branch.difficulty !== undefined)
}

function formatRating(value) {
  if (value === null || value === undefined) return '未评分'
  return value.toFixed(1)
}

function getRatingColor(value) {
  if (value === null || value === undefined) return 'text-gray-400'
  if (value >= 7) return 'text-green-600'
  if (value >= 4) return 'text-yellow-600'
  return 'text-red-600'
}

function getRegretColor(value) {
  if (value === null || value === undefined) return 'text-gray-400'
  if (value >= 7) return 'text-red-600'
  if (value >= 4) return 'text-yellow-600'
  return 'text-green-600'
}

function getDifficultyColor(value) {
  if (value === null || value === undefined) return 'text-gray-400'
  if (value >= 7) return 'text-orange-600'
  if (value >= 4) return 'text-yellow-600'
  return 'text-green-600'
}

onMounted(async () => {
  await store.fetchNodes()
  await store.fetchPaths()
  
  const pathMatch = route.path.match(/\/compare\/([^/]+)\/([^/]+)/)
  if (pathMatch) {
    const path1Id = pathMatch[1]
    const path2Id = pathMatch[2]
    
    leftSelection.value.type = 'path'
    leftSelection.value.pathId = path1Id
    await selectLeft()
    
    rightSelection.value.type = 'path'
    rightSelection.value.pathId = path2Id
    await selectRight()
    
    await performComparison()
    return
  }
  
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
