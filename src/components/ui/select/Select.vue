<script setup>
import { SelectRoot } from 'reka-ui'

const props = defineProps()
const emits = defineEmits(['update:modelValue'])
</script>

<template>
  <SelectRoot v-bind="props" @update:model-value="emits('update:modelValue', $event)">
    <slot />
  </SelectRoot>
</template>
