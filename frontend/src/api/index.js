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
  markAsKeyNode: (id, isKeyNode) => api.put(`/nodes/${id}/key-node`, { is_key_node: isKeyNode })
}

export const branchesApi = {
  getById: (id) => api.get(`/branches/${id}`),
  create: (nodeId, data) => api.post(`/nodes/${nodeId}/branches`, data),
  update: (id, data) => api.put(`/branches/${id}`, data),
  delete: (id) => api.delete(`/branches/${id}`),
  updateRating: (id, ratings) => api.put(`/branches/${id}/rating`, ratings)
}

export const tagsApi = {
  getAll: () => api.get('/tags')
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
