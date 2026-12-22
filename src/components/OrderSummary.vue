<script setup lang="ts">
import { computed } from 'vue'
import { Check, Download, FileClock } from '@lucide/vue'
import { stages, order, money, type Stage, type snapshot } from '../order'
import { steps } from '../stages'
import pallet from '../assets/pallet.webp'

const props = defineProps<{ stage: Stage; state: ReturnType<typeof snapshot> }>()
const current = computed(() => stages.indexOf(props.stage))
const invoiceUrl = import.meta.env.BASE_URL + order.invoice.url.slice(1)
const paymentLabels = { unissued: 'Не выставлен', unpaid: 'Не оплачен', paid: 'Оплачен' }
</script>

<template>
  <div class="summary" aria-live="polite">
    <section class="progress" aria-label="Обработка заявки">
      <div class="overview">
        <div class="message">
          <h2>{{ steps[stage].title }}</h2>
          <p>{{ steps[stage].detail }}</p>
        </div>
        <img :src="pallet" alt="" width="768" height="512" />
      </div>
      <ol aria-label="Этапы заявки">
        <li
          v-for="(key, index) in stages"
          :key="key"
          :class="{ done: index < current, active: index === current }"
          :aria-current="index === current ? 'step' : undefined"
        >
          <span class="point">
            <Check
              v-if="index < current || (key === 'shipped' && stage === key)"
              :size="14"
              :stroke-width="3"
            />
          </span>
          <span v-if="index < current" class="sr-only">Завершено. </span>
          <span :class="{ long: key === 'offered' }">{{ steps[key].label }}</span>
          <span v-if="key === 'offered'" class="short">Сверка</span>
        </li>
      </ol>
    </section>
    <section class="invoice surface" aria-label="Счёт и оплата">
      <div class="invoice-head">
        <h2>
          Счёт<span v-if="state.invoiceAvailable"> №&nbsp;{{ order.invoice.number }}</span>
        </h2>
        <span class="badge" :class="state.payment">{{ paymentLabels[state.payment] }}</span>
      </div>
      <template v-if="state.totalKopecks !== null">
        <strong class="amount">{{ money(state.totalKopecks) }}</strong>
        <p v-if="stage === 'matching'">
          За {{ state.matchedCount }} из {{ state.items.length }} позиций. После подбора последней
          сумма может измениться.
        </p>
        <p v-else-if="state.payment === 'paid'">
          Оплата за {{ state.matchedCount }} позиций получена. В PDF указан статус на дату
          выставления счёта.
        </p>
        <p v-else>
          В счёте {{ state.matchedCount }} из {{ state.items.length }} позиций. На оставшуюся
          позицию будет отдельный счёт.
        </p>
        <a
          aria-describedby="invoice-note"
          class="download"
          :href="invoiceUrl"
          :download="order.invoice.filename"
        >
          <Download :size="19" />
          Скачать счёт
          <span>PDF</span>
        </a>
        <small id="invoice-note">Учебный счёт, не для оплаты</small>
      </template>
      <div v-else class="waiting">
        <FileClock :size="33" :stroke-width="1.6" />
        <p>Сумма и счёт появятся, когда поставщики подтвердят цены.</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(350px, 33%, 405px);
  gap: 20px;
}
.progress {
  isolation: isolate;
  overflow: hidden;
  position: relative;
  padding: 18px 30px 24px;
  border: 1px solid #dce7fa;
  border-radius: var(--radius);
  background: linear-gradient(110deg, #eff5ff 1%, #e6f0ff 61%, #d7e7ff);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 18px;
}
.progress::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background:
    repeating-linear-gradient(30deg, #94b5eb55 0 1px, transparent 1px 32px),
    repeating-linear-gradient(-30deg, #94b5eb55 0 1px, transparent 1px 32px);
  mask-image: radial-gradient(ellipse 52% 84% at 91% 25%, #000 10%, transparent 98%);
}
.overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex: 1;
}
.message {
  padding-block: 10px;
}
h2 {
  font-size: clamp(24px, 2.15vw, 29px);
}
p {
  font-size: 15px;
  color: #435778;
  font-weight: 500;
  line-height: 1.55;
}
.message p {
  max-width: 375px;
  margin-top: 12px;
}
.overview img {
  width: min(36%, 242px);
  height: auto;
  filter: drop-shadow(0 11px 9px #29427826);
  margin-right: 1%;
}
ol {
  list-style: none;
  padding: 0;
  margin: 0 30px;
  display: flex;
}
li {
  display: grid;
  grid-template-columns: 0;
  justify-items: center;
  gap: 9px;
  font-size: 13px;
  font-weight: 600;
  color: #4c5f7c;
  position: relative;
  flex: 1;
}
li:last-child {
  flex: 0;
}
li:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 11px;
  height: 2px;
  width: 100%;
  z-index: -1;
  background: #c1d1eb;
}
li.done:not(:last-child)::after {
  background: var(--accent);
}
.short {
  display: none;
}
.point {
  width: 24px;
  height: 24px;
  border: 2px solid #b6c8e3;
  color: white;
  border-radius: 50%;
  background: #f7faff;
  display: grid;
  place-items: center;
}
.done,
.active {
  color: #164bd4;
  font-weight: 750;
}
.done .point,
.active .point {
  background: var(--accent);
  border-color: var(--accent);
}
.active .point {
  box-shadow: 0 0 0 5px #285df420;
}
.active .point:empty::after {
  content: '';
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: white;
}
.invoice small {
  color: var(--muted);
  font-size: 12px;
  margin-top: 9px;
  text-align: center;
}
.invoice {
  padding: 22px 26px 16px;
  display: flex;
  flex-direction: column;
}
.invoice-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.invoice-head h2 {
  font-size: 15px;
  letter-spacing: -0.015em;
  font-weight: 700;
}
.badge {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  font-size: 12px;
  line-height: 1.4;
  font-weight: 700;
  border-radius: 20px;
  color: #51617b;
  background: var(--canvas);
}
.badge::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.unpaid {
  background: #fff3de;
  color: #9a5305;
}
.unpaid::before {
  background: #ee9216;
}
.paid {
  background: #e2f9ef;
  color: #087950;
}
.amount {
  display: block;
  font-size: 36px;
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.045em;
  margin: 14px 0 6px;
}
.invoice p {
  font-size: 14px;
  color: var(--muted);
  line-height: 1.5;
  margin-bottom: 16px;
}
.download {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: auto;
  background: var(--accent);
  color: white;
  border-radius: 11px;
  height: 48px;
  font-size: 15px;
  font-weight: 700;
  text-decoration: none;
  transition: background 0.16s ease;
}
.download:hover {
  background: #1347cf;
}
.download:active {
  background: #123ba2;
}
.download span {
  border-left: 1px solid #ffffff66;
  padding-left: 10px;
  color: #e4ecff;
  font-size: 13px;
  font-weight: 600;
}
.waiting {
  margin: auto 0;
  color: var(--accent);
  padding-top: 20px;
}
.waiting p {
  margin: 10px 0 0;
}
@media (min-width: 941px) and (max-width: 1110px) {
  .progress {
    padding-inline: 22px;
  }
  .overview img {
    width: 32%;
  }
  .invoice {
    padding-inline: 21px;
  }
  li {
    font-size: 12px;
  }
}
@media (max-width: 940px) {
  .summary {
    grid-template-columns: 1fr;
    gap: 14px;
  }
  .invoice {
    display: grid;
    grid-template-columns: 1fr auto;
    column-gap: 22px;
    padding: 20px 24px;
    align-items: center;
  }
  .invoice-head {
    justify-content: start;
    gap: 12px;
  }
  .invoice p {
    margin-bottom: 0;
  }
  .amount {
    font-size: 30px;
    margin: 9px 0 3px;
  }
  .invoice small {
    grid-column: 2;
    grid-row: 3;
    align-self: start;
  }
  .download {
    grid-column: 2;
    grid-row: 1/3;
    align-self: end;
    margin: 0;
    padding-inline: 24px;
  }
  .waiting {
    grid-column: 1/-1;
    display: flex;
    gap: 10px;
    align-items: center;
    padding-top: 10px;
  }
  .waiting p {
    margin: 0;
  }
}
@media (max-width: 640px) {
  .progress {
    padding: 20px 18px;
    gap: 22px;
  }
  .overview {
    gap: 8px;
  }
  .message {
    padding: 0;
  }
  .message h2 {
    font-size: clamp(17px, 5vw, 23px);
  }
  .message p {
    font-size: 13px;
    margin-top: 8px;
  }
  .overview img {
    width: 32%;
    margin: 0 -8px 0 0;
    flex-shrink: 0;
  }
  ol {
    margin-inline: 16px;
  }
  li {
    font-size: 11px;
    gap: 8px;
  }
  .point {
    width: 20px;
    height: 20px;
  }
  li:not(:last-child)::after {
    top: 9px;
  }
  .invoice {
    display: flex;
    align-items: stretch;
    padding: 16px 18px 12px;
  }
  .invoice small {
    align-self: center;
  }
  .invoice-head {
    justify-content: space-between;
    gap: 6px;
  }
  .invoice-head h2 {
    font-size: 14px;
  }
  .invoice p {
    font-size: 13px;
  }
  .download {
    margin-top: 16px;
    height: 46px;
    align-self: stretch;
  }
}
@media (max-width: 435px) {
  .long {
    display: none;
  }
  .short {
    display: block;
  }
}
@media (max-width: 374px) {
  ol {
    margin-inline: 12px;
  }
  li {
    font-size: 10px;
  }
  .invoice-head h2 {
    font-size: 13px;
  }
  .badge {
    font-size: 11px;
    padding: 4px 7px;
  }
}
</style>
