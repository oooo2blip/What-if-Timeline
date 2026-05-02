<template>
  <div class="graph-view relative" ref="graphContainer">
    <div class="absolute top-2 right-2 z-10 flex flex-col gap-2">
      <div class="bg-white rounded-lg shadow p-3">
        <h3 class="text-sm font-medium text-gray-700 mb-2">图例</h3>
        <div class="space-y-1 text-xs">
          <div class="flex items-center gap-2">
            <div class="w-4 h-0.5 bg-blue-500"></div>
            <span class="text-gray-600">因果关系</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-4 h-0.5 bg-green-500"></div>
            <span class="text-gray-600">影响关系</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-4 h-0.5 bg-purple-500"></div>
            <span class="text-gray-600">对比关系</span>
          </div>
        </div>
      </div>
      
      <div class="bg-white rounded-lg shadow p-3">
        <h3 class="text-sm font-medium text-gray-700 mb-2">创建关系</h3>
        <div v-if="selectedNodes.length === 2" class="space-y-2">
          <p class="text-xs text-gray-600">已选择 2 个节点，选择关系类型：</p>
          <div class="flex gap-1">
            <button 
              @click="createRelation('cause')"
              class="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
            >
              因果
            </button>
            <button 
              @click="createRelation('effect')"
              class="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
            >
              影响
            </button>
            <button 
              @click="createRelation('compare')"
              class="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
            >
              对比
            </button>
          </div>
          <button 
            @click="clearSelection"
            class="w-full px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
          >
            取消选择
          </button>
        </div>
        <div v-else class="text-xs text-gray-500">
          点击两个节点来创建关系
        </div>
      </div>
    </div>

    <svg class="absolute inset-0 w-full h-full pointer-events-none" style="z-index: 1;">
      <g v-for="relation in allRelations" :key="relation.id">
        <defs v-if="relation.type === 'cause'">
          <marker :id="`arrow-cause-${relation.id}`" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L0,6 L9,3 z" fill="#3B82F6" />
          </marker>
        </defs>
        <defs v-else-if="relation.type === 'effect'">
          <marker :id="`arrow-effect-${relation.id}`" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L0,6 L9,3 z" fill="#10B981" />
          </marker>
        </defs>
        <defs v-else>
          <marker :id="`arrow-compare-${relation.id}`" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
            <path d="M0,0 L0,6 L9,3 z" fill="#8B5CF6" />
          </marker>
        </defs>
        
        <line 
          :x1="getNodeX(relation.source_id)" 
          :y1="getNodeY(relation.source_id)" 
          :x2="getNodeX(relation.target_id)" 
          :y2="getNodeY(relation.target_id)"
          :stroke="getRelationColor(relation.type)"
          stroke-width="2"
          :marker-end="`url(#arrow-${relation.type}-${relation.id})`"
        />
      </g>
    </svg>

    <div 
      v-for="node in displayNodes" 
      :key="node.id"
      class="absolute cursor-move select-none"
      :style="{
        left: `${node.position_x || 100}px`,
        top: `${node.position_y || 100}px`,
        transform: 'translate(-50%, -50%)',
        zIndex: selectedNodes.includes(node.id) ? 20 : 10
      }"
      :class="{
        'ring-2 ring-blue-500': selectedNodes.includes(node.id),
        'ring-2 ring-yellow-500': isDragging
      }"
      @mousedown="startDrag($event, node)"
      @touchstart="startDrag($event, node)"
      @click="handleNodeClick(node)"
    >
      <div 
        class="bg-white rounded-lg shadow-lg border-2 min-w-48"
        :class="[
          node.is_key_node ? 'border-amber-400' : 'border-gray-200',
          selectedNodes.includes(node.id) ? 'border-blue-500' : ''
        ]"
      >
        <div class="p-3">
          <div class="flex items-center justify-between gap-2">
            <span 
              class="font-semibold text-gray-800 truncate"
              :class="node.is_key_node ? 'text-amber-800' : ''"
            >
              {{ node.title }}
            </span>
            <span v-if="node.is_key_node" class="text-amber-500 flex-shrink-0">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </span>
          </div>
          
          <div class="text-xs text-gray-500 mt-1">
            {{ formatDate(node.date) }}
          </div>
          
          <div class="mt-2 flex flex-wrap gap-1">
            <span 
              v-for="tag in node.tags" 
              :key="tag.id"
              class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs"
              :style="{ backgroundColor: tag.color + '20', color: tag.color }"
            >
              {{ tag.name }}
            </span>
          </div>
          
          <div v-if="node.branches && node.branches.length > 0" class="mt-2 text-xs text-gray-500">
            {{ countTotalBranches(node.branches) }} 个分支
          </div>
        </div>
        
        <div class="bg-gray-50 px-3 py-2 border-t border-gray-100 rounded-b-lg">
          <div class="flex justify-end gap-1">
            <button 
              @click.stop="$emit('view-node', node)"
              class="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
            >
              查看
            </button>
            <button 
              @click.stop="$emit('edit-node', node)"
              class="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded transition-colors"
            >
              编辑
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'

