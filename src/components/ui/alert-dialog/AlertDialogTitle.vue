<script setup>
import { AlertDialogTitle } from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps(['class'])
</script>

<template>
  <AlertDialogTitle
    v-bind="props"
    :class="cn('text-2xl font-black text-[#3E2723]', props.class)"
  >
    <slot />
  </AlertDialogTitle>
</template>
