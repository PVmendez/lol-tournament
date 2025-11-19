import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../pages/HomeView.vue";
import ChampionPage from "../pages/ChampionPage.vue";
import StatsPage from "../pages/StatsPage.vue";

const routes = [
  { path: "/", name: "Home", component: HomeView },
  { path: "/champions", name: "Champions", component: ChampionPage },
  { path: "/stats", name: "Stats", component: StatsPage },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
