<template>
  <div class="min-h-screen bg-gray-50">
    <nav class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center">
            <router-link to="/" class="text-xl font-bold text-blue-600 hover:text-blue-700">
              反事实时间线
            </router-link>
          </div>
          <div class="flex items-center space-x-4">
            <router-link to="/" class="text-gray-600 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
              时间线
            </router-link>
            <router-link to="/compare" class="text-gray-600 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
              对比模式
            </router-link>
            <router-link to="/search" class="text-gray-600 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
              搜索
            </router-link>
          </div>
        </div>
      </div>
    </nav>
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <router-view />
    </main>
  </div>
</template>

<script setup>
</script>
