import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { requisitarApi } from "./api.js";
import { buscarProfissional, carregarListaProfissionais } from "./profissionaisService.js";
import { urlImagem } from "./urlImagens.js";

const caminho = "/uploads/12345678-1234-1234-1234-123456789abc.png";
const antiga = `http://localhost:8080${caminho}`;

test("corrige somente os endereços antigos de uploads locais", () => {
    assert.equal(urlImagem(antiga), caminho);
    assert.equal(urlImagem(caminho), caminho);
    assert.equal(urlImagem("/images/foto.png"), "/images/foto.png");
    assert.equal(urlImagem("https://exemplo.com/foto.png"), "https://exemplo.com/foto.png");
    assert.equal(urlImagem("http://localhost:8080/uploads/outro.png"), "http://localhost:8080/uploads/outro.png");
});

test("usa a origem configurada da API para fotos novas e antigas", async () => {
    const server = await createServer({
        configFile: false,
        envDir: false,
        define: { "import.meta.env.VITE_API_URL": JSON.stringify("https://backend.example/") },
        server: { middlewareMode: true, ws: false },
        appType: "custom",
    });
    try {
        const { urlImagem: resolver } = await server.ssrLoadModule("/src/services/urlImagens.js");
        assert.equal(resolver(caminho), `https://backend.example${caminho}`);
        assert.equal(resolver(antiga), `https://backend.example${caminho}`);
        assert.equal(resolver("https://exemplo.com/foto.png"), "https://exemplo.com/foto.png");
    } finally {
        await server.close();
    }
});

test("normaliza fotos das contas e perfis pendentes recebidos pela API", async t => {
    t.mock.method(globalThis, "fetch", async url => Response.json(
        url.includes("/admin/")
            ? [{ profissional: { foto_perfil_url: antiga, imagens_servicos: [antiga] } }]
            : { profissional: { foto_perfil_url: antiga, imagens_servicos: [antiga] } }
    ));
    const conta = await requisitarApi("/usuarios/me");
    const pendentes = await requisitarApi("/admin/profissionais");
    assert.equal(conta.profissional.foto_perfil_url, caminho);
    assert.deepEqual(conta.profissional.imagens_servicos, [caminho]);
    assert.equal(pendentes[0].profissional.foto_perfil_url, caminho);
});

test("normaliza fotos da lista e do perfil público", async t => {
    t.mock.method(globalThis, "fetch", async url => Response.json(
        url.endsWith("/api/profissionais")
            ? [{ nome_publico: "Solar", foto_perfil_url: antiga }]
            : { foto_perfil_url: antiga, imagens_servicos: [antiga] }
    ));
    const lista = await carregarListaProfissionais();
    const perfil = await buscarProfissional("profissional");
    assert.equal(lista[0].imagem, caminho);
    assert.equal(perfil.foto_perfil_url, caminho);
    assert.deepEqual(perfil.imagens_servicos, [caminho]);
});
