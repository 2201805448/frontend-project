<script setup>
import { 
  SwitchRoot, 
  SwitchThumb 
} from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps(['class', 'modelValue'])
const emits = defineEmits(['update:modelValue'])
</script>

<template>
  <SwitchRoot
    v-bind="props"
    :checked="props.modelValue"
    @update:checked="emits('update:modelValue', $event)"
    :class="cn(
      'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
      props.modelValue ? 'bg-[#D4AF37]' : 'bg-[#E6D2B5]/40',
      props.class
    )"
  >
    <SwitchThumb
      :class="cn(
        'pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform',
        props.modelValue ? 'translate-x-[20px]' : 'translate-x-0'
      )"
    />
  </SwitchRoot>
</template>
