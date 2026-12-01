import { test, expect, _electron as electron } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { io as connect } from 'socket.io-client';
import type { GuestCredentials, Reply } from '@laporte/contracts';
import { createServer } from '../../apps/server/src/server';

test('packaged Windows app: translated local round, secret handoffs and scores', async () => {
  const folder = await mkdtemp(join(process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : tmpdir(), 'laporte-test-'));
  const application = await electron.launch({
    executablePath: resolve('release/win-unpacked/La Porte.exe'),
    args: [`--user-data-dir=${folder}`]
  });
  try {
    const page = await application.firstWindow();
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const embeddedServer = await page.evaluate(() => window.laPorteDesktop?.getServerInfo());
    expect(embeddedServer?.available).toBe(true);
    expect(await page.evaluate(async url => (await fetch(`${url}/health`)).ok, embeddedServer!.localUrl)).toBe(true);
    await expect(page.getByRole('heading', { name: /Trois portes/ })).toBeVisible();
    await page.getByRole('combobox').selectOption('en');
    await page.getByRole('button', { name: 'On this device', exact: true }).click();
    await page.getByRole('textbox').fill('Alice\nBob');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your turn, Alice' })).toBeVisible();
    await page.getByRole('button', { name: "I'm ready", exact: true }).click();
    await expect(page.getByRole('button', { name: /Door 1/ })).toBeEnabled();
    await page.getByRole('button', { name: /Door 1/ }).click();
    await expect(page.getByRole('heading', { name: 'Your turn, Bob' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Door 1/ })).toHaveCount(0);
    await page.getByRole('button', { name: "I'm ready", exact: true }).click();
    await page.getByRole('button', { name: /Door 2/ }).click();
    await page.getByRole('button', { name: 'Start voting', exact: true }).click();
    await page.getByRole('button', { name: "I'm ready", exact: true }).click();
    await page.getByRole('button', { name: /Door 1/ }).click();
    await expect(page.getByRole('heading', { name: 'Alice chose door 1.' })).toBeVisible();
    await page.getByRole('button', { name: "Reveal everyone's doors", exact: true }).click();
    await expect(page.getByText('Bob: door 2', { exact: true })).toBeVisible();
    await expect(page.getByText('1 point', { exact: true })).toBeVisible();
    await page.getByRole('combobox').selectOption('fr');
    await expect(page.getByRole('button', { name: 'Manche suivante', exact: true })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await page.locator('img').evaluateAll(images => images.every(img => (img as HTMLImageElement).naturalWidth > 0))).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await application.close();
    await rm(folder, { recursive: true, force: true });
  }
});

