import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
})

export const nodesApi = {
  getAll: () => api.get('/nodes'),
  getById: (id) => api.get(`/nodes/${id}`),
  create: (data) => api.post('/nodes', data),
  update: (id, data) => api.put(`/nodes/${id}`, data),
  delete: (id) => api.delete(`/nodes/${id}`),
  getBranches: (nodeId) => api.get(`/nodes/${nodeId}/branches`),
  markAsKeyNode: (id, isKeyNode) => api.put(`/nodes/${id}/key-node`, { is_key_node: isKeyNode }),
  updatePosition: (id, position) => api.put(`/nodes/${id}/position`, position),
  getRelations: (nodeId) => api.get(`/nodes/${nodeId}/relations`)
}

export const branchesApi = {
  getById: (id) => api.get(`/branches/${id}`),
  create: (nodeId, data) => api.post(`/nodes/${nodeId}/branches`, data),
  update: (id, data) => api.put(`/branches/${id}`, data),
  delete: (id) => api.delete(`/branches/${id}`),
  updateRating: (id, ratings) => api.put(`/branches/${id}/rating`, ratings),
  reorder: (id, data) => api.put(`/branches/${id}/reorder`, data),
  collapse: (id, isCollapsed) => api.put(`/branches/${id}/collapse`, { is_collapsed: isCollapsed })
}

export const tagsApi = {
  getAll: () => api.get('/tags')
}

export const relationsApi = {
  getAll: () => api.get('/relations'),
  create: (data) => api.post('/relations', data),
  update: (id, data) => api.put(`/relations/${id}`, data),
  delete: (id) => api.delete(`/relations/${id}`)
}

export const groupsApi = {
  getAll: () => api.get('/groups'),
  getById: (id) => api.get(`/groups/${id}`),
  create: (data) => api.post('/groups', data),
  update: (id, data) => api.put(`/groups/${id}`, data),
  delete: (id) => api.delete(`/groups/${id}`),
  addNodes: (id, nodeIds) => api.post(`/groups/${id}/add-nodes`, { node_ids: nodeIds }),
  removeNodes: (id, nodeIds) => api.post(`/groups/${id}/remove-nodes`, { node_ids: nodeIds })
}

export const batchApi = {
  deleteNodes: (nodeIds) => api.put('/nodes/batch-delete', { nodeIds }),
  updateNodesTags: (nodeIds, tags) => api.put('/nodes/batch-update-tags', { nodeIds, tags })
}

export const snapshotsApi = {
  getAll: () => api.get('/snapshots'),
  getById: (id) => api.get(`/snapshots/${id}`),
  create: (data) => api.post('/snapshots', data),
  restore: (id) => api.post(`/snapshots/${id}/restore`),
  delete: (id) => api.delete(`/snapshots/${id}`)
}

export const searchApi = {
  search: (params) => api.get('/search', { params }),
  advancedSearch: (params) => api.get('/advanced-search', { params })
}

export const pathsApi = {
  getAll: () => api.get('/paths'),
  getById: (id) => api.get(`/paths/${id}`),
  create: (data) => api.post('/paths', data),
  update: (id, data) => api.put(`/paths/${id}`, data),
  delete: (id) => api.delete(`/paths/${id}`),
  compare: (path1Id, path2Id) => api.get(`/paths/compare/${path1Id}/${path2Id}`)
}

export default api
