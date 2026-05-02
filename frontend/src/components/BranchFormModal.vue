<template>
  <div 
    v-if="show"
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    @click.self="$emit('close')"
  >
    <div class="bg-white rounded-lg p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
      <h3 class="text-lg font-medium text-gray-900 mb-6">
        {{ mode === 'create' ? '添加分支' : '编辑分支' }}
      </h3>
      
      <form @submit.prevent="handleSubmit">
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              分支标题 <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="formData.title"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="如：如果当时选择A"
              required
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              内容描述
            </label>
            <textarea 
              v-model="formData.content"
              rows="4"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="描述这个反事实分支的内容"
            ></textarea>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              标签
            </label>
            <div class="flex flex-wrap gap-2 mb-2">
              <span 
                v-for="(tag, index) in formData.tags" 
                :key="index"
                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
              >
                {{ tag }}
                <button 
                  type="button"
                  @click="removeTag(index)"
                  class="ml-1.5 text-purple-600 hover:text-purple-800"
                >
                  ×
                </button>
              </span>
            </div>
            <div class="flex gap-2">
              <input 
                v-model="newTag"
                type="text"
                @keyup.enter="addTag"
                class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                placeholder="输入标签后按回车添加"
              />
              <button 
                type="button"
                @click="addTag"
                class="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
              >
                添加
              </button>
            </div>
          </div>
        </div>
        
        <div class="flex justify-end space-x-3 mt-6">
          <button 
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            取消
          </button>
          <button 
            type="submit"
            :disabled="!formData.title"
            class="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {{ mode === 'create' ? '创建' : '保存' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  show: Boolean,
  mode: {
    type: String,
    default: 'create'
  },
  branch: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:show', 'save', 'close'])

const formData = ref({
  title: '',
  content: '',
  tags: []
})

const newTag = ref('')

watch(() => props.branch, (newBranch) => {
  if (newBranch) {
    formData.value = {
      title: newBranch.title || '',
      content: newBranch.content || '',
      tags: newBranch.tags ? newBranch.tags.map(t => t.name) : []
    }
  }
}, { immediate: true })

watch(() => props.show, (newShow) => {
  if (newShow && props.mode === 'create') {
    formData.value = {
      title: '',
      content: '',
      tags: []
    }
    newTag.value = ''
  }
})

function addTag() {
  const tag = newTag.value.trim()
  if (tag && !formData.value.tags.includes(tag)) {
    formData.value.tags.push(tag)
    newTag.value = ''
  }
}

function removeTag(index) {
  formData.value.tags.splice(index, 1)
}

function handleSubmit() {
  emit('save', {
    title: formData.value.title.trim(),
    content: formData.value.content.trim(),
    tags: formData.value.tags
  })
}
</script>
