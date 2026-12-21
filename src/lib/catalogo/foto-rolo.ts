import { normalizar, type ItemCatalogo } from './busca';
type ReferenciaRolo = {
	catalogoItemId?: string | null;
	marca: string;
	material: string;
	cor: string;
	corHex: string | null;
};

const chave = (marca: string, material: string) => `${normalizar(marca)}|${normalizar(material)}`;
const nomeCor = (cor: string) => normalizar(cor).split(/\s+/).sort().join(' ');

/**
 * Os itens da biblioteca agrupados por marca|material, montado UMA vez por
 * lista. Antes, cada rolo da tela percorria a biblioteca inteira normalizando
 * texto (rolos × itens); agora cada rolo olha só o grupo da sua marca e linha.
 */
const indices = new WeakMap<ItemCatalogo[], Map<string, ItemCatalogo[]>>();
function indice(itens: ItemCatalogo[]): Map<string, ItemCatalogo[]> {
	let mapa = indices.get(itens);
	if (!mapa) {
		mapa = new Map();
		for (const i of itens) {
			const k = chave(i.marca, i.material);
			const grupo = mapa.get(k);
			if (grupo) grupo.push(i);
			else mapa.set(k, [i]);
		}
		indices.set(itens, mapa);
	}
	return mapa;
}

/** Foto só quando marca, linha e cor concordam; hex sozinho não identifica produto. */
export function fotoDoRolo(rolo: ReferenciaRolo, itens: ItemCatalogo[]): string | undefined {
	const candidatos = indice(itens).get(chave(rolo.marca, rolo.material)) ?? [];
	const corRolo = nomeCor(rolo.cor);
	const mesmaCor = (i: ItemCatalogo) =>
		i.cor !== null &&
		(nomeCor(i.cor) === corRolo ||
			(i.corAlias ?? '').split(/[,;|]/).some((a) => nomeCor(a) === corRolo));
	const exato = candidatos.find((i) => i.id === rolo.catalogoItemId && mesmaCor(i));
	if (exato?.imagemUrl) return exato.imagemUrl;
	const fotos = [
		...new Set(
			candidatos
				.filter(mesmaCor)
				.map((i) => i.imagemUrl)
				.filter((s): s is string => !!s)
		)
	];
	return fotos.length === 1 ? fotos[0] : undefined;
}