test('packaged Windows app: guest, friends, invitation and a remote round', async () => {
  const folder = await mkdtemp(join(process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : tmpdir(), 'laporte-test-'));
  const origins = ['null'];
  const server = await createServer({ database: ':memory:', origins, clientRoot: resolve('apps/client/dist') });
  const endpoint = await server.app.listen({ port: 0, host: '127.0.0.1' });
  origins.push(endpoint);
  const response = await server.app.inject({ method: 'POST', url: '/guests', payload: { name: 'Bob' } });
  const bob = response.json<GuestCredentials>();
  const socket = connect(endpoint, { auth: { token: bob.token }, transports: ['websocket'], autoConnect: false });
  let application = await electron.launch({
    executablePath: resolve('release/win-unpacked/La Porte.exe'),
    args: [`--user-data-dir=${folder}`]
  });
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once('profile', () => resolve()); socket.once('connect_error', reject); socket.connect();
    });
    const send = async (event: string, value: unknown) => {
      const result = await socket.timeout(3000).emitWithAck(event, value) as Reply;
      expect(result.ok).toBe(true);
    };
    const page = await application.firstWindow();
    await page.getByRole('button', { name: 'Avec mes amis en ligne', exact: true }).click();
    await page.getByText('Paramètres avancés du serveur', { exact: true }).click();
    await page.getByRole('textbox', { name: 'Adresse du serveur', exact: true }).fill(endpoint);
    await page.getByRole('button', { name: 'Utiliser ce serveur', exact: true }).click();
    await page.getByRole('textbox', { name: 'Votre pseudo', exact: true }).fill('Alice');
    await page.getByRole('button', { name: 'Entrer en invité', exact: true }).click();
    await expect(page.getByText('Connecté', { exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Code ami', exact: true }).fill(bob.profile.friendCode);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Demande envoyée', { exact: true })).toBeVisible();
    const aliceId = server.store.friends(bob.profile.id)[0].id;
    await send('friend:accept', aliceId);
    await page.getByRole('textbox', { name: 'Nom du salon', exact: true }).fill('Soirée test');
    await page.getByRole('button', { name: 'Créer un salon', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Soirée test', exact: true })).toBeVisible();
    await expect(page.getByText('C’est toi l’hôte', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lancer la partie', exact: true })).toBeDisabled();
    const code = await page.getByRole('textbox', { name: 'Code du salon', exact: true }).inputValue();
    expect(code).toMatch(/^[A-F0-9]{8}$/);
    await page.getByRole('button', { name: 'Copier le code', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /Code copié|Copie automatique/ })).toBeVisible();
    const invitation = new Promise<{ code: string }>(resolve => socket.once('invitation', resolve));
    await page.getByRole('button', { name: 'Inviter', exact: true }).click();
    expect((await invitation).code).toBe(code);
    await send('room:join', code);
    await expect(page.getByRole('list').filter({ hasText: 'Pas prêt' }).getByText('Bob', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Je suis prêt·e', exact: true }).click();
    await send('room:ready', true);
    await expect(page.getByRole('button', { name: 'Lancer la partie', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Lancer la partie', exact: true }).click();
    await page.getByRole('button', { name: /Porte 1/ }).click();
    await send('game:action', { type: 'choose', door: 2 });
    await page.getByRole('button', { name: 'Passer aux votes', exact: true }).click();
    await send('game:action', { type: 'vote', door: 0 });
    await expect(page.getByRole('heading', { name: 'Alice avait choisi la porte 1.', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Découvrir les portes du groupe', exact: true }).click();
    await expect(page.getByText('Bob : porte 3', { exact: true })).toBeVisible();
    await expect(page.getByText('1 point', { exact: true })).toBeVisible();
    const savedCode = await page.locator('.profile code').textContent();
    await application.close();
    application = await electron.launch({
      executablePath: resolve('release/win-unpacked/La Porte.exe'),
      args: [`--user-data-dir=${folder}`]
    });
    const restored = await application.firstWindow();
    await restored.getByRole('button', { name: 'Avec mes amis en ligne', exact: true }).click();
    await expect(restored.locator('.profile code')).toHaveText(savedCode!);
    await expect(restored.getByRole('heading', { name: 'Soirée test', exact: true })).toBeVisible();
    await expect(restored.getByText('Bob : porte 3', { exact: true })).toBeVisible();
    restored.once('dialog', dialog => void dialog.accept());
    await restored.getByRole('button', { name: 'Quitter la partie et revenir à l’accueil', exact: true }).click();
    await expect(restored.getByRole('heading', { name: 'Trois portes' })).toBeVisible();
    const guestWindow = application.waitForEvent('window');
    await application.evaluate(({ BrowserWindow }, url) => {
      const window = new BrowserWindow({ show: false });
      void window.loadURL(url);
    }, `${endpoint}/?salon=${code}`);
    const guestPage = await guestWindow;
    await expect(guestPage.getByText(`Choisis ton pseudo pour rejoindre le salon ${code}.`)).toBeVisible();
    await guestPage.getByRole('textbox', { name: 'Votre pseudo', exact: true }).fill('Camille');
    await guestPage.getByRole('button', { name: 'Entrer en invité', exact: true }).click();
    await expect(guestPage.getByRole('textbox', { name: 'Code du salon ou lien d’invitation', exact: true })).toHaveValue(code);
    await guestPage.getByRole('button', { name: 'Rejoindre', exact: true }).click();
    await expect(guestPage.getByText('Hôte du salon : Bob', { exact: true })).toBeVisible();
    await expect(guestPage.getByText('2 / 10 joueurs', { exact: true })).toBeVisible();
  } finally {
    socket.disconnect();
    await application.close();
    await server.close();
    await rm(folder, { recursive: true, force: true });
  }
});

test('opening the exe twice uses one server, with separate guests and a visible accept button', async () => {
  const folder = await mkdtemp(join(process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'Temp', 'opencode') : tmpdir(), 'laporte-test-'));
  const executablePath = resolve('release/win-unpacked/La Porte.exe');
  const args = [`--user-data-dir=${folder}`];
  const application = await electron.launch({ executablePath, args });
  try {
    const host = await application.firstWindow();
    const nextWindow = application.waitForEvent('window');
    const secondInstance = spawn(executablePath, args, { stdio: 'ignore' });
    const exited = new Promise((resolve, reject) => {
      secondInstance.once('error', reject);
      secondInstance.once('exit', resolve);
    });
    const guest = await nextWindow;
    expect(await exited).toBe(0);
    const serverInfo = (page: typeof host) => page.evaluate(() => window.laPorteDesktop?.getServerInfo());
    expect((await serverInfo(guest))?.localUrl).toBe((await serverInfo(host))?.localUrl);
    for (const [page, name] of [[host, 'Alice'], [guest, 'Bob']] as const) {
      await page.getByRole('button', { name: 'Avec mes amis en ligne' }).click();
      await page.getByRole('textbox', { name: 'Votre pseudo' }).fill(name);
      await page.getByRole('button', { name: 'Entrer en invité' }).click();
      await expect(page.getByText('Connecté', { exact: true })).toBeVisible();
    }
    const bobCode = (await guest.locator('.profile code').textContent())!.match(/LP-[A-F0-9]{10}/)![0];
    await host.getByRole('textbox', { name: 'Code ami', exact: true }).fill(bobCode);
    await host.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const requests = guest.getByRole('region', { name: '1 demande d’ami reçue' });
    await expect(requests.getByText('Alice veut t’ajouter en ami')).toBeVisible();
    await requests.getByRole('button', { name: 'Accepter' }).click();
    await expect(requests).toHaveCount(0);
    await host.getByRole('textbox', { name: 'Nom du salon' }).fill('Salon à deux');
    await host.getByRole('button', { name: 'Créer un salon', exact: true }).click();
    const roomCode = await host.getByRole('textbox', { name: 'Code du salon', exact: true }).inputValue();
    await guest.getByRole('textbox', { name: 'Code du salon ou lien d’invitation' }).fill(roomCode);
    await guest.getByRole('button', { name: 'Rejoindre', exact: true }).click();
    await expect(guest.getByText('Hôte du salon : Alice')).toBeVisible();
    await expect(host.getByText('2 / 10 joueurs')).toBeVisible();
    const additionalWindow = application.waitForEvent('window');
    await host.getByRole('button', { name: 'Ouvrir une fenêtre pour un deuxième joueur' }).click();
    const additionalGuest = await additionalWindow;
    await additionalGuest.getByRole('button', { name: 'Avec mes amis en ligne' }).click();
    await expect(additionalGuest.getByRole('textbox', { name: 'Votre pseudo' })).toBeVisible();
    await additionalGuest.getByRole('textbox', { name: 'Votre pseudo' }).fill('Camille');
    await additionalGuest.getByRole('button', { name: 'Entrer en invité' }).click();
    const alias = new URL((await serverInfo(host))!.localUrl);
    alias.hostname = 'localhost';
    alias.searchParams.set('salon', roomCode);
    await additionalGuest.getByRole('textbox', { name: 'Code du salon ou lien d’invitation' }).fill(alias.href);
    await additionalGuest.getByRole('button', { name: 'Rejoindre', exact: true }).click();
    await expect(additionalGuest.getByText(`Choisis ton pseudo pour rejoindre le salon ${roomCode}.`)).toBeVisible();
    await additionalGuest.getByRole('textbox', { name: 'Votre pseudo' }).fill('Camille');
    await additionalGuest.getByRole('button', { name: 'Entrer en invité' }).click();
    await expect(additionalGuest.getByRole('textbox', { name: 'Code du salon ou lien d’invitation' })).toHaveValue(roomCode);
    await additionalGuest.getByRole('button', { name: 'Rejoindre', exact: true }).click();
    await expect(host.getByText('3 / 10 joueurs')).toBeVisible();
  } finally {
    await application.close();
    await rm(folder, { recursive: true, force: true });
  }
});
