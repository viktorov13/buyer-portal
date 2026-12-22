<script setup lang="ts">
import { computed, ref } from 'vue'
import OrderHeader from './components/OrderHeader.vue'
import OrderItems from './components/OrderItems.vue'
import OrderSummary from './components/OrderSummary.vue'
import { order, snapshot, type Stage } from './order'

const stage = ref<Stage>('matching')
const state = computed(() => snapshot(stage.value))
document.title = 'Заявка №' + order.number + ' — Гектор'
</script>

<template>
  <OrderHeader v-model="stage" />
  <main class="wrap">
    <OrderSummary :stage="stage" :state="state" />
    <OrderItems :key="stage" :state="state" />
  </main>
  <footer class="wrap">Учебные данные. Счёт не предназначен для оплаты.</footer>
</template>

<style scoped>
footer {
  padding: 28px 0 40px;
  font-size: 13px;
  color: var(--muted);
  text-align: center;
}
</style>
