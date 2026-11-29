import { before, after, afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom, server, React, createRoot, SobreNos, root, cache;

before(async () => {
  cache = await mkdtemp(join(tmpdir(), 'geosolar-sobre-nos-vite-'));
  dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  React = await import('react');
  ({ createRoot } = await import('react-dom/client'));
  server = await createServer({ cacheDir: cache, server: { middlewareMode: true, ws: false }, appType: 'custom' });
  ({ default: SobreNos } = await server.ssrLoadModule('/src/pages/SobreNos.jsx'));
});

afterEach(async () => {
  if (root) await React.act(async () => root.unmount());
  root = null;
  document.body.replaceChildren();
});

after(async () => {
  await server?.close();
  dom?.window.close();
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.HTMLElement;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  if (cache) await rm(cache, { recursive: true, force: true });
});

async function renderizar() {
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await React.act(async () => root.render(React.createElement(SobreNos)));
}

test('mostra a descrição e os links de Lucas e fecha o pop-up com Escape', async () => {
  await renderizar();
  const botao = document.querySelector('button[aria-label="Sobre Lucas Gomes Esteves da Silva"]');
  botao.focus();
  await React.act(async () => botao.click());
  const dialogo = document.querySelector('[role="dialog"]');
  assert.match(dialogo.textContent, /Lucas Gomes Esteves da Silva/);
  assert.match(dialogo.textContent, /Engenharia de Software na PUC Minas/);
  const links = [...dialogo.querySelectorAll('a')];
  assert.equal(links[0].href, 'https://github.com/LukasGom3s');
  assert.equal(links[1].href, 'https://www.lukasgomes.dev/');
  assert.ok(links.every(link => link.target === '_blank'));
  await React.act(async () => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(document.activeElement, botao);
});

test('cada integrante mostra seus próprios links e sinaliza portfólio não informado', async () => {
  await renderizar();
  const perfis = [
    ['Gustavo Ryan Gomes Guedes', 'https://github.com/gustavoryandev', 'https://www.gustavoryan.me/'],
    ['Luiz Gustavo Moura', 'https://github.com/LuizMoura06', 'https://portfolio-eta-lyart-an0rd3myb7.vercel.app/'],
    ['Mateus Andrade Motta', 'https://github.com/MateusAndrade-1809', 'https://mateusandrade-1809.github.io/MateusAndrade-1809/'],
    ['Nicolas Rodrigues Bessa de Almeida', 'https://github.com/Nicolas-De-Almeida', 'https://www.nicolasdealmeida.dev/'],
    ['Warlley Silva Baião Braga', 'https://github.com/warlleyz', null],
  ];
  for (const [nome, github, portfolio] of perfis) {
    await React.act(async () => document.querySelector(`button[aria-label="Sobre ${nome}"]`).click());
    const dialogo = document.querySelector('[role="dialog"]');
    assert.match(dialogo.textContent, new RegExp(nome));
    const links = [...dialogo.querySelectorAll('a')];
    assert.equal(links[0].href, github);
    if (portfolio) {
      assert.equal(links[1].href, portfolio);
    } else {
      assert.equal(links.length, 1);
      assert.match(dialogo.textContent, /PortfólioAinda não informado/);
    }
    await React.act(async () => dialogo.querySelector('button[aria-label="Fechar"]').click());
    assert.equal(document.querySelector('[role="dialog"]'), null);
  }
});
