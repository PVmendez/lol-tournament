<script setup lang="ts">
import { computed } from "vue";
import type { Champion } from "../types";
const props = defineProps<{
  champion: Champion;
  small?: boolean;
  clickable?: boolean;
}>();
const emit = defineEmits<{ (e: "select", id: string): void }>();

function handleClick() {
  if (props.clickable) emit("select", props.champion.id);
}

const initials = computed(() => {
  const parts = props.champion.name.split(" ");
  if (parts.length === 1) return props.champion.name.slice(0, 2).toUpperCase();
  const a = parts[0] && parts[0][0] ? parts[0][0] : "";
  const b = parts[1] && parts[1][0] ? parts[1][0] : "";
  return (a + b).toUpperCase();
});

function hashToColors(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  const c1 = `hsl(${h % 360} 60% 40%)`;
  const c2 = `hsl(${(h + 60) % 360} 60% 60%)`;
  return `linear-gradient(135deg, ${c1}, ${c2})`;
}

const fallbackBg = computed(() => hashToColors(props.champion.name));
</script>

<template>
  <div
    :class="['champ-card', { small: props.small, clickable: props.clickable }]"
    @click="handleClick"
    role="button"
    :tabindex="props.clickable ? 0 : -1"
  >
    <div class="thumb">
      <template v-if="props.champion.imageUrl">
        <img
          class="thumb-img"
          :src="props.champion.imageUrl"
          :alt="props.champion.name"
        />
      </template>
      <template v-else>
        <div class="thumb-fallback" :style="{ background: fallbackBg }">
          {{ initials }}
        </div>
      </template>
    </div>
    <div class="info">
      <div class="name">{{ props.champion.name }}</div>
      <div class="tag">
        {{ props.champion.tags?.[0] || props.champion.title }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.champ-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-radius: 8px;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.02),
    rgba(255, 255, 255, 0.01)
  );
  border: 1px solid rgba(255, 255, 255, 0.03);
}
.champ-card.small {
  padding: 6px;
  border-radius: 6px;
}
.thumb {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-size: cover;
  background-position: center;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.03);
}
.champ-card.small .thumb {
  width: 36px;
  height: 36px;
}
.thumb-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  border-radius: 6px;
}
.thumb-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.95);
  font-weight: 800;
  border-radius: 6px;
}
.info {
  display: flex;
  flex-direction: column;
}
.name {
  font-weight: 700;
  color: var(--primary);
}
.tag {
  font-size: 12px;
  color: var(--text-muted);
}
.champ-card.clickable {
  cursor: pointer;
  transition: transform 140ms ease, box-shadow 160ms ease;
}
.champ-card.clickable:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 28px rgba(10, 140, 255, 0.12);
}
</style>
