<script setup>
import { cn } from '@/lib/utils'

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  class: { type: null, default: '' },
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <textarea
    :value="modelValue"
    @input="emit('update:modelValue', $event.target.value)"
    :class="cn(
      'flex min-h-[80px] w-full rounded-xl border border-[#E6D2B5] bg-white/50 px-4 py-3 text-sm font-bold text-[#3E2723] ring-offset-background placeholder:text-[#C3A988] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all',
      props.class
    )"
  />
</template>
