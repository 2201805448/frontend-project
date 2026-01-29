<script setup>
import { AlertDialogCancel } from 'reka-ui'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'

const props = defineProps(['class'])
</script>

<template>
  <AlertDialogCancel
    v-bind="props"
    :class="cn(
      buttonVariants({ variant: 'outline' }),
      'mt-2 sm:mt-0 border-[#E6D2B5]/60 bg-white/50 text-[#3E2723] hover:bg-[#E6D2B5]/10 rounded-2xl h-12 px-8 font-black transition-all active:scale-95',
      props.class
    )"
  >
    <slot />
  </AlertDialogCancel>
</template>
