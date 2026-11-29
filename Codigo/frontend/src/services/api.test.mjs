import test from "node:test";
import assert from "node:assert/strict";
import { requisitarApi } from "./api.js";

test("edição autenticada usa a sessão e solicita proteção CSRF", async t => {
    const chamadas = [];
    t.mock.method(globalThis, "fetch", async (url, opcoes) => {
        chamadas.push({ url, ...opcoes });
        if (url.endsWith("/csrf")) {
            return Response.json({ headerName: "X-CSRF-TOKEN", token: "teste-csrf" });
        }
        return Response.json({ nome: "Conta Teste", privacidade: { publico: true } });
    });
    const perfil = { privacidade: { publico: true } };

    const salvo = await requisitarApi("/api/usuarios/conta-1", { method: "PUT", dados: perfil });

    assert.equal(chamadas[0].url, "/api/usuarios/csrf");
    assert.equal(chamadas[0].credentials, "include");
    assert.equal(chamadas[1].url, "/api/usuarios/conta-1");
    assert.equal(chamadas[1].method, "PUT");
    assert.equal(chamadas[1].credentials, "include");
    assert.equal(chamadas[1].headers["X-CSRF-TOKEN"], "teste-csrf");
    assert.deepEqual(JSON.parse(chamadas[1].body), perfil);
    assert.deepEqual(salvo.privacidade, perfil.privacidade);
});

test("edição recusada não aparece como alteração salva", async t => {
    t.mock.method(globalThis, "fetch", async url => url.endsWith("/csrf")
        ? Response.json({ headerName: "X-CSRF-TOKEN", token: "teste-csrf" })
        : Response.json({ erro: "E-mail já cadastrado!" }, { status: 400 }));

    await assert.rejects(requisitarApi("/api/usuarios/conta-1", {
        method: "PUT", dados: { email: "em.uso@exemplo.com" },
    }), { status: 400, message: "E-mail já cadastrado!" });
});

