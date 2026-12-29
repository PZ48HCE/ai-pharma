import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPaykeServer } from './server.ts';
import { loadLocalEnv } from './services/translationService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

loadLocalEnv(projectRoot);

const port = Number(process.env.PORT || 4000);
const dbPath = path.resolve(projectRoot, process.env.DB_PATH || 'backend/data/aipharma.db');

const ctx = createPaykeServer({ dbPath });

ctx.server.listen(port, '0.0.0.0', () => {
  const stats = ctx.db.getStatsSummary();
  console.log('');
  console.log('======================================================');
  console.log(`  AI Pharma Unified API Server v5.0 running on port ${port}`);
  console.log(`  Local URL:  http://localhost:${port}/api/health`);
  console.log(`  Media URL:  http://localhost:${port}/media/products/`);
  console.log(`  Database:   ${dbPath}`);
  console.log(`  Catalog:    ${stats.totalProducts} products, ${stats.totalTranslations} translations`);
  console.log(`  Gemini AI:  ${ctx.translator.isGeminiEnabled ? 'ENABLED' : 'Clinical Rules & Dictionary Mode (set GEMINI_API_KEY in .env to enable)'}`);
  console.log('======================================================');
  console.log('');
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, async () => {
    await ctx.close();
    process.exit(0);
  });
}
