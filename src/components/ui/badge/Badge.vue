<script setup>
import { cn } from '@/lib/utils'

const props = defineProps(['class', 'variant'])

const variants = {
  default: 'bg-[#D4AF37] text-white hover:bg-[#B59124]',
  secondary: 'bg-[#E6D2B5]/30 text-[#3E2723] hover:bg-[#E6D2B5]/50',
  destructive: 'bg-red-500 text-white hover:bg-red-600',
  outline: 'text-[#3E2723] border border-[#E6D2B5]/60 hover:bg-[#E6D2B5]/10',
  success: 'bg-green-500/10 text-green-700 border border-green-200',
}
</script>

<template>
  <div
    :class="cn(
      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-black transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 uppercase tracking-widest',
      variants[props.variant || 'default'],
      props.class
    )"
  >
    <slot />
  </div>
</template>
