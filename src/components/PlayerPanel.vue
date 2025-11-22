<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  players: { id: string; name: string; picks: any[] }[];
  order: string[];
  current: string | null;
}>();

const orderedPlayers = computed(() =>
  props.order
    .map((id) => props.players.find((p) => p.id === id))
    .filter(Boolean)
);
</script>

<template>
  <div class="player-panel">
    <div class="order-list">
      <div
        v-for="(p, idx) in orderedPlayers"
        :key="p!.id"
        :class="['order-item', { active: p!.id === current }]"
      >
        <div class="pos">{{ idx + 1 }}</div>
        <div class="name">{{ p!.name }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.order-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.order-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.02);
  color: var(--text);
}
.order-item.active {
  box-shadow: 0 6px 18px rgba(10, 140, 255, 0.08);
  border: 1px solid rgba(10, 140, 255, 0.06);
  transform: scale(1.02);
}
.pos {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--primary), var(--primary-light));
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: var(--dark);
}
.name {
  font-weight: 600;
}
</style>
