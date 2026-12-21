/**
 * Os tipos de manutenção, na ordem em que a lista os oferece.
 *
 * O banco guarda a palavra curta sem acento (`lubrificacao`); a tela escreve a
 * palavra em português. A lista mora aqui, e não no servidor, porque a tela
 * também precisa dela (as opções do `<select>` e o rótulo de cada linha).
 */
export const TIPOS_MANUTENCAO = ['bico', 'placa', 'correia', 'lubrificacao', 'outro'] as const;

export type TipoManutencao = (typeof TIPOS_MANUTENCAO)[number];

export const ROTULO_MANUTENCAO: Record<TipoManutencao, string> = {
	bico: 'Bico',
	placa: 'Placa',
	correia: 'Correia',
	lubrificacao: 'Lubrificação',
	outro: 'Outro'
};

export function ehTipoManutencao(valor: string): valor is TipoManutencao {
	return (TIPOS_MANUTENCAO as readonly string[]).includes(valor);
}
