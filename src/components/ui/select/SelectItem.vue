<script setup>
import { SelectItem, SelectItemIndicator, SelectItemText } from 'reka-ui'
import { Check } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = defineProps(['class', 'value'])
</script>

<template>
  <SelectItem
    v-bind="props"
    :class="cn(
      'relative flex w-full cursor-default select-none items-center rounded-xl py-2.5 pl-8 pr-4 text-sm font-bold outline-none focus:bg-[#E6D2B5]/30 focus:text-[#3E2723] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 transition-colors',
      props.class
    )"
  >
    <span class="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectItemIndicator>
        <Check class="h-4 w-4 text-[#D4AF37]" />
      </SelectItemIndicator>
    </span>

    <SelectItemText>
      <slot />
    </SelectItemText>
  </SelectItem>
</template>
