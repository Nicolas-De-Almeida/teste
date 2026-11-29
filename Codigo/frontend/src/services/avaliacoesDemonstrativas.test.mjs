
import test from "node:test";
import assert from "node:assert/strict";
import dados from "../data/dadosDemonstrativos.json" with { type: "json" };

import {
    listarAvaliacoesDemonstrativas,
    salvarAvaliacaoDemonstrativa,
    excluirAvaliacaoDemonstrativa
} from "./avaliacoesDemonstrativas.js";

const usuario = dados.usuarios.find(
    u => u.tipo_usuario === "CONSUMIDOR"
);

const profissionalId = dados.profissionais[0].id;

test("consumidor cadastra, edita e exclui sua própria avaliação", () => {
    const nova = salvarAvaliacaoDemonstrativa(
        profissionalId,
        usuario,
        { nota: 5, comentario: "Ótimo" }
    );

    assert.ok(
        listarAvaliacoesDemonstrativas(profissionalId)
            .some(a => a.id === nova.id)
    );

    assert.throws(
        () => salvarAvaliacaoDemonstrativa(
            profissionalId,
            usuario,
            { nota: 5, comentario: "Duplicada" }
        ),
        /já avaliou/
    );

    const alterada = salvarAvaliacaoDemonstrativa(
        profissionalId,
        usuario,
        { nota: 4, comentario: "Atualizada" },
        nova.id
    );

    assert.equal(alterada.nota, 4);

    const outroUsuario = dados.usuarios.find(
        u => u.tipo_usuario === "CONSUMIDOR" &&
            u.id !== usuario.id
    );

    assert.throws(
        () => excluirAvaliacaoDemonstrativa(
            profissionalId,
            outroUsuario,
            nova.id
        ),
        /própria/
    );

    assert.throws(
        () => salvarAvaliacaoDemonstrativa(
            profissionalId,
            outroUsuario,
            { nota: 3, comentario: "Não pode" },
            nova.id
        ),
        /própria/
    );

    excluirAvaliacaoDemonstrativa(
        profissionalId,
        usuario,
        nova.id
    );

    assert.ok(
        !listarAvaliacoesDemonstrativas(profissionalId)
            .some(a => a.id === nova.id)
    );

    const republicada = salvarAvaliacaoDemonstrativa(
        profissionalId, usuario, { nota: 3, comentario: "Nova avaliação após excluir" }
    );
    assert.ok(listarAvaliacoesDemonstrativas(profissionalId).some(a => a.id === republicada.id));
    excluirAvaliacaoDemonstrativa(profissionalId, usuario, republicada.id);
});

test("impede notas fora do intervalo e comentários vazios", () => {
    assert.throws(
        () => salvarAvaliacaoDemonstrativa(
            profissionalId,
            usuario,
            { nota: 6, comentario: "x" }
        ),
        /nota/
    );

    assert.throws(
        () => salvarAvaliacaoDemonstrativa(
            profissionalId,
            usuario,
            { nota: 5, comentario: " " }
        ),
        /nota/
    );
});
