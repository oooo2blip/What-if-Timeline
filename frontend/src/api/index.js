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
  getBranches: (nodeId) => api.get(`/nodes/${nodeId}/branches`)
}

export const branchesApi = {
  getById: (id) => api.get(`/branches/${id}`),
  create: (nodeId, data) => api.post(`/nodes/${nodeId}/branches`, data),
  update: (id, data) => api.put(`/branches/${id}`, data),
  delete: (id) => api.delete(`/branches/${id}`)
}

export const tagsApi = {
  getAll: () => api.get('/tags')
}

export const searchApi = {
  search: (params) => api.get('/search', { params })
}

export default api
