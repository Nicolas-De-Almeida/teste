import test from "node:test";
import assert from "node:assert/strict";
import { consultarSessaoAvaliacoes, alterarAvaliacaoAPI } from "./avaliacoesApi.js";

const api = "http://localhost:8080";
const sessao = { usuario: { id: "autor", nome: "Consumidor", tipo_usuario: "CONSUMIDOR" }, csrf: { headerName: "X-CSRF-TOKEN", token: "token-teste" } };

async function comFetch(fetchTeste, executar) {
    const anterior = globalThis.fetch;
    globalThis.fetch = fetchTeste;
    try { await executar(); } finally { globalThis.fetch = anterior; }
}

test("sessão real encaminha cookies e não usa cache; visitante e profissional não recebem autorização", async () => {
    await comFetch(async (url, opcoes) => {
        assert.ok(url.endsWith("/p%2F1/avaliacoes/sessao"));
        assert.equal(opcoes.credentials, "include");
        assert.equal(opcoes.cache, "no-store");
        return Response.json(sessao);
    }, async () => assert.deepEqual(await consultarSessaoAvaliacoes(api, "p/1"), sessao));
    for (const status of [401, 403]) {
        await comFetch(async () => new Response(null, { status }), async () => {
            assert.equal(await consultarSessaoAvaliacoes(api, "p"), null);
            await assert.rejects(alterarAvaliacaoAPI(api, "p", null, "POST", { nota: 5, comentario: "Bom" }), /sessão real/);
        });
    }
});

test("publicação, edição e exclusão enviam CSRF e apenas os campos permitidos", async () => {
    const chamadas = [];
    await comFetch(async (url, opcoes) => {
        chamadas.push({ url, opcoes });
        if (url.endsWith("/sessao")) return Response.json(sessao);
        return opcoes.method === "DELETE" ? new Response(null, { status: 204 }) : Response.json({ id: "a" });
    }, async () => {
        await alterarAvaliacaoAPI(api, "p/1", null, "POST", { nota: 5, comentario: " Bom ", usuario_id: "terceiro" });
        await alterarAvaliacaoAPI(api, "p/1", "a/1", "PUT", { nota: 4, comentario: "Atualizada" });
        assert.equal(await alterarAvaliacaoAPI(api, "p/1", "a/1", "DELETE"), null);
        const escritas = chamadas.filter(c => c.opcoes.method);
        assert.deepEqual(escritas.map(c => c.opcoes.method), ["POST", "PUT", "DELETE"]);
        for (const c of escritas) {
            assert.equal(c.opcoes.credentials, "include");
            assert.equal(c.opcoes.headers["X-CSRF-TOKEN"], "token-teste");
        }
        assert.deepEqual(JSON.parse(escritas[0].opcoes.body), { nota: 5, comentario: "Bom" });
        assert.ok(escritas[1].url.endsWith("/p%2F1/avaliacoes/a%2F1"));
        assert.equal(chamadas.filter(c => c.url.endsWith("/sessao")).length, 3);
    });
});

test("dados inválidos não chegam à rede", async () => {
    await comFetch(() => { throw new Error("Rede não deveria ser acessada"); }, async () => {
        for (const dados of [{ nota: 0, comentario: "Bom" }, { nota: 6, comentario: "Bom" }, { nota: 2.5, comentario: "Bom" }, { nota: 5, comentario: " " }, { nota: 5, comentario: "a".repeat(1001) }]) {
            await assert.rejects(alterarAvaliacaoAPI(api, "p", null, "POST", dados), /Informe uma nota/);
        }
    });
});

test("sessão inválida, expiração, duplicata e indisponibilidade geram mensagens claras", async () => {
    await comFetch(async () => Response.json({ usuario: { id: "u", tipo_usuario: "PROFISSIONAL" } }), async () => {
        await assert.rejects(consultarSessaoAvaliacoes(api, "p"), /dados inválidos/);
    });
    for (const [status, mensagem] of [[401, /expirou/], [403, /não permite/], [409, /já avaliou/], [503, /indisponíveis/]]) {
        await comFetch(async url => url.endsWith("/sessao") ? Response.json(sessao) : new Response(null, { status }), async () => {
            await assert.rejects(alterarAvaliacaoAPI(api, "p", null, "POST", { nota: 5, comentario: "Bom" }), mensagem);
        });
    }
});
