<template>
  <div 
    ref="graphContainer"
    class="graph-view relative"
    :class="{ 'panning': isPanning }"
    @mousedown="handleCanvasMouseDown"
    @mousemove="handleCanvasMouseMove"
    @mouseup="handleCanvasMouseUp"
    @mouseleave="handleCanvasMouseUp"
    @wheel="handleWheel"
    @keydown="handleKeyDown"
    tabindex="0"
  >
    <div class="absolute top-2 right-2 z-20 flex flex-col gap-2">
      <div class="bg-white rounded-lg shadow p-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-medium text-gray-700">缩放</span>
          <span class="text-xs text-gray-500">{{ Math.round(scale * 100) }}%</span>
        </div>
        <div class="flex gap-1">
          <button 
            @click="zoomIn"
            class="flex-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            +
          </button>
          <button 
            @click="zoomOut"
            class="flex-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            -
          </button>
          <button 
            @click="resetView"
            class="flex-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            重置
          </button>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow p-3">
        <h3 class="text-sm font-medium text-gray-700 mb-2">图例</h3>
        <div class="space-y-1.5 text-xs">
          <div class="flex items-center gap-2">
            <div class="w-5 h-0.5 bg-blue-500"></div>
            <span class="text-gray-600">因果关系</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-5 h-0.5 bg-green-500"></div>
            <span class="text-gray-600">影响关系</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="w-5 h-0.5 bg-purple-500"></div>
            <span class="text-gray-600">对比关系</span>
          </div>
        </div>
      </div>
      
      <div class="bg-white rounded-lg shadow p-3">
        <h3 class="text-sm font-medium text-gray-700 mb-2">创建关系</h3>
        <div v-if="selectedNodeIds.length >= 2" class="space-y-2">
          <p class="text-xs text-gray-600">已选择 {{ selectedNodeIds.length }} 个节点</p>
          <div v-if="connectionStartNode && connectionStartNode.id !== selectedNodeIds[selectedNodeIds.length - 1]" class="flex gap-1">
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
          按住Shift点击选择多个节点
        </div>
      </div>

      <div class="bg-white rounded-lg shadow p-3" v-if="selectedNodeIds.length > 0">
        <h3 class="text-sm font-medium text-gray-700 mb-2">批量操作 ({{ selectedNodeIds.length }})</h3>
        <div class="space-y-2">
          <button 
            @click="showBatchDeleteModal = true"
            class="w-full px-2 py-1.5 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
          >
            删除选中
          </button>
          <button 
            @click="showBatchTagModal = true"
            class="w-full px-2 py-1.5 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            设置标签
          </button>
          <button 
            @click="showCreateGroupModal = true"
            class="w-full px-2 py-1.5 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
          >
            创建分组
          </button>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow p-3">
        <button 
          @click="runForceLayout"
          :disabled="isLayoutRunning"
          class="w-full px-3 py-2 text-sm bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:bg-gray-400 transition-colors"
        >
          {{ isLayoutRunning ? '布局中...' : '自动布局' }}
        </button>
        <p class="text-xs text-gray-500 mt-2 text-center">
          使用力导向算法自动排列节点
        </p>
      </div>

      <div class="bg-white rounded-lg shadow p-3">
        <h3 class="text-sm font-medium text-gray-700 mb-2">快捷键</h3>
        <div class="text-xs text-gray-500 space-y-1">
          <div>Delete: 删除选中</div>
          <div>Ctrl+Z: 撤销</div>
          <div>Ctrl+Y: 重做</div>
          <div>Ctrl+滚轮: 缩放</div>
          <div>Shift+点击: 多选</div>
        </div>
      </div>
    </div>

    <svg 
      ref="svgRef"
      class="absolute inset-0 w-full h-full"
      style="z-index: 1; overflow: visible;"
      :style="{ 
        transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
        transformOrigin: '0 0'
      }"
    >
      <defs>
        <marker v-if="allRelations.length > 0" id="arrow-cause" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L9,3 z" fill="#3B82F6" />
        </marker>
        <marker v-if="allRelations.length > 0" id="arrow-effect" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L9,3 z" fill="#10B981" />
        </marker>
        <marker v-if="allRelations.length > 0" id="arrow-compare" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L9,3 z" fill="#8B5CF6" />
        </marker>
      </defs>

      <g v-for="group in displayGroups" :key="'group-bg-' + group.id">
        <rect 
          v-if="!group.is_collapsed && group.bounds"
          :x="group.bounds.minX - 20"
          :y="group.bounds.minY - 30"
          :width="group.bounds.maxX - group.bounds.minX + 40"
          :height="group.bounds.maxY - group.bounds.minY + 60"
          :fill="group.color + '15'"
          :stroke="group.color"
          stroke-width="2"
          rx="8"
          class="group-background"
          :class="{ 'group-collapsed': group.is_collapsed }"
          @click="toggleGroupCollapse(group)"
          style="cursor: pointer;"
        />
        <text 
          v-if="!group.is_collapsed && group.bounds"
          :x="group.bounds.minX - 15"
          :y="group.bounds.minY - 38"
          :fill="group.color"
          font-size="12"
          font-weight="bold"
          class="group-label"
        >
          {{ group.name }} ({{ group.node_ids?.length || 0 }})
        </text>
      </g>

      <line 
        v-for="(line, index) in alignmentLines"
        :key="'align-' + index"
        :x1="line.x1"
        :y1="line.y1"
        :x2="line.x2"
        :y2="line.y2"
        stroke="#EF4444"
        stroke-width="1"
        stroke-dasharray="5,5"
        class="alignment-line"
      />

      <g 
        v-for="relation in allRelations" 
        :key="relation.id"
        class="relation-line"
        :class="{ 
          'relation-hovered': hoveredRelation?.id === relation.id,
          'relation-selected': selectedRelation?.id === relation.id 
        }"
        @mouseenter="hoverRelation(relation)"
        @mouseleave="unhoverRelation"
        @click="showRelationDetail(relation)"
      >
        <path 
          v-if="useCurvedLines"
          :d="getCurvePath(relation)"
          :stroke="getRelationColor(relation.type)"
          :stroke-width="hoveredRelation?.id === relation.id ? 5 : 3"
          :marker-end="`url(#arrow-${relation.type})`"
          :opacity="hoveredRelation?.id === relation.id ? 1 : 0.6"
          fill="none"
          class="transition-all duration-200"
          style="pointer-events: stroke;"
        />
        <line 
          v-else
          :x1="getNodeX(relation.source_id)" 
          :y1="getNodeY(relation.source_id)" 
          :x2="getNodeX(relation.target_id)" 
          :y2="getNodeY(relation.target_id)"
          :stroke="getRelationColor(relation.type)"
          :stroke-width="hoveredRelation?.id === relation.id ? 5 : 3"
          :marker-end="`url(#arrow-${relation.type})`"
          :opacity="hoveredRelation?.id === relation.id ? 1 : 0.6"
          class="transition-all duration-200"
          style="pointer-events: stroke;"
        />
        <line 
          :x1="getNodeX(relation.source_id)" 
          :y1="getNodeY(relation.source_id)" 
          :x2="getNodeX(relation.target_id)" 
          :y2="getNodeY(relation.target_id)"
          stroke="transparent"
          stroke-width="20"
          style="pointer-events: stroke; cursor: pointer;"
        />
      </g>

      <rect 
        v-if="isBoxSelecting"
        :x="Math.min(boxSelectStart.x, boxSelectEnd.x)"
        :y="Math.min(boxSelectStart.y, boxSelectEnd.y)"
        :width="Math.abs(boxSelectEnd.x - boxSelectStart.x)"
        :height="Math.abs(boxSelectEnd.y - boxSelectStart.y)"
        fill="rgba(59, 130, 246, 0.1)"
        stroke="#3B82F6"
        stroke-width="1"
        stroke-dasharray="4,4"
        class="box-selection"
      />
    </svg>

    <div 
      ref="nodesContainer"
      class="absolute inset-0"
      style="z-index: 10; pointer-events: none;"
    >
      <div 
        v-for="node in displayNodes" 
        :key="node.id"
        class="absolute cursor-move select-none pointer-events-auto"
        :style="{
          left: `${getNodeX(node.id) + pan.x}px`,
          top: `${getNodeY(node.id) + pan.y}px`,
          transform: `translate(-50%, -50%) scale(${scale * getNodeScale(node)})`,
          transformOrigin: 'center center',
          zIndex: selectedNodeIds.includes(node.id) ? 20 : 10
        }"
        :class="{
          'ring-2 ring-blue-500': selectedNodeIds.includes(node.id),
          'ring-2 ring-yellow-500': isDragging && draggingNodeIds.includes(node.id),
          'dragging': isDragging && draggingNodeIds.includes(node.id)
        }"
        @mousedown="startDrag($event, node)"
        @click="handleNodeClick(node, $event)"
      >
        <div 
          class="bg-white rounded-lg shadow-lg border-2 min-w-48"
          :class="[
            node.is_key_node ? 'border-amber-400' : 'border-gray-200',
            selectedNodeIds.includes(node.id) ? 'border-blue-500' : ''
          ]"
          :style="{
            borderLeftColor: node.color || '#3B82F6',
            borderLeftWidth: '4px'
          }"
        >
          <div class="p-3">
            <div class="flex justify-between items-start">
              <div class="flex-1 min-w-0">
                <div class="flex items-center space-x-2">
                  <span 
                    class="font-semibold text-gray-800 truncate"
                    :class="node.is_key_node ? 'text-amber-800' : ''"
                  >
                    {{ node.title }}
                  </span>
                  <span v-if="node.is_key_node" class="text-amber-500 flex-shrink-0">
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.922-.755 1.688-1.538 1.118l-2.8-2.034a1 1 0 00-1.176 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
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
                @click.stop="showNodeStyleModal = true; editingNode = node"
                class="px-2 py-1 text-xs text-purple-600 hover:bg-purple-50 rounded transition-colors"
              >
                样式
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

    <div 
      v-if="hoveredRelation"
      class="absolute z-30 bg-white rounded-lg shadow-lg border border-gray-200 p-3 pointer-events-none"
      :style="{
        left: `${hoverPosition.x + 15}px`,
        top: `${hoverPosition.y + 15}px`
      }"
    >
      <div class="text-xs space-y-1">
        <div class="font-medium text-gray-800">
          关系: {{ getRelationTypeLabel(hoveredRelation.type) }}
        </div>
        <div class="text-gray-600">
          从: {{ getNodeTitle(hoveredRelation.source_id) }}
        </div>
        <div class="text-gray-600">
          到: {{ getNodeTitle(hoveredRelation.target_id) }}
        </div>
        <div class="text-gray-400 text-xs mt-1">
          点击查看详情
        </div>
      </div>
    </div>

    <div 
      v-if="showRelationDetailModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showRelationDetailModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">关系详情</h3>
        
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">关系类型</label>
            <select 
              v-model="editingRelationType"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="cause">因果</option>
              <option value="effect">影响</option>
              <option value="compare">对比</option>
            </select>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">源节点</label>
            <p class="text-gray-800">{{ getNodeTitle(selectedRelation?.source_id) }}</p>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">目标节点</label>
            <p class="text-gray-800">{{ getNodeTitle(selectedRelation?.target_id) }}</p>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">创建时间</label>
            <p class="text-gray-600">{{ selectedRelation ? formatDateTime(selectedRelation.created_at) : '' }}</p>
          </div>

          <div class="flex items-center gap-3">
            <label class="block text-sm font-medium text-gray-700">连线样式</label>
            <button 
              @click="useCurvedLines = !useCurvedLines"
              :class="[
                'px-3 py-1 text-sm rounded transition-colors',
                useCurvedLines ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
              ]"
            >
              {{ useCurvedLines ? '曲线' : '直线' }}
            </button>
          </div>
        </div>
        
        <div class="flex justify-between items-center mt-6 pt-4 border-t">
          <button 
            @click="confirmDeleteRelation"
            class="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            删除关系
          </button>
          <div class="flex gap-2">
            <button 
              @click="showRelationDetailModal = false"
              class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition-colors"
            >
              取消
            </button>
            <button 
              @click="saveRelationType"
              class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </div>

    <div 
      v-if="showDeleteConfirm"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showDeleteConfirm = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">确认删除</h3>
        <p class="text-gray-600 mb-6">
          确定要删除这个 {{ getRelationTypeLabel(selectedRelation?.type) }} 关系吗？
        </p>
        <div class="flex justify-end gap-3">
          <button 
            @click="showDeleteConfirm = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="executeDeleteRelation"
            :disabled="store.loading"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {{ store.loading ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showBatchDeleteModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showBatchDeleteModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">确认批量删除</h3>
        <p class="text-gray-600 mb-6">
          确定要删除选中的 {{ selectedNodeIds.length }} 个节点吗？此操作不可撤销。
        </p>
        <div class="flex justify-end gap-3">
          <button 
            @click="showBatchDeleteModal = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="executeBatchDelete"
            :disabled="store.loading"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            {{ store.loading ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showBatchTagModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showBatchTagModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">设置标签</h3>
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-2">输入标签（用逗号分隔）</label>
          <input 
            v-model="batchTagInput"
            type="text"
            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="例如: 工作, 重要, 待办"
          />
        </div>
        <div class="flex justify-end gap-3">
          <button 
            @click="showBatchTagModal = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="executeBatchTagUpdate"
            :disabled="store.loading"
            class="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            确认设置
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showCreateGroupModal"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showCreateGroupModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">创建分组</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">分组名称</label>
            <input 
              v-model="newGroupName"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="输入分组名称"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">分组颜色</label>
            <input 
              v-model="newGroupColor"
              type="color"
              class="w-full h-10 border border-gray-300 rounded-md cursor-pointer"
            />
          </div>
        </div>
        <div class="flex justify-end gap-3 mt-6">
          <button 
            @click="showCreateGroupModal = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="executeCreateGroup"
            :disabled="store.loading || !newGroupName"
            class="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-400 text-white rounded-lg transition-colors"
          >
            创建分组
          </button>
        </div>
      </div>
    </div>

    <div 
      v-if="showNodeStyleModal && editingNode"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click.self="showNodeStyleModal = false"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-medium text-gray-900 mb-4">节点样式 - {{ editingNode.title }}</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">节点颜色</label>
            <input 
              v-model="nodeStyleColor"
              type="color"
              class="w-full h-10 border border-gray-300 rounded-md cursor-pointer"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">节点大小</label>
            <div class="flex items-center gap-3">
              <input 
                v-model.number="nodeStyleSize"
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                class="flex-1"
              />
              <span class="text-sm text-gray-600 w-12 text-right">{{ Math.round(nodeStyleSize * 100) }}%</span>
            </div>
          </div>
        </div>
        <div class="flex justify-end gap-3 mt-6">
          <button 
            @click="showNodeStyleModal = false"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            @click="resetNodeStyle"
            class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
          >
            重置
          </button>
          <button 
            @click="saveNodeStyle"
            class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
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
  },
  groups: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['view-node', 'edit-node', 'group-change'])

const graphContainer = ref(null)
const svgRef = ref(null)

const selectedNodeIds = ref([])
const draggingNodeIds = ref([])
const isDragging = ref(false)
const dragOffset = ref({ x: 0, y: 0 })

const scale = ref(1)
const pan = ref({ x: 0, y: 0 })
const isPanning = ref(false)
const panStart = ref({ x: 0, y: 0 })

const hoveredRelation = ref(null)
const hoverPosition = ref({ x: 0, y: 0 })
const selectedRelation = ref(null)
const editingRelationType = ref('compare')
const showRelationDetailModal = ref(false)
const showDeleteConfirm = ref(false)

const isLayoutRunning = ref(false)

const nodePositions = ref({})

const isBoxSelecting = ref(false)
const boxSelectStart = ref({ x: 0, y: 0 })
const boxSelectEnd = ref({ x: 0, y: 0 })

const alignmentLines = ref([])
const SNAP_DISTANCE = 10

const useCurvedLines = ref(false)

const showBatchDeleteModal = ref(false)
const showBatchTagModal = ref(false)
const batchTagInput = ref('')

const showCreateGroupModal = ref(false)
const newGroupName = ref('')
const newGroupColor = ref('#8B5CF6')

const showNodeStyleModal = ref(false)
const editingNode = ref(null)
const nodeStyleColor = ref('#3B82F6')
const nodeStyleSize = ref(1)

const connectionStartNode = ref(null)

const displayNodes = computed(() => {
  return props.nodes.map((node, index) => ({
    ...node,
    position_x: getNodePosition(node.id, index).x,
    position_y: getNodePosition(node.id, index).y
  }))
})

const allRelations = computed(() => {
  return props.relations || []
})

const displayGroups = computed(() => {
  const groups = props.groups || []
  return groups.map(group => {
    const enrichedGroup = { ...group }
    const nodesInGroup = props.nodes.filter(n => group.node_ids?.includes(n.id))
    
    if (nodesInGroup.length > 0) {
      const positions = nodesInGroup.map(n => nodePositions.value[n.id] || { x: 0, y: 0 })
      enrichedGroup.bounds = {
        minX: Math.min(...positions.map(p => p.x)),
        minY: Math.min(...positions.map(p => p.y)),
        maxX: Math.max(...positions.map(p => p.x)),
        maxY: Math.max(...positions.map(p => p.y))
      }
    }
    
    return enrichedGroup
  })
})

function getNodePosition(nodeId, index) {
  if (nodePositions.value[nodeId]) {
    return nodePositions.value[nodeId]
  }
  
  const defaultX = 100 + (index % 3) * 280
  const defaultY = 100 + Math.floor(index / 3) * 220
  
  const node = props.nodes.find(n => n.id === nodeId)
  if (node && node.position_x !== null && node.position_x !== undefined) {
    nodePositions.value[nodeId] = {
      x: node.position_x,
      y: node.position_y || defaultY
    }
    return nodePositions.value[nodeId]
  }
  
  nodePositions.value[nodeId] = { x: defaultX, y: defaultY }
  return nodePositions.value[nodeId]
}

function getNodeX(nodeId) {
  const pos = nodePositions.value[nodeId]
  return pos?.x || 100
}

function getNodeY(nodeId) {
  const pos = nodePositions.value[nodeId]
  return pos?.y || 100
}

function getNodeTitle(nodeId) {
  const node = props.nodes.find(n => n.id === nodeId)
  return node?.title || '未知节点'
}

function getNodeScale(node) {
  return node.size || 1
}

function getRelationColor(type) {
  switch (type) {
    case 'cause': return '#3B82F6'
    case 'effect': return '#10B981'
    case 'compare': return '#8B5CF6'
    default: return '#6B7280'
  }
}

function getRelationTypeLabel(type) {
  switch (type) {
    case 'cause': return '因果'
    case 'effect': return '影响'
    case 'compare': return '对比'
    default: return '未知'
  }
}

function getCurvePath(relation) {
  const x1 = getNodeX(relation.source_id)
  const y1 = getNodeY(relation.source_id)
  const x2 = getNodeX(relation.target_id)
  const y2 = getNodeY(relation.target_id)
  
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.sqrt(dx * dx + dy * dy) || 1
  
  const midX = (x1 + x2) / 2
  const midY = (y1 + y2) / 2
  
  const offsetX = -dy / dist * 50
  const offsetY = dx / dist * 50
  
  const cpX = midX + offsetX
  const cpY = midY + offsetY
  
  return `M ${x1} ${y1} Q ${cpX} ${cpY} ${x2} ${y2}`
}

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

function formatDateTime(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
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

function handleNodeClick(node, event) {
  if (isDragging.value || isBoxSelecting.value) return
  
  if (event.shiftKey) {
    if (selectedNodeIds.value.includes(node.id)) {
      selectedNodeIds.value = selectedNodeIds.value.filter(id => id !== node.id)
    } else {
      selectedNodeIds.value.push(node.id)
    }
  } else {
    selectedNodeIds.value = [node.id]
  }
}

function clearSelection() {
  selectedNodeIds.value = []
  connectionStartNode.value = null
}

function hoverRelation(relation) {
  hoveredRelation.value = relation
}

function unhoverRelation() {
  hoveredRelation.value = null
}

function showRelationDetail(relation) {
  selectedRelation.value = relation
  editingRelationType.value = relation.type
  showRelationDetailModal.value = true
}

function confirmDeleteRelation() {
  showRelationDetailModal.value = false
  showDeleteConfirm.value = true
}

async function executeDeleteRelation() {
  if (!selectedRelation.value) return
  
  const success = await store.deleteRelation(selectedRelation.value.id)
  if (success) {
    showDeleteConfirm.value = false
    selectedRelation.value = null
  }
}

async function saveRelationType() {
  if (!selectedRelation.value) return
  
  await store.updateRelationType(selectedRelation.value.id, editingRelationType.value)
  showRelationDetailModal.value = false
}

function getEventClient(event) {
  if (event.touches && event.touches.length > 0) {
    return { x: event.touches[0].clientX, y: event.touches[0].clientY }
  }
  return { x: event.clientX, y: event.clientY }
}

function handleCanvasMouseDown(event) {
  const client = getEventClient(event)
  
  if (event.target === svgRef.value || event.target === graphContainer.value || event.target.classList.contains('graph-view')) {
    if (event.shiftKey) {
      isBoxSelecting.value = true
      boxSelectStart.value = {
        x: (client.x - pan.value.x) / scale.value,
        y: (client.y - pan.value.y) / scale.value
      }
      boxSelectEnd.value = { ...boxSelectStart.value }
      event.preventDefault()
    } else if (event.button === 0 && !event.shiftKey) {
      isPanning.value = true
      panStart.value = {
        x: client.x - pan.value.x,
        y: client.y - pan.value.y
      }
      event.preventDefault()
    }
  }
}

function handleCanvasMouseMove(event) {
  const client = getEventClient(event)
  
  if (isPanning.value) {
    pan.value = {
      x: client.x - panStart.value.x,
      y: client.y - panStart.value.y
    }
  }
  
  if (isBoxSelecting.value) {
    boxSelectEnd.value = {
      x: (client.x - pan.value.x) / scale.value,
      y: (client.y - pan.value.y) / scale.value
    }
  }
  
  if (hoveredRelation.value) {
    const rect = graphContainer.value?.getBoundingClientRect()
    if (rect) {
      hoverPosition.value = {
        x: client.x - rect.left,
        y: client.y - rect.top
      }
    }
  }
}

function handleCanvasMouseUp(event) {
  if (isBoxSelecting.value) {
    const minX = Math.min(boxSelectStart.value.x, boxSelectEnd.value.x)
    const maxX = Math.max(boxSelectStart.value.x, boxSelectEnd.value.x)
    const minY = Math.min(boxSelectStart.value.y, boxSelectEnd.value.y)
    const maxY = Math.max(boxSelectStart.value.y, boxSelectEnd.value.y)
    
    const selectedInBox = []
    for (const node of displayNodes.value) {
      const x = getNodeX(node.id)
      const y = getNodeY(node.id)
      if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
        selectedInBox.push(node.id)
      }
    }
    
    if (selectedInBox.length > 0) {
      selectedNodeIds.value = [...new Set([...selectedNodeIds.value, ...selectedInBox])]
    }
  }
  
  isPanning.value = false
  isBoxSelecting.value = false
}

function handleWheel(event) {
  event.preventDefault()
  
  const isCtrlPressed = event.ctrlKey || event.metaKey
  const delta = event.deltaY > 0 ? 0.9 : 1.1
  const newScale = Math.max(0.3, Math.min(3, scale.value * delta))
  
  const rect = graphContainer.value?.getBoundingClientRect()
  if (rect) {
    const mouseX = event.clientX - rect.left
    const mouseY = event.clientY - rect.top
    
    pan.value = {
      x: mouseX - (mouseX - pan.value.x) * (newScale / scale.value),
      y: mouseY - (mouseY - pan.value.y) * (newScale / scale.value)
    }
  }
  
  scale.value = newScale
}

function zoomIn() {
  scale.value = Math.min(3, scale.value * 1.2)
}

function zoomOut() {
  scale.value = Math.max(0.3, scale.value / 1.2)
}

function resetView() {
  scale.value = 1
  pan.value = { x: 0, y: 0 }
}

function startDrag(event, node) {
  event.preventDefault()
  event.stopPropagation()
  
  const client = getEventClient(event)
  
  const nodeX = getNodeX(node.id)
  const nodeY = getNodeY(node.id)
  
  const screenNodeX = nodeX * scale.value + pan.value.x
  const screenNodeY = nodeY * scale.value + pan.value.y
  
  dragOffset.value = {
    x: client.x - screenNodeX,
    y: client.y - screenNodeY
  }
  
  if (selectedNodeIds.value.includes(node.id)) {
    draggingNodeIds.value = [...selectedNodeIds.value]
  } else {
    selectedNodeIds.value = [node.id]
    draggingNodeIds.value = [node.id]
  }
  
  const actionType = draggingNodeIds.value.length > 1 ? 'moveNodes' : 'updatePosition'
  store.startContinuousAction(actionType, { 
    nodeIds: [...draggingNodeIds.value] 
  })
  
  isDragging.value = true
  alignmentLines.value = []
  
  document.addEventListener('mousemove', handleDragMove)
  document.addEventListener('mouseup', handleDragEnd)
}

function handleDragMove(event) {
  if (!isDragging.value || draggingNodeIds.value.length === 0) return
  
  if (event.cancelable) {
    event.preventDefault()
  }
  
  const client = getEventClient(event)
  
  const screenX = client.x - dragOffset.value.x
  const screenY = client.y - dragOffset.value.y
  
  const canvasX = (screenX - pan.value.x) / scale.value
  const canvasY = (screenY - pan.value.y) / scale.value
  
  const primaryNodeId = draggingNodeIds.value[0]
  const primaryNode = displayNodes.value.find(n => n.id === primaryNodeId)
  const originalPrimaryX = getNodeX(primaryNodeId)
  const originalPrimaryY = getNodeY(primaryNodeId)
  
  const dx = canvasX - originalPrimaryX
  const dy = canvasY - originalPrimaryY
  
  const newPositions = {}
  for (const nodeId of draggingNodeIds.value) {
    const originalX = getNodeX(nodeId)
    const originalY = getNodeY(nodeId)
    newPositions[nodeId] = {
      x: originalX + dx,
      y: originalY + dy
    }
  }
  
  alignmentLines.value = calculateAlignmentLines(primaryNodeId, newPositions)
  
  let snapDx = 0
  let snapDy = 0
  
  for (const line of alignmentLines.value) {
    if (line.type === 'horizontal' && Math.abs(line.y - newPositions[primaryNodeId].y) < SNAP_DISTANCE) {
      snapDy = line.y - newPositions[primaryNodeId].y
    }
    if (line.type === 'vertical' && Math.abs(line.x - newPositions[primaryNodeId].x) < SNAP_DISTANCE) {
      snapDx = line.x - newPositions[primaryNodeId].x
    }
  }
  
  for (const nodeId of draggingNodeIds.value) {
    nodePositions.value[nodeId] = {
      x: newPositions[nodeId].x + snapDx,
      y: newPositions[nodeId].y + snapDy
    }
  }
}

function calculateAlignmentLines(movingNodeId, newPositions) {
  const lines = []
  const otherNodes = displayNodes.value.filter(n => !draggingNodeIds.value.includes(n.id))
  
  const movingNodePos = newPositions[movingNodeId]
  
  for (const otherNode of otherNodes) {
    const otherX = getNodeX(otherNode.id)
    const otherY = getNodeY(otherNode.id)
    
    if (Math.abs(movingNodePos.x - otherX) < SNAP_DISTANCE * 3) {
      lines.push({
        type: 'vertical',
        x: otherX,
        y1: Math.min(movingNodePos.y, otherY) - 100,
        y2: Math.max(movingNodePos.y, otherY) + 100
      })
    }
    
    if (Math.abs(movingNodePos.y - otherY) < SNAP_DISTANCE * 3) {
      lines.push({
        type: 'horizontal',
        y: otherY,
        x1: Math.min(movingNodePos.x, otherX) - 100,
        x2: Math.max(movingNodePos.x, otherX) + 100
      })
    }
  }
  
  return lines
}

async function handleDragEnd() {
  alignmentLines.value = []
  
  for (const nodeId of draggingNodeIds.value) {
    await store.updateNodePosition(nodeId, {
      position_x: nodePositions.value[nodeId]?.x || getNodeX(nodeId),
      position_y: nodePositions.value[nodeId]?.y || getNodeY(nodeId)
    })
  }
  
  store.endContinuousAction()
  
  isDragging.value = false
  draggingNodeIds.value = []
  
  document.removeEventListener('mousemove', handleDragMove)
  document.removeEventListener('mouseup', handleDragEnd)
}

async function createRelation(type) {
  if (selectedNodeIds.value.length < 2) return
  
  const sourceId = selectedNodeIds.value[0]
  const targetId = selectedNodeIds.value[selectedNodeIds.value.length - 1]
  
  if (sourceId === targetId) return
  
  await store.createRelation(sourceId, targetId, type)
}

async function runForceLayout() {
  if (isLayoutRunning.value || props.nodes.length === 0) return
  
  isLayoutRunning.value = true
  
  const nodes = [...props.nodes]
  const relations = [...allRelations.value]
  
  const width = 800
  const height = 600
  const nodeRadius = 60
  
  const k = 200
  
  const forces = {}
  const velocities = {}
  
  nodes.forEach((node, index) => {
    if (!nodePositions.value[node.id]) {
      nodePositions.value[node.id] = {
        x: 100 + (index % 3) * 280,
        y: 100 + Math.floor(index / 3) * 220
      }
    }
    forces[node.id] = { x: 0, y: 0 }
    velocities[node.id] = { x: 0, y: 0 }
  })
  
  const iterations = 100
  let iter = 0
  
  function step() {
    if (iter >= iterations) {
      isLayoutRunning.value = false
      saveAllPositions()
      return
    }
    
    nodes.forEach(nodeA => {
      forces[nodeA.id] = { x: 0, y: 0 }
      
      nodes.forEach(nodeB => {
        if (nodeA.id !== nodeB.id) {
          const dx = nodePositions.value[nodeB.id].x - nodePositions.value[nodeA.id].x
          const dy = nodePositions.value[nodeB.id].y - nodePositions.value[nodeA.id].y
          const dist = Math.sqrt(dx * dx + dy * dy) || 1
          
          const repulsion = -(k * k) / dist
          forces[nodeA.id].x += (dx / dist) * repulsion
          forces[nodeA.id].y += (dy / dist) * repulsion
        }
      })
    })
    
    relations.forEach(relation => {
      const source = nodePositions.value[relation.source_id]
      const target = nodePositions.value[relation.target_id]
      
      if (source && target) {
        const dx = target.x - source.x
        const dy = target.y - source.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        
        const attraction = (dist - 150) * 0.1
        
        forces[relation.source_id].x += (dx / dist) * attraction
        forces[relation.source_id].y += (dy / dist) * attraction
        forces[relation.target_id].x -= (dx / dist) * attraction
        forces[relation.target_id].y -= (dy / dist) * attraction
      }
    })
    
    const centerX = width / 2
    const centerY = height / 2
    
    nodes.forEach(node => {
      const dx = centerX - nodePositions.value[node.id].x
      const dy = centerY - nodePositions.value[node.id].y
      forces[node.id].x += dx * 0.01
      forces[node.id].y += dy * 0.01
    })
    
    const damping = 0.9
    
    nodes.forEach(node => {
      velocities[node.id].x = (velocities[node.id].x + forces[node.id].x) * damping
      velocities[node.id].y = (velocities[node.id].y + forces[node.id].y) * damping
      
      nodePositions.value[node.id].x += velocities[node.id].x
      nodePositions.value[node.id].y += velocities[node.id].y
      
      nodePositions.value[node.id].x = Math.max(nodeRadius, Math.min(width - nodeRadius, nodePositions.value[node.id].x))
      nodePositions.value[node.id].y = Math.max(nodeRadius, Math.min(height - nodeRadius, nodePositions.value[node.id].y))
    })
    
    iter++
    
    nextTick()
    setTimeout(step, 16)
  }
  
  step()
}

async function saveAllPositions() {
  for (const node of props.nodes) {
    if (nodePositions.value[node.id]) {
      await store.updateNodePosition(node.id, nodePositions.value[node.id])
    }
  }
}

async function executeBatchDelete() {
  if (selectedNodeIds.value.length === 0) return
  
  await store.batchDeleteNodes(selectedNodeIds.value)
  showBatchDeleteModal.value = false
  selectedNodeIds.value = []
}

async function executeBatchTagUpdate() {
  if (selectedNodeIds.value.length === 0) return
  
  const tags = batchTagInput.value.split(',').map(t => t.trim()).filter(t => t)
  await store.batchUpdateNodesTags(selectedNodeIds.value, tags)
  showBatchTagModal.value = false
  batchTagInput.value = ''
}

async function executeCreateGroup() {
  if (selectedNodeIds.value.length === 0 || !newGroupName.value) return
  
  await store.createGroup({
    name: newGroupName.value,
    color: newGroupColor.value,
    node_ids: [...selectedNodeIds.value]
  })
  
  showCreateGroupModal.value = false
  newGroupName.value = ''
  newGroupColor.value = '#8B5CF6'
  emit('group-change')
}

function toggleGroupCollapse(group) {
  store.updateGroup(group.id, { is_collapsed: !group.is_collapsed })
}

function resetNodeStyle() {
  nodeStyleColor.value = '#3B82F6'
  nodeStyleSize.value = 1
}

async function saveNodeStyle() {
  if (!editingNode.value) return
  
  await store.updateNodeStyle(editingNode.value.id, {
    color: nodeStyleColor.value,
    size: nodeStyleSize.value
  })
  
  showNodeStyleModal.value = false
  editingNode.value = null
}

function handleKeyDown(event) {
  if (event.key === 'Delete' || event.key === 'Backspace') {
    if (selectedNodeIds.value.length > 0 && !event.target.matches('input, textarea')) {
      event.preventDefault()
      showBatchDeleteModal.value = true
    }
    return
  }
  
  if ((event.ctrlKey || event.metaKey) && event.key === 'z') {
    event.preventDefault()
    if (store.canUndo()) {
      store.undo()
    }
    return
  }
  
  if ((event.ctrlKey || event.metaKey) && (event.key === 'y' || (event.key === 'z' && event.shiftKey))) {
    event.preventDefault()
    if (store.canRedo()) {
      store.redo()
    }
    return
  }
  
  if (event.key === 'Escape') {
    clearSelection()
    return
  }
}

watch(() => showNodeStyleModal.value, (val) => {
  if (val && editingNode.value) {
    nodeStyleColor.value = editingNode.value.color || '#3B82F6'
    nodeStyleSize.value = editingNode.value.size || 1
  }
})

onMounted(() => {
  props.nodes.forEach((node, index) => {
    getNodePosition(node.id, index)
  })
  
  if (graphContainer.value) {
    graphContainer.value.focus()
  }
})

onUnmounted(() => {
  document.removeEventListener('mousemove', handleDragMove)
  document.removeEventListener('mouseup', handleDragEnd)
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
  overflow: hidden;
  position: relative;
  outline: none;
}

.panning {
  cursor: grabbing;
}

.relation-line {
  cursor: pointer;
}

.relation-hovered line,
.relation-hovered path {
  filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.3));
}

.relation-selected line,
.relation-selected path {
  filter: drop-shadow(0 0 4px rgba(59, 130, 246, 0.6));
}

.alignment-line {
  pointer-events: none;
}

.box-selection {
  pointer-events: none;
}

.dragging {
  opacity: 0.8;
}

.group-background {
  transition: fill 0.2s ease;
}

.group-background:hover {
  fill-opacity: 0.2;
}

.group-label {
  pointer-events: none;
  user-select: none;
}
</style>
