<script setup>
import {
  DropdownMenuContent,
  DropdownMenuPortal,
  DropdownMenuArrow,
  useForwardPropsEmits
} from 'reka-ui'
import { cn } from '@/lib/utils'

const props = defineProps({
  forceMount: { type: Boolean },
  loop: { type: Boolean },
  align: { type: String },
  alignOffset: { type: Number },
  side: { type: String },
  sideOffset: { type: Number, default: 4 },
  avoidCollisions: { type: Boolean, default: true },
  collisionBoundary: { type: [Object, Array] },
  collisionPadding: { type: [Number, Object], default: 0 },
  arrowPadding: { type: Number, default: 0 },
  sticky: { type: String, default: 'partial' },
  hideWhenDetached: { type: Boolean, default: false },
  class: { type: null }
})
const emits = defineEmits(['escapeKeyDown', 'pointerDownOutside', 'focusOutside', 'interactOutside', 'entryFocus', 'exitFocus'])

const forwarded = useForwardPropsEmits(props, emits)
</script>

<template>
  <DropdownMenuPortal>
    <DropdownMenuContent
      v-bind="forwarded"
      :class="cn(
        'z-50 min-w-[8rem] overflow-hidden rounded-[1.25rem] border border-[#E6D2B5]/40 bg-[#FDFCF5]/95 p-2 text-[#3E2723] shadow-2xl backdrop-blur-xl animate-in fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
        props.class
      )"
    >
      <slot />
      <DropdownMenuArrow class="fill-[#E6D2B5]/40" />
    </DropdownMenuContent>
  </DropdownMenuPortal>
</template>
