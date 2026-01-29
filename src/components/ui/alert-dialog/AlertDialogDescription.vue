<script setup>
import { AlertDialogDescription } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps(['class'])
</script>

<template>
  <AlertDialogDescription
    v-bind="props"
    :class="cn('text-sm font-bold text-[#8D6E63] leading-relaxed', props.class)"
  >
    <slot />
  </AlertDialogDescription>
</template>
