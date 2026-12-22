<script setup lang="ts">
import { ref, useTemplateRef, onUnmounted } from 'vue'
import { Building2, Check, ChevronDown, Copy, SlidersHorizontal } from '@lucide/vue'
import { order, stages, type Stage } from '../order'
import { steps } from '../stages'
import ModalDialog from './ModalDialog.vue'

const stage = defineModel<Stage>({ required: true })
const details = useTemplateRef('details')
const demo = useTemplateRef('demo')
const copyFeedback = ref('')
let timer: ReturnType<typeof setTimeout>

async function copyNumber() {
  try {
    await navigator.clipboard.writeText(order.number)
    copyFeedback.value = 'Номер скопирован'
  } catch {
    copyFeedback.value = 'Выделите номер и скопируйте вручную'
  }
  clearTimeout(timer)
  timer = setTimeout(() => (copyFeedback.value = ''), 2400)
}
onUnmounted(() => clearTimeout(timer))

function selectStage(value: Stage) {
  stage.value = value
  demo.value?.close()
}
</script>

<template>
  <header class="site-header">
    <div class="wrap bar">
      <div class="brand">
        <img src="/mark.svg" alt="" width="34" height="34" />
        Гектор
        <span>Кабинет покупателя</span>
      </div>
      <button class="buyer" aria-haspopup="dialog" @click="details?.open()">
        <span class="company-icon"><Building2 :size="19" /></span>
        <span class="company-name">{{ order.payer.name }}<small>Реквизиты покупателя</small></span>
        <ChevronDown :size="16" />
      </button>
    </div>
  </header>
  <div class="wrap heading">
    <div class="number">
      <h1>Заявка №&nbsp;{{ order.number }}</h1>
      <button
        class="icon-button"
        aria-label="Скопировать номер заявки"
        title="Скопировать номер заявки"
        @click="copyNumber"
      >
        <Copy :size="18" />
      </button>
      <span class="feedback" role="status">{{ copyFeedback }}</span>
    </div>
    <button class="demo" aria-haspopup="dialog" @click="demo?.open()">
      <SlidersHorizontal :size="16" />
      Демо-режим
      <ChevronDown :size="15" />
    </button>
  </div>
  <ModalDialog ref="details" title="Реквизиты покупателя">
    <p class="intro">Покупатель и плательщик</p>
    <strong>{{ order.payer.name }}</strong>
    <dl>
      <dt>ИНН</dt>
      <dd>{{ order.payer.inn }}</dd>
      <dt>КПП</dt>
      <dd>{{ order.payer.kpp }}</dd>
      <dt>Адрес</dt>
      <dd>{{ order.payer.address }}</dd>
      <dt>Эл. почта</dt>
      <dd>{{ order.payer.email }}</dd>
    </dl>
    <p class="note">{{ order.payer.note }}</p>
  </ModalDialog>
  <ModalDialog ref="demo" title="Демо-режим">
    <p class="intro">
      Выберите этап, чтобы увидеть заявку глазами покупателя. Изменения видны только вам.
    </p>
    <button
      v-for="value in stages"
      :key="value"
      class="choice"
      :aria-pressed="stage === value"
      @click="selectStage(value)"
    >
      {{ steps[value].title }}
      <Check v-if="stage === value" :size="18" />
    </button>
  </ModalDialog>
</template>

<style scoped>
.site-header {
  background: white;
  border-bottom: 1px solid var(--line);
}
.bar,
.brand,
.buyer,
.heading,
.number,
.choice,
.demo {
  display: flex;
  align-items: center;
}
.bar,
.heading,
.choice {
  justify-content: space-between;
}
.bar {
  height: 74px;
}
.brand {
  gap: 9px;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.055em;
}
.brand span {
  border-left: 1px solid #dfe3ed;
  padding-left: 20px;
  margin-left: 12px;
  color: var(--muted);
  font-size: 14px;
  font-weight: 550;
  letter-spacing: -0.01em;
}
.buyer {
  gap: 11px;
  font-size: 14px;
  font-weight: 700;
  min-height: 44px;
}
.buyer:hover {
  color: var(--accent);
}
.company-name {
  text-align: left;
}
.company-name small {
  display: block;
  color: var(--muted);
  font-size: 12px;
  font-weight: 550;
}
.company-icon {
  display: grid;
  place-items: center;
  color: var(--accent);
  background: var(--tint);
  width: 36px;
  height: 36px;
  border-radius: 50%;
}
.heading {
  margin-block: 34px 24px;
  gap: 8px;
}
.number {
  position: relative;
  gap: 6px;
}
.feedback:not(:empty) {
  position: absolute;
  z-index: 3;
  top: 100%;
  right: 0;
  padding: 6px 12px;
  background: var(--ink);
  color: white;
  font-size: 13px;
  border-radius: 8px;
}
.demo {
  min-height: 38px;
  background: white;
  font-weight: 650;
  color: #43516b;
  border: 1px solid #dbe1ec;
  border-radius: 10px;
  padding: 0 14px;
  font-size: 13px;
  gap: 9px;
}
.demo:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.intro {
  color: var(--muted);
  font-size: 14px;
  margin-bottom: 10px;
}
dl {
  margin-block: 20px;
  padding-block: 20px;
  border-block: 1px solid var(--line);
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px 20px;
  font-size: 14px;
}
dt,
.note {
  color: var(--muted);
}
dd {
  margin: 0;
  font-weight: 650;
}
.note {
  font-size: 13px;
}
.choice {
  width: 100%;
  font-size: 15px;
  padding: 14px;
  font-weight: 650;
  border-radius: 10px;
}
.choice:hover {
  background: var(--canvas);
}
.choice[aria-pressed='true'] {
  color: var(--accent);
  background: var(--tint);
}
@media (max-width: 720px) {
  .bar {
    height: 64px;
  }
  .brand {
    font-size: 23px;
  }
  .brand img {
    width: 30px;
    height: 30px;
  }
  .company-name small {
    font-size: 11px;
    margin-top: 2px;
    white-space: nowrap;
  }
  .brand span {
    display: none;
  }
  .buyer {
    gap: 7px;
    font-size: 12px;
  }
  .company-name {
    max-width: min(45vw, 170px);
    text-align: left;
    line-height: 1.25;
  }
  .heading {
    margin-block: 22px 16px;
  }
  .number {
    gap: 0;
  }
  .demo {
    padding: 0 10px;
    font-size: 12px;
    gap: 6px;
  }
  .demo svg:last-child {
    display: none;
  }
}
@media (max-width: 399px) {
  .demo svg:first-child {
    display: none;
  }
  .demo {
    padding: 0 8px;
  }
  .buyer .company-icon {
    display: none;
  }
}
</style>
