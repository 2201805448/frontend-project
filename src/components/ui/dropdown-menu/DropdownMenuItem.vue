<script setup>
import { DropdownMenuItem } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps(['class'])
</script>

<template>
  <DropdownMenuItem
    v-bind="props"
    :class="cn(
      'relative flex cursor-default select-none items-center rounded-xl px-4 py-2 text-sm font-bold outline-none transition-colors focus:bg-[#E6D2B5]/30 focus:text-[#3E2723] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      props.class
    )"
  >
    <slot />
  </DropdownMenuItem>
</template>
