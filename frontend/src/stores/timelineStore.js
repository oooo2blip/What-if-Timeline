import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { nodesApi, branchesApi, tagsApi, searchApi, pathsApi, relationsApi, snapshotsApi, groupsApi, batchApi } from '../api'

export const useTimelineStore = defineStore('timeline', () => {
  const nodes = ref([])
  const currentNode = ref(null)
  const currentBranchPath = ref([])
  const tags = ref([])
  const searchResults = ref({ nodes: [], branches: [] })
  const loading = ref(false)
  const error = ref(null)
  
  const paths = ref([])
  const currentPath = ref(null)
  const viewMode = ref('timeline')
  const comparePaths = ref([])
  
  const relations = ref([])
  const currentNodeRelations = ref({ outgoing: [], incoming: [] })
  const snapshots = ref([])
  
  const draggableEnabled = ref(true)
  const draggedBranch = ref(null)
  const dragOverBranch = ref(null)
  
  const timelineZoom = ref('month')
  const miniMapVisible = ref(false)
  
  const collapsedBranches = ref(new Set())

  const groups = ref([])

  const historyStack = ref([])
  const historyIndex = ref(-1)
  const MAX_HISTORY_SIZE = 50
  const isContinuousOperation = ref(false)
  const pendingContinuousAction = ref(null)
  const undoRedoInProgress = ref(false)

  const sortedNodes = computed(() => {
    return [...nodes.value].sort((a, b) => new Date(a.date) - new Date(b.date))
  })

  async function fetchNodes() {
    loading.value = true
    error.value = null
    try {
      const response = await nodesApi.getAll()
      nodes.value = response.data
    } catch (err) {
      error.value = err.response?.data?.error || '获取节点失败'
      console.error('获取节点失败:', err)
    } finally {
      loading.value = false
    }
  }

  async function fetchNodeById(id) {
    loading.value = true
    error.value = null
    try {
      const response = await nodesApi.getById(id)
      currentNode.value = response.data
      return currentNode.value
    } catch (err) {
      error.value = err.response?.data?.error || '获取节点失败'
      console.error('获取节点失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function createNode(data) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await nodesApi.create(data)
      nodes.value.push(response.data)
      
      saveDiscreteAction('createNode', snapshotBefore, { nodeId: response.data.id })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '创建节点失败'
      console.error('创建节点失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateNode(id, data) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await nodesApi.update(id, data)
      const index = nodes.value.findIndex(n => n.id === id)
      if (index !== -1) {
        nodes.value[index] = response.data
      }
      if (currentNode.value?.id === id) {
        currentNode.value = response.data
      }
      
      saveDiscreteAction('updateNode', snapshotBefore, { nodeId: id })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新节点失败'
      console.error('更新节点失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function deleteNode(id) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      await nodesApi.delete(id)
      nodes.value = nodes.value.filter(n => n.id !== id)
      if (currentNode.value?.id === id) {
        currentNode.value = null
      }
      
      saveDiscreteAction('deleteNode', snapshotBefore, { nodeId: id })
      
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '删除节点失败'
      console.error('删除节点失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function createBranch(nodeId, data) {
    loading.value = true
    error.value = null
    try {
      const response = await branchesApi.create(nodeId, data)
      const node = nodes.value.find(n => n.id === nodeId)
      if (node) {
        if (data.parentBranchId) {
          addBranchToParent(node.branches, data.parentBranchId, response.data)
        } else {
          node.branches.push(response.data)
        }
      }
      if (currentNode.value?.id === nodeId) {
        if (data.parentBranchId) {
          addBranchToParent(currentNode.value.branches, data.parentBranchId, response.data)
        } else {
          currentNode.value.branches.push(response.data)
        }
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '创建分支失败'
      console.error('创建分支失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  function addBranchToParent(branches, parentId, newBranch) {
    for (const branch of branches) {
      if (branch.id === parentId) {
        branch.children = branch.children || []
        branch.children.push(newBranch)
        return true
      }
      if (branch.children && addBranchToParent(branch.children, parentId, newBranch)) {
        return true
      }
    }
    return false
  }

  async function updateBranch(id, data) {
    loading.value = true
    error.value = null
    try {
      const response = await branchesApi.update(id, data)
      updateBranchInNodes(nodes.value, response.data)
      if (currentNode.value) {
        updateBranchInNodes([currentNode.value], response.data)
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新分支失败'
      console.error('更新分支失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  function updateBranchInNodes(nodesList, updatedBranch) {
    for (const node of nodesList) {
      if (updateBranchInList(node.branches, updatedBranch)) {
        return true
      }
    }
    return false
  }

  function updateBranchInList(branches, updatedBranch) {
    for (let i = 0; i < branches.length; i++) {
      if (branches[i].id === updatedBranch.id) {
        branches[i] = { ...branches[i], ...updatedBranch }
        return true
      }
      if (branches[i].children && updateBranchInList(branches[i].children, updatedBranch)) {
        return true
      }
    }
    return false
  }

  async function deleteBranch(id) {
    loading.value = true
    error.value = null
    try {
      await branchesApi.delete(id)
      removeBranchFromNodes(nodes.value, id)
      if (currentNode.value) {
        removeBranchFromNodes([currentNode.value], id)
      }
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '删除分支失败'
      console.error('删除分支失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  function removeBranchFromNodes(nodesList, branchId) {
    for (const node of nodesList) {
      node.branches = removeBranchFromList(node.branches, branchId)
    }
  }

  function removeBranchFromList(branches, branchId) {
    return branches.filter(branch => {
      if (branch.id === branchId) return false
      if (branch.children) {
        branch.children = removeBranchFromList(branch.children, branchId)
      }
      return true
    })
  }

  async function fetchTags() {
    try {
      const response = await tagsApi.getAll()
      tags.value = response.data
    } catch (err) {
      console.error('获取标签失败:', err)
    }
  }

  async function search(keyword, tag) {
    loading.value = true
    error.value = null
    try {
      const params = {}
      if (keyword) params.keyword = keyword
      if (tag) params.tag = tag
      const response = await searchApi.search(params)
      searchResults.value = response.data
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '搜索失败'
      console.error('搜索失败:', err)
      return { nodes: [], branches: [] }
    } finally {
      loading.value = false
    }
  }

  function setCurrentNode(node) {
    currentNode.value = node
    currentBranchPath.value = []
  }

  function setBranchPath(path) {
    currentBranchPath.value = path
  }

  function clearCurrentNode() {
    currentNode.value = null
    currentBranchPath.value = []
  }

  async function markAsKeyNode(nodeId, isKeyNode) {
    loading.value = true
    error.value = null
    try {
      const response = await nodesApi.markAsKeyNode(nodeId, isKeyNode)
      const index = nodes.value.findIndex(n => n.id === nodeId)
      if (index !== -1) {
        nodes.value[index] = response.data
      }
      if (currentNode.value?.id === nodeId) {
        currentNode.value = response.data
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '标记关键节点失败'
      console.error('标记关键节点失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateBranchRating(branchId, ratings) {
    loading.value = true
    error.value = null
    try {
      const response = await branchesApi.updateRating(branchId, ratings)
      updateBranchInNodes(nodes.value, response.data)
      if (currentNode.value) {
        updateBranchInNodes([currentNode.value], response.data)
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新评分失败'
      console.error('更新评分失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchPaths() {
    loading.value = true
    error.value = null
    try {
      const response = await pathsApi.getAll()
      paths.value = response.data
      return paths.value
    } catch (err) {
      error.value = err.response?.data?.error || '获取路径列表失败'
      console.error('获取路径列表失败:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function fetchPathById(id) {
    loading.value = true
    error.value = null
    try {
      const response = await pathsApi.getById(id)
      currentPath.value = response.data
      return currentPath.value
    } catch (err) {
      error.value = err.response?.data?.error || '获取路径失败'
      console.error('获取路径失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function createPath(data) {
    loading.value = true
    error.value = null
    try {
      const response = await pathsApi.create(data)
      paths.value.push(response.data)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '创建路径失败'
      console.error('创建路径失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function updatePath(id, data) {
    loading.value = true
    error.value = null
    try {
      const response = await pathsApi.update(id, data)
      const index = paths.value.findIndex(p => p.id === id)
      if (index !== -1) {
        paths.value[index] = response.data
      }
      if (currentPath.value?.id === id) {
        currentPath.value = response.data
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新路径失败'
      console.error('更新路径失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function deletePath(id) {
    loading.value = true
    error.value = null
    try {
      await pathsApi.delete(id)
      paths.value = paths.value.filter(p => p.id !== id)
      if (currentPath.value?.id === id) {
        currentPath.value = null
      }
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '删除路径失败'
      console.error('删除路径失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function comparePaths(path1Id, path2Id) {
    loading.value = true
    error.value = null
    try {
      const response = await pathsApi.compare(path1Id, path2Id)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '路径对比失败'
      console.error('路径对比失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function advancedSearch(params) {
    loading.value = true
    error.value = null
    try {
      const response = await searchApi.advancedSearch(params)
      searchResults.value = response.data
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '高级搜索失败'
      console.error('高级搜索失败:', err)
      return { nodes: [], branches: [] }
    } finally {
      loading.value = false
    }
  }

  function setViewMode(mode) {
    if (['timeline', 'tree', 'path', 'drag', 'graph'].includes(mode)) {
      viewMode.value = mode
    }
  }

  function setCurrentPath(path) {
    currentPath.value = path
  }

  function toggleComparePath(path) {
    const index = comparePaths.value.findIndex(p => p.id === path.id)
    if (index > -1) {
      comparePaths.value.splice(index, 1)
    } else {
      if (comparePaths.value.length >= 2) {
        comparePaths.value.shift()
      }
      comparePaths.value.push(path)
    }
  }

  function clearComparePaths() {
    comparePaths.value = []
  }

  async function reorderBranch(branchId, newIndex, targetParentId, targetNodeId) {
    loading.value = true
    error.value = null
    try {
      const data = { newIndex }
      if (targetParentId !== undefined) {
        data.targetParentId = targetParentId
      }
      if (targetNodeId !== undefined) {
        data.targetNodeId = targetNodeId
      }
      const response = await branchesApi.reorder(branchId, data)
      await fetchNodes()
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '排序失败'
      console.error('排序失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function collapseBranch(branchId, isCollapsed) {
    loading.value = true
    error.value = null
    try {
      const response = await branchesApi.collapse(branchId, isCollapsed)
      if (isCollapsed) {
        collapsedBranches.value.add(branchId)
      } else {
        collapsedBranches.value.delete(branchId)
      }
      updateBranchInNodes(nodes.value, response.data)
      if (currentNode.value) {
        updateBranchInNodes([currentNode.value], response.data)
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '折叠失败'
      console.error('折叠失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateNodePosition(nodeId, position) {
    loading.value = true
    error.value = null
    try {
      const response = await nodesApi.updatePosition(nodeId, position)
      const index = nodes.value.findIndex(n => n.id === nodeId)
      if (index !== -1) {
        nodes.value[index] = response.data
      }
      if (currentNode.value?.id === nodeId) {
        currentNode.value = response.data
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新位置失败'
      console.error('更新位置失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchRelations() {
    loading.value = true
    error.value = null
    try {
      const response = await relationsApi.getAll()
      relations.value = response.data
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '获取关系列表失败'
      console.error('获取关系列表失败:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function fetchNodeRelations(nodeId) {
    loading.value = true
    error.value = null
    try {
      const response = await nodesApi.getRelations(nodeId)
      currentNodeRelations.value = response.data
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '获取节点关系失败'
      console.error('获取节点关系失败:', err)
      return { outgoing: [], incoming: [] }
    } finally {
      loading.value = false
    }
  }

  async function createRelation(sourceId, targetId, type) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await relationsApi.create({
        source_id: sourceId,
        target_id: targetId,
        type
      })
      relations.value.push(response.data)
      
      saveDiscreteAction('createRelation', snapshotBefore, { 
        relationId: response.data.id,
        sourceId, 
        targetId 
      })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '创建关系失败'
      console.error('创建关系失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function deleteRelation(relationId) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      await relationsApi.delete(relationId)
      relations.value = relations.value.filter(r => r.id !== relationId)
      
      saveDiscreteAction('deleteRelation', snapshotBefore, { relationId })
      
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '删除关系失败'
      console.error('删除关系失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function fetchSnapshots() {
    loading.value = true
    error.value = null
    try {
      const response = await snapshotsApi.getAll()
      snapshots.value = response.data
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '获取快照列表失败'
      console.error('获取快照列表失败:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function createSnapshot(name, description) {
    loading.value = true
    error.value = null
    try {
      const response = await snapshotsApi.create({ name, description })
      snapshots.value.unshift(response.data)
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '创建快照失败'
      console.error('创建快照失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function restoreSnapshot(snapshotId) {
    loading.value = true
    error.value = null
    try {
      await snapshotsApi.restore(snapshotId)
      await fetchNodes()
      await fetchTags()
      await fetchPaths()
      await fetchRelations()
      await fetchSnapshots()
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '恢复快照失败'
      console.error('恢复快照失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function deleteSnapshot(snapshotId) {
    loading.value = true
    error.value = null
    try {
      await snapshotsApi.delete(snapshotId)
      snapshots.value = snapshots.value.filter(s => s.id !== snapshotId)
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '删除快照失败'
      console.error('删除快照失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  function setDraggedBranch(branch) {
    draggedBranch.value = branch
  }

  function setDragOverBranch(branch) {
    dragOverBranch.value = branch
  }

  function clearDragState() {
    draggedBranch.value = null
    dragOverBranch.value = null
  }

  function setTimelineZoom(zoom) {
    if (['year', 'month', 'day'].includes(zoom)) {
      timelineZoom.value = zoom
    }
  }

  function toggleMiniMap() {
    miniMapVisible.value = !miniMapVisible.value
  }

  function toggleCollapseBranch(branchId) {
    if (collapsedBranches.value.has(branchId)) {
      collapsedBranches.value.delete(branchId)
    } else {
      collapsedBranches.value.add(branchId)
    }
  }

  function isBranchCollapsed(branchId) {
    return collapsedBranches.value.has(branchId)
  }

  function getBranchesByTag(branches, tagName) {
    const result = []
    function traverse(branchList) {
      for (const branch of branchList) {
        if (branch.tags?.some(t => t.name === tagName)) {
          result.push(branch)
        }
        if (branch.children) {
          traverse(branch.children)
        }
      }
    }
    traverse(branches)
    return result
  }

  async function updateNodeStyle(nodeId, style) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await nodesApi.update(nodeId, style)
      const index = nodes.value.findIndex(n => n.id === nodeId)
      if (index !== -1) {
        nodes.value[index] = response.data
      }
      if (currentNode.value?.id === nodeId) {
        currentNode.value = response.data
      }
      
      saveDiscreteAction('updateStyle', snapshotBefore, { nodeId })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新节点样式失败'
      console.error('更新节点样式失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateRelationType(relationId, type) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await relationsApi.update(relationId, { type })
      const index = relations.value.findIndex(r => r.id === relationId)
      if (index !== -1) {
        relations.value[index] = response.data
      }
      
      saveDiscreteAction('updateRelation', snapshotBefore, { relationId })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新关系类型失败'
      console.error('更新关系类型失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchGroups() {
    loading.value = true
    error.value = null
    try {
      const response = await groupsApi.getAll()
      groups.value = response.data
      return groups.value
    } catch (err) {
      error.value = err.response?.data?.error || '获取分组列表失败'
      console.error('获取分组列表失败:', err)
      return []
    } finally {
      loading.value = false
    }
  }

  async function createGroup(data) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await groupsApi.create(data)
      groups.value.push(response.data)
      
      saveDiscreteAction('createGroup', snapshotBefore, { 
        groupId: response.data.id,
        name: data.name 
      })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '创建分组失败'
      console.error('创建分组失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateGroup(groupId, data) {
    loading.value = true
    error.value = null
    try {
      const response = await groupsApi.update(groupId, data)
      const index = groups.value.findIndex(g => g.id === groupId)
      if (index !== -1) {
        groups.value[index] = response.data
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '更新分组失败'
      console.error('更新分组失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function deleteGroup(groupId) {
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      await groupsApi.delete(groupId)
      groups.value = groups.value.filter(g => g.id !== groupId)
      
      saveDiscreteAction('deleteGroup', snapshotBefore, { groupId })
      
      return true
    } catch (err) {
      error.value = err.response?.data?.error || '删除分组失败'
      console.error('删除分组失败:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  async function addNodesToGroup(groupId, nodeIds) {
    loading.value = true
    error.value = null
    try {
      const response = await groupsApi.addNodes(groupId, nodeIds)
      const index = groups.value.findIndex(g => g.id === groupId)
      if (index !== -1) {
        groups.value[index] = response.data
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '添加节点到分组失败'
      console.error('添加节点到分组失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function removeNodesFromGroup(groupId, nodeIds) {
    loading.value = true
    error.value = null
    try {
      const response = await groupsApi.removeNodes(groupId, nodeIds)
      const index = groups.value.findIndex(g => g.id === groupId)
      if (index !== -1) {
        groups.value[index] = response.data
      }
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '从分组移除节点失败'
      console.error('从分组移除节点失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function batchDeleteNodes(nodeIds) {
    if (!nodeIds || nodeIds.length === 0) return false
    
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await batchApi.deleteNodes(nodeIds)
      nodes.value = nodes.value.filter(n => !nodeIds.includes(n.id))
      relations.value = relations.value.filter(
        r => !nodeIds.includes(r.source_id) && !nodeIds.includes(r.target_id)
      )
      for (const group of groups.value) {
        group.node_ids = group.node_ids?.filter(id => !nodeIds.includes(id)) || []
      }
      if (currentNode.value && nodeIds.includes(currentNode.value.id)) {
        currentNode.value = null
      }
      
      saveDiscreteAction('batchDelete', snapshotBefore, { nodeIds: [...nodeIds] })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '批量删除节点失败'
      console.error('批量删除节点失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  async function batchUpdateNodesTags(nodeIds, tags) {
    if (!nodeIds || nodeIds.length === 0) return false
    
    loading.value = true
    error.value = null
    
    const snapshotBefore = createMemorySnapshot()
    
    try {
      const response = await batchApi.updateNodesTags(nodeIds, tags)
      if (response.data && response.data.nodes) {
        for (const updatedNode of response.data.nodes) {
          const index = nodes.value.findIndex(n => n.id === updatedNode.id)
          if (index !== -1) {
            nodes.value[index].tags = updatedNode.tags
          }
          if (currentNode.value?.id === updatedNode.id) {
            currentNode.value.tags = updatedNode.tags
          }
        }
      }
      
      saveDiscreteAction('batchUpdateTags', snapshotBefore, { 
        nodeIds: [...nodeIds],
        tags 
      })
      
      return response.data
    } catch (err) {
      error.value = err.response?.data?.error || '批量更新标签失败'
      console.error('批量更新标签失败:', err)
      return null
    } finally {
      loading.value = false
    }
  }

  function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj
    if (obj instanceof Date) return new Date(obj)
    if (obj instanceof Array) {
      return obj.map(item => deepClone(item))
    }
    const cloned = {}
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        cloned[key] = deepClone(obj[key])
      }
    }
    return cloned
  }

  function createMemorySnapshot() {
    return {
      nodes: deepClone(nodes.value),
      relations: deepClone(relations.value),
      groups: deepClone(groups.value)
    }
  }

  function restoreMemorySnapshot(snapshot) {
    if (!snapshot) return
    
    undoRedoInProgress.value = true
    
    try {
      nodes.value = deepClone(snapshot.nodes || [])
      relations.value = deepClone(snapshot.relations || [])
      groups.value = deepClone(snapshot.groups || [])
      
      if (currentNode.value) {
        const foundNode = nodes.value.find(n => n.id === currentNode.value.id)
        currentNode.value = foundNode ? deepClone(foundNode) : null
      }
    } finally {
      undoRedoInProgress.value = false
    }
  }

  function getActionLabel(actionType) {
    const labels = {
      'createNode': '创建节点',
      'deleteNode': '删除节点',
      'updateNode': '更新节点',
      'updatePosition': '移动节点',
      'updateStyle': '修改节点样式',
      'createRelation': '创建关系',
      'deleteRelation': '删除关系',
      'updateRelation': '修改关系',
      'createGroup': '创建分组',
      'deleteGroup': '删除分组',
      'batchDelete': '批量删除节点',
      'batchUpdateTags': '批量设置标签',
      'moveNodes': '移动多个节点'
    }
    return labels[actionType] || actionType
  }

  function saveDiscreteAction(actionType, snapshotBefore, extraData = null) {
    if (undoRedoInProgress.value) return
    if (isContinuousOperation.value) return
    
    if (historyIndex.value < historyStack.value.length - 1) {
      historyStack.value = historyStack.value.slice(0, historyIndex.value + 1)
    }
    
    const historyItem = {
      id: Date.now().toString(),
      type: 'discrete',
      action: actionType,
      label: getActionLabel(actionType),
      snapshotBefore: snapshotBefore,
      snapshotAfter: createMemorySnapshot(),
      data: extraData,
      timestamp: Date.now()
    }
    
    historyStack.value.push(historyItem)
    
    if (historyStack.value.length > MAX_HISTORY_SIZE) {
      historyStack.value.shift()
    } else {
      historyIndex.value++
    }
  }

  function startContinuousAction(actionType, extraData = null) {
    if (undoRedoInProgress.value) return false
    
    isContinuousOperation.value = true
    pendingContinuousAction.value = {
      action: actionType,
      label: getActionLabel(actionType),
      snapshotBefore: createMemorySnapshot(),
      data: extraData
    }
    
    return true
  }

  function endContinuousAction() {
    if (!isContinuousOperation.value || !pendingContinuousAction.value) {
      isContinuousOperation.value = false
      return
    }
    
    if (historyIndex.value < historyStack.value.length - 1) {
      historyStack.value = historyStack.value.slice(0, historyIndex.value + 1)
    }
    
    const historyItem = {
      id: Date.now().toString(),
      type: 'continuous',
      action: pendingContinuousAction.value.action,
      label: pendingContinuousAction.value.label,
      snapshotBefore: pendingContinuousAction.value.snapshotBefore,
      snapshotAfter: createMemorySnapshot(),
      data: pendingContinuousAction.value.data,
      timestamp: Date.now()
    }
    
    historyStack.value.push(historyItem)
    
    if (historyStack.value.length > MAX_HISTORY_SIZE) {
      historyStack.value.shift()
    } else {
      historyIndex.value++
    }
    
    isContinuousOperation.value = false
    pendingContinuousAction.value = null
  }

  function cancelContinuousAction() {
    isContinuousOperation.value = false
    pendingContinuousAction.value = null
  }

  function canUndo() {
    return historyIndex.value >= 0
  }

  function canRedo() {
    return historyIndex.value < historyStack.value.length - 1
  }

  async function undo() {
    if (!canUndo()) return null
    
    const historyItem = historyStack.value[historyIndex.value]
    
    restoreMemorySnapshot(historyItem.snapshotBefore)
    
    historyIndex.value--
    
    return historyItem
  }

  async function redo() {
    if (!canRedo()) return null
    
    historyIndex.value++
    const historyItem = historyStack.value[historyIndex.value]
    
    restoreMemorySnapshot(historyItem.snapshotAfter)
    
    return historyItem
  }

  function getCurrentHistoryLabel() {
    if (canUndo()) {
      return historyStack.value[historyIndex.value]?.label || ''
    }
    return ''
  }

  function getNextHistoryLabel() {
    if (canRedo()) {
      return historyStack.value[historyIndex.value + 1]?.label || ''
    }
    return ''
  }

  return {
    nodes,
    currentNode,
    currentBranchPath,
    tags,
    searchResults,
    loading,
    error,
    paths,
    currentPath,
    viewMode,
    comparePaths,
    relations,
    currentNodeRelations,
    snapshots,
    draggableEnabled,
    draggedBranch,
    dragOverBranch,
    timelineZoom,
    miniMapVisible,
    collapsedBranches,
    groups,
    historyStack,
    historyIndex,
    MAX_HISTORY_SIZE,
    sortedNodes,
    fetchNodes,
    fetchNodeById,
    createNode,
    updateNode,
    deleteNode,
    createBranch,
    updateBranch,
    deleteBranch,
    fetchTags,
    search,
    setCurrentNode,
    setBranchPath,
    clearCurrentNode,
    markAsKeyNode,
    updateBranchRating,
    fetchPaths,
    fetchPathById,
    createPath,
    updatePath,
    deletePath,
    comparePaths,
    advancedSearch,
    setViewMode,
    setCurrentPath,
    toggleComparePath,
    clearComparePaths,
    reorderBranch,
    collapseBranch,
    updateNodePosition,
    fetchRelations,
    fetchNodeRelations,
    createRelation,
    deleteRelation,
    fetchSnapshots,
    createSnapshot,
    restoreSnapshot,
    deleteSnapshot,
    setDraggedBranch,
    setDragOverBranch,
    clearDragState,
    setTimelineZoom,
    toggleMiniMap,
    toggleCollapseBranch,
    isBranchCollapsed,
    getBranchesByTag,
    updateNodeStyle,
    updateRelationType,
    fetchGroups,
    createGroup,
    updateGroup,
    deleteGroup,
    addNodesToGroup,
    removeNodesFromGroup,
    batchDeleteNodes,
    batchUpdateNodesTags,
    saveToHistory,
    canUndo,
    canRedo,
    undo,
    redo,
    isContinuousOperation,
    startContinuousAction,
    endContinuousAction,
    cancelContinuousAction,
    getCurrentHistoryLabel,
    getNextHistoryLabel,
    createMemorySnapshot,
    restoreMemorySnapshot
  }
})
