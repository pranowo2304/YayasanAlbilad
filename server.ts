import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API endpoint for parsing transaction description with Gemini
  app.post('/api/parse-transaction', async (req, res) => {
    try {
      const { description, isCredit } = req.body;
      if (!description) {
        return res.status(400).json({ error: 'Description is required' });
      }

      const prompt = `Analisis uraian/deskripsi transaksi bank berikut untuk ${isCredit ? 'Kas Masuk (Credit)' : 'Kas Keluar (Debit)'}:
"${description}"

Ekstraksi informasi berikut dalam format JSON valid:
1. "senderOrRecipient": Nama pengirim/donatur (jika kas masuk) atau nama penerima/vendor (jika kas keluar). Jika tidak ada nama, tentukan "Hamba Allah / Donatur" atau "Penerima / Vendor".
2. "category": Kategori keuangan yang sesuai dari pilihan: ["Infaq Shadaqah Harian", "Infaq Khusus Pembangunan", "Zakat Mal / Penghasilan", "Wakaf Produktif & Pembangunan", "Santunan Anak Yatim & Dhuafa", "SPP / Syahriyah Santri Mukim", "Operasional Listrik & Air", "Kebersihan & Perawatan Gedung", "Gaji & Honorarium Guru/Pengurus", "Konsumsi & Jamuan Tamu", "Operasional Umum"].
3. "refinedDescription": Uraian yang rapi dan profesional yang menjelaskan tujuan transaksi dan dari/untuk siapa.

Berikan output murni dalam format JSON object dengan kunci: senderOrRecipient, category, refinedDescription.`;

      const ai = getAiClient();
      if (!ai) {
        throw new Error('GEMINI_API_KEY not configured');
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              senderOrRecipient: { type: 'string' },
              category: { type: 'string' },
              refinedDescription: { type: 'string' },
            },
            required: ['senderOrRecipient', 'category', 'refinedDescription'],
          },
        },
      });

      const jsonStr = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(jsonStr);
      res.json(parsed);
    } catch (err: any) {
      console.warn('Gemini parse warning (falling back to smart parser):', err.message);
      // Fallback local smart parser when rate-limited or error occurs
      const { description, isCredit } = req.body;
      const desc = String(description || 'Mutasi Rekening Koran').trim();
      const upperDesc = desc.toUpperCase();

      let sender = isCredit ? 'Hamba Allah / Donatur' : 'Penerima / Vendor';
      const fromMatch = desc.match(/(?:DARI|DR[:\s]+|FROM|O\/B|ATAS NAMA|A\/N\.?|BY)\s+([A-Z0-9\s,\.]+?)(?:\s+(?:UNTUK|URAIAN|FOR|VIA|KET|\-|\/|MEMO|TO)|$)/i);
      if (fromMatch && fromMatch[1] && fromMatch[1].trim().length > 2) {
        sender = fromMatch[1].trim();
      }

      let category = isCredit ? 'Infaq Shadaqah Harian' : 'Operasional Umum';
      if (upperDesc.includes('PEMBANGUNAN') || upperDesc.includes('RENOVASI') || upperDesc.includes('GEDUNG') || upperDesc.includes('MASJID')) {
        category = isCredit ? 'Infaq Khusus Pembangunan' : 'Pembangunan & Renovasi Gedung';
      } else if (upperDesc.includes('ZAKAT') || upperDesc.includes('MAL') || upperDesc.includes('FITRAH')) {
        category = 'Zakat Mal / Penghasilan';
      } else if (upperDesc.includes('WAKAF') || upperDesc.includes('TANAH')) {
        category = 'Wakaf Produktif & Pembangunan';
      } else if (upperDesc.includes('YATIM') || upperDesc.includes('DHUAFA') || upperDesc.includes('SANTUNAN')) {
        category = 'Santunan Anak Yatim & Dhuafa';
      } else if (upperDesc.includes('SPP') || upperDesc.includes('SYAHRIYAH') || upperDesc.includes('PENDIDIKAN') || upperDesc.includes('SEKOLAH')) {
        category = 'SPP / Syahriyah Santri Mukim';
      } else if (upperDesc.includes('LISTRIK') || upperDesc.includes('PLN') || upperDesc.includes('AIR') || upperDesc.includes('PDAM')) {
        category = 'Operasional Listrik & Air';
      } else if (upperDesc.includes('KEBERSIHAN') || upperDesc.includes('SAMPAH')) {
        category = 'Kebersihan & Perawatan Gedung';
      } else if (upperDesc.includes('GAJI') || upperDesc.includes('HONOR') || upperDesc.includes('INSENTIF')) {
        category = 'Gaji & Honorarium Guru/Pengurus';
      } else if (upperDesc.includes('KONSUMSI') || upperDesc.includes('MAKAN') || upperDesc.includes('SNACK')) {
        category = 'Konsumsi & Jamuan Tamu';
      }

      res.json({
        senderOrRecipient: sender,
        category,
        refinedDescription: `${category} dari ${sender}`
      });
    }
  });

  const httpServer = http.createServer(app);
  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(import.meta.dirname, 'dist');

  if (isProduction && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    // Create Vite server in middleware mode sharing the Express HTTP server for clean WS upgrades
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    // When HMR is disabled, keep Vite's real client helpers (updateStyle, etc.)
    // while skipping the HMR WebSocket connect call that fails in proxied preview.
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) return next();
          const patched = result.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled via DISABLE_HMR=true */'
            )
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            )
            .replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              'else return;'
            );
          res.type('application/javascript').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  }

  const portArgIndex = process.argv.indexOf('--port');
  const cliPort = portArgIndex !== -1 ? Number(process.argv[portArgIndex + 1]) : NaN;
  const PORT = Number.isFinite(cliPort) && cliPort > 0 ? cliPort : Number(process.env.PORT) || 3000;

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
