<script setup>
import { DialogRoot } from 'reka-ui'

const props = defineProps()
const emits = defineEmits(['update:open'])
</script>

<template>
  <DialogRoot v-bind="props" @update:open="emits('update:open', $event)">
    <slot />
  </DialogRoot>
</template>
