// Tira tudo oque não é número, ex: "123.456-78" vira "12345678"
export const somenteNumeros = (valor) => valor.replace(/\D/g, ""); 

//  Coloca ponto ou traço enquanto os usuarios digitam
export function mascaraCpf(valor) {
    return somenteNumeros(valor)
        .slice(0, 11)
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

//  Coloca ponto ou traço enquanto os usuarios digitam
export function mascaraCnpj(valor) {
    return somenteNumeros(valor)
        .slice(0, 14)
        .replace(/^(\d{2})(\d)/, "$1.$2")
        .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
}

// Formata telefone enquanto o usuario digita, ex: (31) 90000-0000
export function mascaraTelefone(valor) {
    const n = somenteNumeros(valor).slice(0, 11);

    if (n.length <= 2) return n;
    if (n.length <= 6) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
    if (n.length <= 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
    return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
}

// Formata como CPF (até 11 dígitos) ou CNPJ (12 a 14 dígitos), conforme o que a pessoa digita
export function mascaraCpfCnpj(valor) {
    const numeros = somenteNumeros(valor);
    return numeros.length <= 11 ? mascaraCpf(numeros) : mascaraCnpj(numeros);
}


// Tira espaços extras: "  Maria   Souza " vira "Maria Souza"
export const limparNome = (nome) => nome.trim().replace(/\s+/g, " ");

// Confere se tem pelo menos duas palavras (nome e sobrenome)
export const temSobrenome = (nome) => limparNome(nome).split(" ").length >= 2;