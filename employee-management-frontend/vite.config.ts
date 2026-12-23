import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import geo from 'vite-plugin-geo';
export default defineConfig({
  plugins: [react(), tailwindcss(),
       geo({
      domain: 'https://ems.mavionaerospace.com', // your final domain
    }),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})