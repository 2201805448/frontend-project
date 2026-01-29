<script setup>
import { DialogTitle } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps(['class'])
</script>

<template>
  <DialogTitle
    v-bind="props"
    :class="cn('text-2xl font-black text-[#3E2723] leading-none tracking-tight', props.class)"
  >
    <slot />
  </DialogTitle>
</template>
