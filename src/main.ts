import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from '@/app/App.vue';
import { router } from '@/app/router';
import { useGameStore } from '@/app/stores/gameStore';
import { SaveManager } from '@/application/services/SaveManager';
import { DexieSaveRepository } from '@/infrastructure/database/repositories/DexieSaveRepository';
import { GameDatabase } from '@/infrastructure/database/GameDatabase';
import '@/presentation/styles/main.css';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);

// Composition root: monta a persistência (Dexie/IndexedDB) e injeta na store.
// A interface nunca cria essas dependências diretamente.
const saveManager = new SaveManager(new DexieSaveRepository(new GameDatabase()));
useGameStore(pinia).configurePersistence(saveManager);

app.mount('#app');
