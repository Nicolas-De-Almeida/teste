export function focarPrimeiroCampoInvalido(formulario) {
    queueMicrotask(() => formulario?.querySelector('[aria-invalid="true"]')?.focus());
}
