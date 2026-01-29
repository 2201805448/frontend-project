<script setup>
import { AlertDialogRoot } from 'reka-ui'

const props = defineProps()
const emits = defineEmits(['update:open'])
</script>

<template>
  <AlertDialogRoot v-bind="props" @update:open="emits('update:open', $event)">
    <slot />
  </AlertDialogRoot>
</template>
