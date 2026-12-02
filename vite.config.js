import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Konfiguracja Vite — wtyczka React + domyślny serwer deweloperski
export default defineConfig({
  plugins: [react()],
});
