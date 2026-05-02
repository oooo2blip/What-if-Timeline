<template>
  <div 
    v-if="show"
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    @click.self="$emit('close')"
  >
    <div class="bg-white rounded-lg p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
      <h3 class="text-lg font-medium text-gray-900 mb-6">
        {{ mode === 'create' ? '添加节点' : '编辑节点' }}
      </h3>
      
      <form @submit.prevent="handleSubmit">
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              标题 <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="formData.title"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入节点标题"
              required
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              日期 <span class="text-red-500">*</span>
            </label>
            <input 
              v-model="formData.date"
              type="date"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              内容
            </label>
            <textarea 
              v-model="formData.content"
              rows="4"
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入节点内容描述"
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
                class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {{ tag }}
                <button 
                  type="button"
                  @click="removeTag(index)"
                  class="ml-1.5 text-blue-600 hover:text-blue-800"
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
                class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
            :disabled="!formData.title || !formData.date"
            class="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            {{ mode === 'create' ? '创建' : '保存' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

const props = defineProps({
  show: Boolean,
  mode: {
    type: String,
    default: 'create'
  },
  node: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:show', 'save', 'close'])

const formData = ref({
  title: '',
  date: '',
  content: '',
  tags: []
})

const newTag = ref('')

watch(() => props.node, (newNode) => {
  if (newNode) {
    formData.value = {
      title: newNode.title || '',
      date: newNode.date || '',
      content: newNode.content || '',
      tags: newNode.tags ? newNode.tags.map(t => t.name) : []
    }
  }
}, { immediate: true })

watch(() => props.show, (newShow) => {
  if (newShow && props.mode === 'create') {
    formData.value = {
      title: '',
      date: '',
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
    date: formData.value.date,
    tags: formData.value.tags
  })
}
</script>
