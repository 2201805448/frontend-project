<script setup>
import { SelectTrigger, SelectIcon } from 'reka-ui'
import { ChevronDown } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = defineProps(['class'])
</script>

<template>
  <SelectTrigger
    v-bind="props"
    :class="cn(
      'flex h-12 w-full items-center justify-between rounded-2xl border border-[#E6D2B5]/60 bg-white/50 px-4 py-2 text-sm font-bold text-[#3E2723] shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 disabled:cursor-not-allowed disabled:opacity-50',
      props.class
    )"
  >
    <slot />
    <SelectIcon as-child>
      <ChevronDown class="h-4 w-4 opacity-50" />
    </SelectIcon>
  </SelectTrigger>
</template>
