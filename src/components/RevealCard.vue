<script setup lang="ts">
import { onMounted, watch, ref, computed } from "vue";
import gsap from "gsap";
import type { Champion } from "../types";

const props = defineProps<{ champion: Champion | null; revealing: boolean }>();
const cardRef = ref<HTMLElement | null>(null);

const initials = computed(() => {
  const c = props.champion;
  if (!c) return "";
  const parts = c.name.split(" ");
  if (parts.length === 1) return c.name.slice(0, 2).toUpperCase();
  const a = parts[0] && parts[0][0] ? parts[0][0] : "";
  const b = parts[1] && parts[1][0] ? parts[1][0] : "";
  return (a + b).toUpperCase();
});

function hashToColors(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
  const c1 = `hsl(${h % 360} 60% 30%)`;
  const c2 = `hsl(${(h + 60) % 360} 60% 50%)`;
  return `linear-gradient(135deg, ${c1}, ${c2})`;
}

const fallbackBg = computed(() =>
  props.champion
    ? hashToColors(props.champion.name)
    : "linear-gradient(180deg,#0b0b0b,#121212)"
);

onMounted(() => {
  if (cardRef.value) {
    gsap.set(cardRef.value, { scale: 0.92, rotateX: -6, opacity: 0.9 });
  }
});

watch(
  () => props.champion,
  (c) => {
    if (!c || !cardRef.value) return;
    const tl = gsap.timeline();
    tl.set(cardRef.value, { transformPerspective: 800 });
    tl.fromTo(
      cardRef.value,
      { y: -30, scale: 0.85, opacity: 0 },
      { y: 0, scale: 1, opacity: 1, duration: 0.8, ease: "power3.out" }
    );
    tl.to(
      cardRef.value,
      { boxShadow: "0 30px 80px rgba(210,140,40,0.25)", duration: 0.6 },
      "-=.4"
    );
    tl.fromTo(
      cardRef.value,
      { rotateY: 20 },
      { rotateY: 0, duration: 0.8, ease: "power2.out" },
      "-=.8"
    );
  }
);
</script>

<template>
  <div class="reveal-outer">
    <div class="reveal-card" ref="cardRef">
      <div v-if="champion" class="champion-area">
        <template v-if="champion.splashUrl">
          <div
            class="champion-image"
            :style="{ backgroundImage: 'url(' + champion.splashUrl + ')' }"
          ></div>
        </template>
        <template v-else>
          <div
            class="champion-image-fallback"
            :style="{ background: fallbackBg }"
          >
            {{ initials }}
          </div>
        </template>
        <div class="champion-meta">
          <div class="champ-name">{{ champion.name }}</div>
          <div class="champ-role">
            {{ champion.tags?.[0] || champion.title }}
          </div>
        </div>
      </div>
      <div v-else class="placeholder">Aún no hay selección</div>
    </div>
  </div>
</template>

<style scoped>
.reveal-outer {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}
.reveal-card {
  width: 420px;
  height: 320px;
  border-radius: 14px;
  overflow: hidden;
  background: linear-gradient(180deg, var(--dark-light), #07090b);
  border: 1px solid rgba(255, 255, 255, 0.03);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
}
.champion-area {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.champion-image {
  flex: 1;
  background-size: cover;
  background-position: center;
}
.champion-image-fallback {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.95);
  font-weight: 900;
  font-size: 48px;
}
.champion-meta {
  padding: 12px;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.7));
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.champ-name {
  font-size: 20px;
  font-weight: 800;
  color: var(--secondary);
}
.champ-role {
  font-weight: 700;
  color: var(--text);
}
.placeholder {
  color: #888;
}

.reveal-card::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 14px;
  box-shadow: 0 20px 60px rgba(10, 140, 255, 0.04) inset;
}
</style>
