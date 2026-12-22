<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { X } from '@lucide/vue'

defineProps<{ title: string }>()
const dialog = useTemplateRef('dialog')
defineExpose({
  open: () => dialog.value?.showModal(),
  close: () => dialog.value?.close(),
})
</script>

<template>
  <dialog ref="dialog" :aria-label="title" @click.self="dialog?.close()">
    <div class="content">
      <header>
        <h2>{{ title }}</h2>
        <button class="icon-button" aria-label="Закрыть" @click="dialog?.close()">
          <X :size="21" />
        </button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(440px, 100% - 24px);
  border: none;
  padding: 0;
  border-radius: 20px;
  color: var(--ink);
  box-shadow: 0 16px 70px #112c5526;
}
dialog::backdrop {
  background: #0e224659;
  backdrop-filter: blur(3px);
}
.content {
  padding: clamp(18px, 4vw, 28px);
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
h2 {
  font-size: 21px;
}
</style>
