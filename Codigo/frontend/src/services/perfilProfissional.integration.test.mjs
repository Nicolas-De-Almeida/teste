import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createServer } from "vite";

const dom = new JSDOM("<!doctype html><div id='root'></div>", { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.FormData = dom.window.FormData;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { default: React, act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { MemoryRouter, Routes, Route } = await import("react-router-dom");

async function clicar(elemento) {
    assert.ok(elemento, "Elemento esperado não encontrado");
    await act(async () => elemento.dispatchEvent(new window.MouseEvent("click", { bubbles: true })));
}

async function comentar(texto) {
    const campo = document.querySelector("textarea");
    await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(campo, texto);
        campo.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
}

test("homepage valida a localização e encaminha o CEP normalizado à simulação", async () => {
    const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
    const root = createRoot(document.getElementById("root"));
    try {
        const { default: Homepage } = await server.ssrLoadModule("/src/pages/Homepage.jsx");
        const { useLocation } = await import("react-router-dom");
        function Simulacao() {
            return new URLSearchParams(useLocation().search).get("localizacao");
        }
        await act(async () => root.render(
            React.createElement(MemoryRouter, null,
                React.createElement(Routes, null,
                    React.createElement(Route, { path: "/", element: React.createElement(Homepage) }),
                    React.createElement(Route, { path: "/simular", element: React.createElement(Simulacao) })))
        ));
        const campo = document.getElementById("homepage-localizacao");
        async function enviar() {
            await act(async () => campo.form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
        }
        await enviar();
        assert.equal(campo.getAttribute("aria-invalid"), "true");
        assert.equal(document.activeElement, campo);
        await act(async () => {
            Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(campo, "30140071");
            campo.dispatchEvent(new window.Event("input", { bubbles: true }));
        });
        await enviar();
        assert.equal(document.getElementById("root").textContent, "30140-071");
    } finally {
        await act(async () => root.unmount());
        await server.close();
    }
});

test("perfil público pela API: leitura, falhas e operações permitidas à sessão de consumidor", async () => {
    const server = await createServer({
        server: { middlewareMode: true }, appType: "custom",
        define: { "import.meta.env.VITE_API_URL": JSON.stringify("http://localhost:8080") }
    });
    let root;
    const fetchOriginal = globalThis.fetch;
    try {
        const { default: Perfil } = await server.ssrLoadModule("/src/pages/PerfilProfissional.jsx");
        const { AuthProvider, useAuth } = await server.ssrLoadModule("/src/context/AuthContext.jsx");
        function SessaoDeTeste({ usuario }) {
            const { atualizarSessao } = useAuth();
            React.useEffect(() => atualizarSessao(usuario), [usuario]);
            return React.createElement(Perfil);
        }
        const profissional = {
            id: "507f1f77bcf86cd799439011",
            nome_publico: "Empresa Solar",
            telefone: "+55 (31) 99999-1234",
            email_contato: "solar@example.com",
            cidade_uf: "Belo Horizonte - MG",
            endereco_referencia: "Rua de referência, 100",
            servicos: ["Instalação de painéis"],
            imagens_servicos: ["/images/lista-profissionais/paineis-1.jpg"]
        };
        const consumidor = { id: "consumidor-1", tipo_usuario: "CONSUMIDOR" };
        const base = "/api/profissionais/" + profissional.id;
        let sessao = null;
        let avaliacao = null;
        let estadoPerfil = 503;
        let responderLista;
        const listaPendente = new Promise(resolve => { responderLista = resolve; });
        globalThis.fetch = async (url, opcoes) => {
            const { origin, pathname } = new URL(url);
            assert.equal(origin, "http://localhost:8080");
            if (pathname === base) {
                return estadoPerfil === 200 ? Response.json(profissional) : new Response(null, { status: estadoPerfil });
            }
            if (pathname === base + "/avaliacoes/sessao") {
                assert.equal(opcoes.credentials, "include");
                return sessao?.tipo_usuario === "CONSUMIDOR"
                    ? Response.json({ usuario: sessao, csrf: { headerName: "X-CSRF-TOKEN", token: "token-teste" } })
                    : new Response(null, { status: sessao ? 403 : 401 });
            }
            if (!opcoes.method) {
                assert.equal(pathname, base + "/avaliacoes");
                return listaPendente;
            }
            assert.equal(opcoes.credentials, "include");
            assert.equal(opcoes.headers["X-CSRF-TOKEN"], "token-teste");
            assert.equal(pathname, base + "/avaliacoes" + (opcoes.method === "POST" ? "" : "/avaliacao-1"));
            if (opcoes.method === "DELETE") {
                avaliacao = null;
                return new Response(null, { status: 204 });
            }
            avaliacao = { id: "avaliacao-1", usuario_id: consumidor.id, ...JSON.parse(opcoes.body) };
            return Response.json(avaliacao, { status: opcoes.method === "POST" ? 201 : 200 });
        };
        root = createRoot(document.getElementById("root"));
        const renderizar = async (usuario, chave = "principal") => act(async () => root.render(
            React.createElement(AuthProvider, null,
                React.createElement(MemoryRouter, { key: chave, initialEntries: ["/profissionais/" + profissional.id] },
                    React.createElement(Routes, null,
                        React.createElement(Route, { path: "/profissionais/:id", element: React.createElement(SessaoDeTeste, { usuario }) })))))
        );
        estadoPerfil = 404;
        await renderizar(null, "404");
        assert.match(document.body.textContent, /Profissional não encontrado/);
        estadoPerfil = 503;
        await renderizar(null);
        assert.match(document.body.textContent, /Não foi possível carregar o perfil/);
        estadoPerfil = 200;
        await clicar([...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Tentar novamente"));
        assert.match(document.body.textContent, /Carregando avaliações/);
        assert.equal(document.querySelector('a[href^="tel:"]').getAttribute("href"), "tel:+5531999991234");
        assert.ok(document.querySelector('a[href="mailto:solar@example.com"]'));
        assert.match(document.body.textContent, /Instalação de painéis/);
        await act(async () => responderLista(Response.json({ avaliacoes: [] })));
        assert.match(document.body.textContent, new RegExp(profissional.nome_publico));
        assert.match(document.body.textContent, /Trabalhos realizados/);
        await clicar(document.querySelector('[aria-label="Ampliar trabalho 1"]'));
        assert.ok(document.querySelector('[role="dialog"] img'));
        await act(async () => window.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" })));
        assert.equal(document.querySelector('[role="dialog"]'), null);
        assert.match(document.querySelector('a[href*="google.com/maps"]').href, /Belo%20Horizonte/);
        assert.match(document.body.textContent, /Informações de contato/);
        assert.match(document.body.textContent, /Rua de referência, 100/);
        assert.match(document.body.textContent, /Entrar para avaliar/);
        assert.equal(document.querySelector("textarea"), null);
        sessao = consumidor;
        await renderizar(consumidor);
        await clicar([...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Avaliar"));
        assert.ok(document.querySelector("textarea"));
        assert.equal(document.querySelector("textarea").maxLength, 1000);
        await clicar(document.querySelector('[aria-label="3 estrelas"]'));
        assert.match(document.body.textContent, /3 de 5 estrelas selecionadas/);
        const comentario = "Avaliação de validação da interface";
        await comentar(comentario);
        assert.ok(document.body.textContent.includes(`${comentario.length}/1000 caracteres`));
        await act(async () => document.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
        assert.match(document.body.textContent, /Avaliação publicada/);
        assert.match(document.body.textContent, /3,0/);
        assert.match(document.body.textContent, /Avaliação de validação da interface/);
        assert.equal(document.querySelector("textarea"), null);
        await clicar([...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Editar"));
        await comentar("Comentário editado");
        await act(async () => document.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
        assert.match(document.body.textContent, /Avaliação atualizada/);
        assert.match(document.body.textContent, /Comentário editado/);
        window.confirm = () => true;
        await clicar([...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Excluir"));
        assert.match(document.body.textContent, /Avaliação excluída/);
        await clicar([...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Avaliar"));
        await comentar(" ");
        await act(async () => document.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
        assert.match(document.body.textContent, /Informe uma nota/);
        await clicar([...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Cancelar"));
        assert.equal(document.querySelector("textarea"), null);
        sessao = { id: "empresa", tipo_usuario: "PROFISSIONAL" };
        await renderizar(sessao);
        assert.equal([...document.querySelectorAll("button")].some(b => b.textContent.trim() === "Avaliar"), false);
        assert.equal(document.querySelector("textarea"), null);
    } finally {
        if (root) await act(async () => root.unmount());
        globalThis.fetch = fetchOriginal;
        await server.close();
        dom.window.close();
    }
});
