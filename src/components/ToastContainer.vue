<script setup>
import { useToastStore } from '@/stores/toast'
import { CheckCircle2, AlertCircle, X } from 'lucide-vue-next'

const toastStore = useToastStore()
</script>

<template>
  <div class="fixed top-5 right-5 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
    <TransitionGroup 
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="transform translate-x-full opacity-0"
      enter-to-class="transform translate-x-0 opacity-100"
      leave-active-class="transition duration-300 ease-in"
      leave-from-class="transform translate-x-0 opacity-100"
      leave-to-class="transform translate-x-full opacity-0"
    >
      <div 
        v-for="toast in toastStore.toasts" 
        :key="toast.id"
        class="pointer-events-auto flex items-center justify-between p-4 rounded-2xl shadow-2xl backdrop-blur-xl border font-sans"
        :class="[
          toast.type === 'success' 
            ? 'bg-deep-green/90 border-green-500/30 text-white' 
            : 'bg-red-900/90 border-red-500/30 text-white'
        ]"
      >
        <div class="flex items-center gap-3">
          <CheckCircle2 v-if="toast.type === 'success'" class="h-5 w-5 text-green-400" />
          <AlertCircle v-else class="h-5 w-5 text-red-400" />
          <p class="text-sm font-bold">{{ toast.message }}</p>
        </div>
        <button 
          @click="toastStore.removeToast(toast.id)"
          class="p-1 hover:bg-white/10 rounded-full transition-colors"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.font-sans {
  font-family: 'Somar', sans-serif;
}
</style>
