<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, Clock3, Search, SearchX, Truck, X } from '@lucide/vue'
import { money, type Item, type snapshot } from '../order'

const { state } = defineProps<{ state: ReturnType<typeof snapshot> }>()
type Filter = 'all' | Item['status']
const filter = ref<Filter>('all')
const query = ref('')
const filters = computed(
  () =>
    [
      { id: 'all', label: 'Все', count: state.items.length },
      { id: 'matched', label: 'Подобраны', count: state.matchedCount },
      { id: 'pending', label: 'В подборе', count: state.pendingCount },
    ] as const,
)

function normalize(value: string) {
  return value.trim().toLowerCase().replaceAll('ё', 'е')
}
const results = computed(() => {
  const tokens = normalize(query.value).split(/\s+/)
  return state.items.filter((item) => {
    if (filter.value !== 'all' && item.status !== filter.value) return false
    const text = normalize([item.clientName, item.supplierName, item.supplierSku].join(' '))
    return tokens.every((token) => text.includes(token))
  })
})

function reset() {
  filter.value = 'all'
  query.value = ''
}

function delivery(eta: string) {
  return eta.replace(/(\d)-(\d)/, '$1–$2').replace(' после оплаты', '')
}
</script>

<template>
  <section class="items surface" aria-labelledby="items-title">
    <div class="toolbar">
      <h2 id="items-title">Состав заявки</h2>
      <div class="filters" role="group" aria-label="Статус позиций">
        <button
          v-for="tab in filters"
          :key="tab.id"
          :aria-pressed="filter === tab.id"
          :disabled="tab.count === 0"
          @click="filter = tab.id"
        >
          {{ tab.id === 'pending' && !state.invoiceAvailable ? 'Ожидают' : tab.label }}
          <span>{{ tab.count }}</span>
        </button>
      </div>
      <div class="search">
        <Search :size="17" />
        <input
          v-model="query"
          type="search"
          aria-label="Поиск по названию или артикулу"
          placeholder="Поиск по товарам"
        />
        <button v-if="query" class="icon-button" aria-label="Очистить поиск" @click="query = ''">
          <X :size="17" />
        </button>
      </div>
    </div>
    <p role="status" class="sr-only">
      Показано позиций {{ results.length }} из {{ state.items.length }}
    </p>
    <table v-if="results.length" aria-labelledby="items-title">
      <thead>
        <tr>
          <th scope="col" class="id">№</th>
          <th scope="col" class="requested">Ваша позиция</th>
          <th scope="col" class="offered">Предложение поставщика</th>
          <th scope="col" class="qty">Кол-во</th>
          <th scope="col" class="price">Цена за ед.</th>
          <th scope="col" class="total">Сумма</th>
          <th scope="col" class="eta"><Truck :size="16" />Отгрузка</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in results" :key="item.id" :class="{ pending: item.status === 'pending' }">
          <td class="id">{{ item.id }}</td>
          <td class="requested">
            <span class="mobile-label">Ваша позиция №&nbsp;{{ item.id }}</span>
            {{ item.clientName }}
          </td>
          <td class="offered">
            <ArrowRight class="arrow" :size="17" />
            <template v-if="item.status === 'matched'">
              <span class="mobile-label" aria-hidden="true">Предложение поставщика</span>
              {{ item.supplierName }}
              <span class="sku">Арт. {{ item.supplierSku }}</span>
            </template>
            <template v-else>
              <span class="pending-label"
                ><Clock3 :size="15" />{{
                  state.invoiceAvailable ? 'В подборе' : 'Ждёт подбора'
                }}</span
              >
              <span class="sku">Цена и срок пока неизвестны</span>
            </template>
          </td>
          <td class="qty">
            <span class="mobile-label" aria-hidden="true">Кол-во</span>{{ item.quantity }}
            {{ item.unit }}
          </td>
          <template v-if="item.status === 'matched'">
            <td class="price">
              <span class="mobile-label" aria-hidden="true">Цена за ед.</span
              >{{ money(item.unitPriceKopecks) }}
            </td>
            <td class="total">
              <span class="mobile-label" aria-hidden="true">Сумма</span
              >{{ money(item.lineTotalKopecks) }}
            </td>
            <td class="eta">
              <span class="mobile-label" aria-hidden="true"><Truck :size="16" /> Отгрузка</span>
              <template v-if="item.shippingEta">
                {{ delivery(item.shippingEta) }}
                <span v-if="item.shippingEta.endsWith(' после оплаты')" class="condition"
                  >после оплаты</span
                >
              </template>
              <template v-else>Срок уточняется</template>
            </td>
          </template>
          <td v-else colspan="3" class="excluded">
            {{ state.invoiceAvailable ? 'Не входит в счёт' : 'Ожидаем предложение' }}
          </td>
        </tr>
      </tbody>
    </table>
    <div v-else class="empty">
      <SearchX :size="34" />
      <strong>Товары не найдены</strong>
      <p>Проверьте название, артикул или фильтр.</p>
      <button @click="reset">Сбросить поиск и фильтр</button>
    </div>
    <div v-if="state.totalKopecks !== null" class="invoice-total">
      <span>Итого по счёту за {{ state.matchedCount }} из {{ state.items.length }} позиций</span>
      <strong>{{ money(state.totalKopecks) }}</strong>
    </div>
  </section>
