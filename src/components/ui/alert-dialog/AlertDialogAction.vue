<script setup>
import { AlertDialogAction } from 'reka-ui'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'

const props = defineProps(['class'])
</script>

<template>
  <AlertDialogAction
    v-bind="props"
    :class="cn(buttonVariants({ variant: 'default' }), 'bg-[#D4AF37] hover:bg-[#B59124] text-white rounded-2xl h-12 px-8 font-black shadow-lg shadow-[#D4AF37]/20 border-none transition-all active:scale-95', props.class)"
  >
    <slot />
  </AlertDialogAction>
</template>
