import { createApp } from "vue";
import "./style.css";
import App from "./App.vue";
import router from "./router";

import Antd from "ant-design-vue";
import "@fortawesome/fontawesome-free/css/all.min.css";

createApp(App).use(router).use(Antd).mount("#app");
