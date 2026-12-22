import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: '.', timeout: 240000, workers: 1, retries: 0, reporter: 'list', outputDir: '../test-results',
  expect: {timeout: 20000},
  use: {
    baseURL: 'http://127.0.0.1:8765', viewport: {width: 740, height: 340}, permissions: ['camera'],
    // Câmera falsa do próprio navegador: um desenho, nunca imagem de pessoa
    launchOptions: {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']}
  },
  webServer: {command: 'node servidor.js', url: 'http://127.0.0.1:8765/index.html', reuseExistingServer: false}
});
