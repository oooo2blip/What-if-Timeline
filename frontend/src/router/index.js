import { createRouter, createWebHistory } from 'vue-router'
import TimelineView from '../views/TimelineView.vue'
import NodeDetailView from '../views/NodeDetailView.vue'
import CompareView from '../views/CompareView.vue'
import SearchView from '../views/SearchView.vue'

const routes = [
  {
    path: '/',
    name: 'timeline',
    component: TimelineView
  },
  {
    path: '/node/:id',
    name: 'node-detail',
    component: NodeDetailView,
    props: route => ({
      branchIds: route.query.branchIds ? route.query.branchIds.split(',') : []
    })
  },
  {
    path: '/compare',
    name: 'compare',
    component: CompareView,
    props: route => ({
      leftType: route.query.leftType,
      leftId: route.query.leftId,
      rightType: route.query.rightType,
      rightId: route.query.rightId
    })
  },
  {
    path: '/compare/:path1Id/:path2Id',
    name: 'compare-paths',
    component: CompareView
  },
  {
    path: '/search',
    name: 'search',
    component: SearchView,
    props: route => ({
      keyword: route.query.keyword,
      tag: route.query.tag
    })
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
