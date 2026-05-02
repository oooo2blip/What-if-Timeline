<template>
  <div class="space-y-1">
    <template v-if="viewMode === 'timeline'">
      <TimelineBranchView
        v-for="branch in displayBranches"
        :key="branch.id"
        :branch="branch"
        :level="0"
        :current-path="currentPath"
        :current-path-branches="currentPathBranches"
        @select-branch="(b, parentId) => selectBranch(b, parentId, 'timeline')"
        @add-child="$emit('add-child', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
        @select-for-compare="$emit('select-for-compare', $event)"
        @open-rating-modal="$emit('open-rating-modal', $event)"
        @toggle-branch-in-path="$emit('toggle-branch-in-path', $event)"
      />
    </template>

    <template v-else-if="viewMode === 'tree'">
      <TreeBranchView
        v-for="branch in displayBranches"
        :key="branch.id"
        :branch="branch"
        :level="0"
        :is-last="displayBranches.indexOf(branch) === displayBranches.length - 1"
        :ancestor-lines="[]"
        :current-path="currentPath"
        :current-path-branches="currentPathBranches"
        @select-branch="(b, parentId) => selectBranch(b, parentId, 'tree')"
        @add-child="$emit('add-child', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
        @select-for-compare="$emit('select-for-compare', $event)"
        @open-rating-modal="$emit('open-rating-modal', $event)"
        @toggle-branch-in-path="$emit('toggle-branch-in-path', $event)"
      />
    </template>

    <template v-else-if="viewMode === 'drag'">
      <DraggableTreeBranchView
        v-for="branch in displayBranches"
        :key="branch.id"
        :branch="branch"
        :level="0"
        :is-last="displayBranches.indexOf(branch) === displayBranches.length - 1"
        :ancestor-lines="[]"
        :current-path="currentPath"
        :current-path-branches="currentPathBranches"
        @select-branch="(b, parentId) => selectBranch(b, parentId, 'drag')"
        @add-child="$emit('add-child', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
        @select-for-compare="$emit('select-for-compare', $event)"
        @open-rating-modal="$emit('open-rating-modal', $event)"
        @toggle-branch-in-path="$emit('toggle-branch-in-path', $event)"
        @branch-dropped="handleBranchDropped"
      />
    </template>

    <template v-else-if="viewMode === 'path'">
      <PathBranchView
        v-for="branch in displayBranches"
        :key="branch.id"
        :branch="branch"
        :level="0"
        :current-path="currentPath"
        :current-path-branches="currentPathBranches"
        @select-branch="(b, parentId) => selectBranch(b, parentId, 'path')"
        @add-child="$emit('add-child', $event)"
        @edit="$emit('edit', $event)"
        @delete="$emit('delete', $event)"
        @select-for-compare="$emit('select-for-compare', $event)"
        @open-rating-modal="$emit('open-rating-modal', $event)"
        @toggle-branch-in-path="$emit('toggle-branch-in-path', $event)"
      />
    </template>

    <RatingModal 
      :show="showRatingModal"
      :branch="selectedBranchForRating"
      @close="closeRatingModal"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useTimelineStore } from '../stores/timelineStore'
import RatingModal from './RatingModal.vue'
import TimelineBranchView from './TimelineBranchView.vue'
import TreeBranchView from './TreeBranchView.vue'
import PathBranchView from './PathBranchView.vue'
import DraggableTreeBranchView from './DraggableTreeBranchView.vue'

const store = useTimelineStore()

const props = defineProps({
  branches: {
    type: Array,
    required: true
  },
  currentPath: {
    type: Array,
    default: () => []
  },
  viewMode: {
    type: String,
    default: 'timeline'
  },
  currentPathBranches: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'select-branch', 
  'add-child', 
  'edit', 
  'delete', 
  'select-for-compare',
  'open-rating-modal',
  'toggle-branch-in-path'
])

const showRatingModal = ref(false)
const selectedBranchForRating = ref(null)

const displayBranches = computed(() => {
  if (props.viewMode === 'path' && props.currentPathBranches.length > 0) {
    const pathBranchIds = props.currentPathBranches.map(b => b.id)
    return props.branches.filter(b => pathBranchIds.includes(b.id))
  }
  return props.branches
})

function selectBranch(branch, parentId = null, mode = 'timeline') {
  emit('select-branch', { branch, parentId, mode })
}

async function handleBranchDropped({ draggedBranch, targetBranch, position }) {
  await store.reorderBranch(
    draggedBranch.id,
    targetBranch?.id || null,
    position
  )
}

function closeRatingModal() {
  showRatingModal.value = false
  selectedBranchForRating.value = null
}
</script>