const store = useTimelineStore()

const props = defineProps({
  nodes: {
    type: Array,
    default: () => []
  },
  relations: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['view-node', 'edit-node'])

const graphContainer = ref(null)
const selectedNodes = ref([])
const isDragging = ref(false)
const draggingNode = ref(null)
const dragOffset = ref({ x: 0, y: 0 })

const displayNodes = computed(() => {
  return props.nodes.map((node, index) => ({
    ...node,
    position_x: node.position_x || 100 + (index % 3) * 250,
    position_y: node.position_y || 100 + Math.floor(index / 3) * 200
  }))
})

const allRelations = computed(() => {
  return props.relations || []
})

function getNodeX(nodeId) {
  const node = displayNodes.value.find(n => n.id === nodeId)
  return node?.position_x || 100
}

function getNodeY(nodeId) {
  const node = displayNodes.value.find(n => n.id === nodeId)
  return node?.position_y || 100
}

function getRelationColor(type) {
  switch (type) {
    case 'cause': return '#3B82F6'
    case 'effect': return '#10B981'
    case 'compare': return '#8B5CF6'
    default: return '#6B7280'
  }
}

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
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

function handleNodeClick(node) {
  if (isDragging.value) return
  
  if (selectedNodes.value.includes(node.id)) {
    selectedNodes.value = selectedNodes.value.filter(id => id !== node.id)
  } else {
    if (selectedNodes.value.length >= 2) {
      selectedNodes.value.shift()
    }
    selectedNodes.value.push(node.id)
  }
}

function clearSelection() {
  selectedNodes.value = []
}

async function createRelation(type) {
  if (selectedNodes.value.length !== 2) return
  
  const sourceId = selectedNodes.value[0]
  const targetId = selectedNodes.value[1]
  
  await store.createRelation(sourceId, targetId, type)
  clearSelection()
}

function startDrag(event, node) {
  event.preventDefault()
  
  const clientX = event.touches ? event.touches[0].clientX : event.clientX
  const clientY = event.touches ? event.touches[0].clientY : event.clientY
  
  const nodeElement = event.currentTarget
  const rect = nodeElement.getBoundingClientRect()
  
  dragOffset.value = {
    x: clientX - rect.left - rect.width / 2,
    y: clientY - rect.top - rect.height / 2
  }
  
  draggingNode.value = node
  isDragging.value = true
  
  document.addEventListener('mousemove', handleDragMove)
  document.addEventListener('mouseup', handleDragEnd)
  document.addEventListener('touchmove', handleDragMove)
  document.addEventListener('touchend', handleDragEnd)
}

function handleDragMove(event) {
  if (!isDragging.value || !draggingNode.value) return
  
  const clientX = event.touches ? event.touches[0].clientX : event.clientX
  const clientY = event.touches ? event.touches[0].clientY : event.clientY
  
  const containerRect = graphContainer.value.getBoundingClientRect()
  
  const newX = clientX - containerRect.left - dragOffset.value.x
  const newY = clientY - containerRect.top - dragOffset.value.y
  
  const node = store.nodes.find(n => n.id === draggingNode.value.id)
  if (node) {
    node.position_x = newX
    node.position_y = newY
  }
}

async function handleDragEnd() {
  if (draggingNode.value) {
    await store.updateNodePosition(draggingNode.value.id, {
      position_x: draggingNode.value.position_x,
      position_y: draggingNode.value.position_y
    })
  }
  
  isDragging.value = false
  draggingNode.value = null
  
  document.removeEventListener('mousemove', handleDragMove)
  document.removeEventListener('mouseup', handleDragEnd)
  document.removeEventListener('touchmove', handleDragMove)
  document.removeEventListener('touchend', handleDragEnd)
}

onUnmounted(() => {
  document.removeEventListener('mousemove', handleDragMove)
  document.removeEventListener('mouseup', handleDragEnd)
  document.removeEventListener('touchmove', handleDragMove)
  document.removeEventListener('touchend', handleDragEnd)
})
</script>

<style scoped>
.graph-view {
  width: 100%;
  height: 100%;
  min-height: 600px;
  background-color: #F9FAFB;
  background-image: 
    radial-gradient(circle, #D1D5DB 1px, transparent 1px);
  background-size: 20px 20px;
  overflow: auto;
  position: relative;
}
</style>
