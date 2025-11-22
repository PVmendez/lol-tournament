import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../pages/HomeView.vue";
import ChampionPage from "../pages/ChampionPage.vue";
import StatsPage from "../pages/StatsPage.vue";
import DraftPage from "../pages/DraftPage.vue";
import FinalPage from "../pages/FinalPage.vue";
import FinalResults from "../components/FinalResults.vue";
// route param typing removed (not used here)

const routes = [
  { path: "/", name: "Home", component: HomeView },
  { path: "/champions", name: "Champions", component: ChampionPage },
  { path: "/stats", name: "Stats", component: StatsPage },
  { path: "/draft", name: "Draft", component: DraftPage },
  { path: "/final", name: "Final", component: FinalPage },
  // Draft final summary (results of the draft flow)
  { path: "/draft/final", name: "DraftFinal", component: FinalResults },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
