<script setup>
import { DialogDescription } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps(['class'])
</script>

<template>
  <DialogDescription
    v-bind="props"
    :class="cn('text-sm font-bold text-[#8D6E63]', props.class)"
  >
    <slot />
  </DialogDescription>
</template>
