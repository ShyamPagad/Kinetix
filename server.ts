import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  const resolvePublicAsset = (relPath: string): string | null => {
    const candidates = [
      path.resolve(__dirname, 'public', relPath),
      path.resolve(__dirname, 'dist', relPath),
      path.resolve(__dirname, '../public', relPath),
      path.resolve(__dirname, relPath),
    ];
    for (const p of candidates) {
      if (fs.existsSync(p)) return p;
    }
    return null;
  };

  const serveAttachment =
    (relPath: string, contentType: string, filename: string, notFoundMessage: string) =>
    (_req: express.Request, res: express.Response) => {
      const assetPath = resolvePublicAsset(relPath);
      if (!assetPath) {
        res.status(404).type('text/plain').send(notFoundMessage);
        return;
      }
      res.sendFile(assetPath, {
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${filename}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
        },
      });
    };

  const serveApk = serveAttachment(
    'downloads/kinetix-calisthenics.apk',
    'application/vnd.android.package-archive',
    'Kinetix-Calisthenics.apk',
    'APK package not found.',
  );

  const serveAab = serveAttachment(
    'downloads/kinetix-calisthenics-release.aab',
    'application/octet-stream',
    'Kinetix-Calisthenics-release.aab',
    'Android App Bundle (.aab) not found.',
  );

  const servePlayKit = serveAttachment(
    'downloads/kinetix-play-store-kit.zip',
    'application/zip',
    'Kinetix-Play-Store-Submission-Kit.zip',
    'Play Store Submission Kit not found.',
  );

  // Direct APK download endpoints
  app.get('/Kinetix-Calisthenics.apk', serveApk);
  app.get('/api/download/kinetix-calisthenics.apk', serveApk);
  app.get('/downloads/kinetix-calisthenics.apk', serveApk);

  // Google Play Console Android App Bundle (.aab) download endpoints
  app.get('/Kinetix-Calisthenics-release.aab', serveAab);
  app.get('/api/download/kinetix-calisthenics.aab', serveAab);
  app.get('/downloads/kinetix-calisthenics-release.aab', serveAab);

  // Combined Google Play Store Submission Kit (.zip) download endpoints
  app.get('/Kinetix-Play-Store-Submission-Kit.zip', servePlayKit);
  app.get('/api/download/kinetix-play-store-kit.zip', servePlayKit);
  app.get('/downloads/kinetix-play-store-kit.zip', servePlayKit);

  // Individual Google Play Console store listing assets
  app.get(
    '/downloads/play-store/kinetix-play-icon-512x512.png',
    serveAttachment(
      'downloads/play-store/kinetix-play-icon-512x512.png',
      'image/png',
      'kinetix-play-icon-512x512.png',
      'Play Store icon not found.',
    ),
  );
  app.get(
    '/downloads/play-store/kinetix-feature-graphic-1024x500.png',
    serveAttachment(
      'downloads/play-store/kinetix-feature-graphic-1024x500.png',
      'image/png',
      'kinetix-feature-graphic-1024x500.png',
      'Feature graphic not found.',
    ),
  );
  app.get(
    '/downloads/play-store/play-console-metadata.txt',
    serveAttachment(
      'downloads/play-store/play-console-metadata.txt',
      'text/plain; charset=utf-8',
      'play-console-metadata.txt',
      'Store listing metadata not found.',
    ),
  );
  app.get(
    '/downloads/play-store/kinetix-upload-cert.pem',
    serveAttachment(
      'downloads/play-store/kinetix-upload-cert.pem',
      'application/x-pem-file',
      'kinetix-upload-cert.pem',
      'Upload certificate not found.',
    ),
  );
  app.get(
    '/downloads/play-store/proguard-mapping.txt',
    serveAttachment(
      'downloads/play-store/proguard-mapping.txt',
      'text/plain; charset=utf-8',
      'proguard-mapping.txt',
      'ProGuard mapping file not found.',
    ),
  );

  // Digital Asset Links for Android App Links / Play verification
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const assetLinksPath = resolvePublicAsset('.well-known/assetlinks.json');
    if (!assetLinksPath) {
      res.status(404).type('text/plain').send('assetlinks.json not found.');
      return;
    }
    res.sendFile(assetLinksPath, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  });

  // Google Play Store required Privacy Policy webpage (served inline, non-editable HTML)
  const servePrivacyPolicyInline = (_req: express.Request, res: express.Response) => {
    const policyPath = resolvePublicAsset('privacy-policy.html');
    if (!policyPath) {
      res.status(404).type('text/plain').send('Privacy policy not found.');
      return;
    }
    res.sendFile(policyPath, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=300',
      },
    });
  };
  app.get('/privacy-policy', servePrivacyPolicyInline);
  app.get('/privacy-policy.html', servePrivacyPolicyInline);

  // Downloadable standalone copy of privacy-policy.html for external static hosts (GitHub Pages / Netlify / Cloudflare)
  app.get(
    '/downloads/play-store/privacy-policy.html',
    serveAttachment(
      'privacy-policy.html',
      'text/html; charset=utf-8',
      'privacy-policy.html',
      'Privacy policy file not found.',
    ),
  );

  if (!isProd) {
    app.get('/manifest.webmanifest', (_req, res) => {
      res.setHeader('Content-Type', 'application/manifest+json');
      res.json({
        id: '/',
        name: 'Kinetix Calisthenics',
        short_name: 'Kinetix',
        description:
          'Progressive calisthenics training, skill ladders, adaptive workout player, and performance analytics.',
        theme_color: '#121417',
        background_color: '#F8F7F4',
        display: 'standalone',
        start_url: '/?installed=1',
        scope: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      });
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Kinetix server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
