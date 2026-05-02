import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { nodesApi, branchesApi, tagsApi, searchApi, pathsApi } from '../api'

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
    try {
      const response = await nodesApi.create(data)
      nodes.value.push(response.data)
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
    try {
      const response = await nodesApi.update(id, data)
      const index = nodes.value.findIndex(n => n.id === id)
      if (index !== -1) {
        nodes.value[index] = response.data
      }
      if (currentNode.value?.id === id) {
        currentNode.value = response.data
      }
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
    try {
      await nodesApi.delete(id)
      nodes.value = nodes.value.filter(n => n.id !== id)
      if (currentNode.value?.id === id) {
        currentNode.value = null
      }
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
    if (['timeline', 'tree', 'path'].includes(mode)) {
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
    clearComparePaths
  }
})
