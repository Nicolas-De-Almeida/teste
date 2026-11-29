import test from "node:test";
import assert from "node:assert/strict";

import { gerarLinkWhatsApp } from "./whatsapp.js";

test("monta links de WhatsApp para celular e telefone fixo com DDD", () => {
    for (const telefone of ["(31) 99999-9999", "31999999999", "+55 (31) 99999-9999", "55 31 99999-9999"]) {
        const link = gerarLinkWhatsApp(telefone);
        assert.ok(link, `O telefone ${telefone} deveria gerar contato`);
        const url = new URL(link);
        assert.equal(url.origin, "https://wa.me");
        assert.equal(url.pathname, "/5531999999999");
        assert.match(url.searchParams.get("text"), /GeoSolar/);
    }

    const fixo = new URL(gerarLinkWhatsApp("(31) 3333-4444"));
    assert.equal(fixo.pathname, "/553133334444");
});

test("não cria links com contato ausente, telefone incompleto ou internacional desconhecido", () => {
    for (const telefone of [null, undefined, "", "abc", "99999-9999", "00000000000", "123",
        "0800 123 4567", "+1 212 555 1234", {}, "(00) 99999-9999"]) {
        assert.equal(gerarLinkWhatsApp(telefone), null, `Contato inválido: ${telefone}`);
    }
});