</template>

<style scoped>
.items {
  margin-top: 24px;
  overflow: hidden;
}
.toolbar {
  display: flex;
  align-items: center;
  padding: 22px 26px;
  gap: 28px;
}
.filters {
  display: flex;
  align-items: center;
  gap: 5px;
}
.filters button {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  color: var(--muted);
  font-size: 14px;
  font-weight: 650;
}
.filters button:hover {
  background: var(--canvas);
}
.filters button[aria-pressed='true'] {
  background: var(--tint);
  color: #164bd4;
}
.filters button:disabled {
  opacity: 0.65;
  cursor: default;
  background: none;
}
.filters span {
  font-size: 12px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
  background: #edf0f6;
  color: #54627a;
  padding-inline: 6px;
  border-radius: 6px;
  line-height: 20px;
}
.filters button[aria-pressed='true'] span {
  background: var(--accent);
  color: white;
}
.search {
  width: clamp(210px, 21vw, 264px);
  margin-left: auto;
  position: relative;
  color: var(--muted);
}
.search > svg {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}
.search input {
  display: block;
  width: 100%;
  min-width: 0;
  height: 40px;
  border-radius: 10px;
  border: 1px solid #dce2ed;
  background: white;
  appearance: none;
  padding: 0 34px 0 39px;
  font-size: 14px;
  color: var(--ink);
}
input::-webkit-search-cancel-button {
  appearance: none;
}
input::placeholder {
  color: #687993;
  opacity: 1;
}
.search button {
  position: absolute;
  right: 2px;
  top: 2px;
}
table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 14px;
  line-height: 1.5;
}
th,
td {
  text-align: left;
  padding-inline: 12px;
}
th {
  padding-block: 13px;
  background: #f7f9fc;
  font-weight: 650;
  font-size: 13px;
  color: var(--muted);
  border-block: 1px solid var(--line);
}
td {
  padding-block: 19px;
  font-weight: 550;
  border-bottom: 1px solid var(--line);
}
.id {
  width: 5%;
  text-align: center;
  color: var(--muted);
}
.requested {
  width: 23%;
}
.offered {
  width: 29%;
  position: relative;
  padding-left: 42px;
}
td.offered {
  font-weight: 700;
}
.arrow {
  position: absolute;
  left: 4px;
  top: 50%;
  transform: translateY(-50%);
  color: #889ab5;
}
.sku,
.condition {
  display: block;
  font-size: 12px;
  color: var(--muted);
  font-weight: 500;
  margin-top: 4px;
}
.qty,
.price,
.total {
  white-space: nowrap;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.qty {
  width: 8%;
}
.price {
  width: 10%;
}
.total {
  width: 10%;
}
td.total {
  font-weight: 750;
  font-size: 15px;
}
.eta {
  padding-left: clamp(18px, 2.7vw, 40px);
}
th.eta svg {
  vertical-align: -3px;
  margin-right: 7px;
}
td.eta {
  font-size: 13px;
  font-weight: 650;
}
.pending {
  background: #fffaf1;
}
.pending-label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #925100;
  font-weight: 700;
}
.excluded {
  font-size: 13px;
  color: #745431;
  text-align: right;
  padding-right: 26px;
}
.invoice-total {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 22px 26px;
  gap: 22px;
  background: #f8faff;
}
.invoice-total span {
  font-size: 14px;
  color: var(--muted);
}
.invoice-total strong {
  white-space: nowrap;
  font-size: 22px;
  letter-spacing: -0.03em;
  font-weight: 800;
}
.mobile-label {
  display: none;
}
.empty {
  text-align: center;
  padding: 42px 12px;
  color: var(--muted);
  border-top: 1px solid var(--line);
  font-size: 14px;
}
.empty strong {
  display: block;
  font-size: 18px;
  color: var(--ink);
  margin: 8px 0;
}
.empty button {
  color: var(--accent);
  font-weight: 700;
  margin-top: 12px;
  min-height: 40px;
}
@media (min-width: 941px) and (max-width: 1160px) {
  .toolbar {
    gap: 14px;
    padding-inline: 20px;
  }
  .filters button {
    font-size: 13px;
    padding-inline: 9px;
  }
  table,
  td.total {
    font-size: 13px;
  }
  th {
    font-size: 12px;
  }
  th,
  td {
    padding-inline: 7px;
  }
  .offered {
    padding-left: 30px;
  }
  .eta {
    padding-left: 12px;
  }
}
@media (max-width: 940px) {
  .toolbar {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 16px;
    padding: 20px 24px;
  }
  .filters {
    grid-column: 1/-1;
    grid-row: 2;
  }
  .search {
    width: min(100%, 274px);
  }
  .search input {
    font-size: 16px;
  }
  table,
  tbody {
    display: block;
  }
  thead {
    position: absolute;
    clip-path: inset(50%);
    overflow: hidden;
    width: 1px;
    height: 1px;
  }
  tr {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    align-items: start;
    gap: 14px 20px;
    padding: 20px 24px;
    border-top: 1px solid var(--line);
  }
  .items td {
    display: block;
    border: 0;
    width: auto;
    padding: 0;
  }
  .items .id,
  .arrow {
    display: none;
  }
  .mobile-label {
    display: block;
    font-size: 12px;
    font-weight: 550;
    color: var(--muted);
    margin-bottom: 4px;
  }
  .requested,
  .offered {
    grid-column: 1/-1;
  }
  .qty,
  .price,
  .total {
    font-size: 14px;
    font-weight: 650;
  }
  .qty {
    text-align: left;
  }
  .price {
    text-align: center;
  }
  .items .eta {
    display: flex;
    grid-column: 1/-1;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    font-size: 13px;
  }
  .eta .mobile-label {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    margin: 0 6px 0 0;
  }
  .condition {
    display: inline;
    margin: 0;
    font-size: inherit;
    font-weight: inherit;
    color: inherit;
  }
  .excluded {
    grid-column: 2/-1;
    align-self: end;
  }
  .invoice-total {
    border-top: 1px solid var(--line);
    justify-content: space-between;
  }
}
@media (min-width: 641px) and (max-width: 940px) {
  tr {
    grid-template-columns: repeat(6, 1fr);
  }
  .requested,
  .offered {
    grid-column: span 3;
  }
  .qty,
  .price {
    text-align: left;
  }
  .items .eta {
    grid-column: 4/-1;
    justify-self: end;
  }
  .excluded {
    grid-column: 2/-1;
  }
}
@media (max-width: 640px) {
  .items {
    margin-top: 16px;
  }
  .toolbar {
    padding: 18px 16px 14px;
    gap: 12px;
    grid-template-columns: 1fr;
  }
  .filters {
    justify-content: space-between;
    gap: 0;
  }
  .filters button {
    font-size: 13px;
    padding-inline: 8px;
    gap: 5px;
    min-height: 38px;
  }
  .filters span {
    font-size: 11px;
    line-height: 18px;
    padding-inline: 5px;
  }
  .search {
    width: 100%;
  }
  .search input::placeholder {
    font-size: 14px;
  }
  tr {
    padding: 18px 16px;
    column-gap: 8px;
  }
  .items .qty,
  .items .price,
  .items .total {
    border-top: 1px dashed #dfe5ef;
    padding-top: 12px;
  }
  .pending .qty {
    border: none;
    padding: 0;
  }
  .items .eta {
    font-size: 12px;
  }
  .invoice-total {
    padding: 18px 16px;
  }
  .invoice-total span {
    font-size: 13px;
  }
  .invoice-total strong {
    font-size: 20px;
  }
}
@media (max-width: 374px) {
  .filters button {
    font-size: 12px;
    padding-inline: 4px;
    gap: 3px;
  }
  .filters span {
    padding-inline: 3px;
  }
  tr {
    column-gap: 5px;
  }
}
</style>
