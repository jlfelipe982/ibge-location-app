import axios from 'axios';

const IBGE_BASE_URL = 'https://servicodados.ibge.gov.br/api/v1/localidades';

const MAPA_ESTADOS = {
  acre: 'AC',
  alagoas: 'AL',
  amapa: 'AP',
  amazonas: 'AM',
  bahia: 'BA',
  ceara: 'CE',
  'distrito federal': 'DF',
  'espirito santo': 'ES',
  goias: 'GO',
  maranhao: 'MA',
  'mato grosso': 'MT',
  'mato grosso do sul': 'MS',
  'minas gerais': 'MG',
  para: 'PA',
  paraiba: 'PB',
  parana: 'PR',
  pernambuco: 'PE',
  piaui: 'PI',
  'rio de janeiro': 'RJ',
  'rio grande do norte': 'RN',
  'rio grande do sul': 'RS',
  rondonia: 'RO',
  roraima: 'RR',
  'santa catarina': 'SC',
  'sao paulo': 'SP',
  sergipe: 'SE',
  tocantins: 'TO',
};

function normalizarTexto(texto) {
  if (!texto) return '';
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function resolverSiglaUF(estadoBruto) {
  if (!estadoBruto) return 'PE';
  const limpo = normalizarTexto(estadoBruto);
  if (limpo.length === 2) return limpo.toUpperCase();
  return MAPA_ESTADOS[limpo] || 'PE';
}

// Descobre bairro, município e estado reais a partir da latitude/longitude clicada
export async function obterEnderecoPorCoordenadas(latitude, longitude) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'RecifeExplorerApp/1.0',
      'Accept-Language': 'pt-BR',
    },
  });

  const endereco = response.data?.address || {};

  const bairro =
    endereco.suburb ||
    endereco.neighbourhood ||
    endereco.quarter ||
    endereco.road ||
    'Centro';

  const cidade =
    endereco.city ||
    endereco.town ||
    endereco.municipality ||
    endereco.village ||
    'Recife';

  // Extrai a sigla UF pelo código ISO (ex: "BR-PI" -> "PI") ou pelo nome do estado
  const isoUf = endereco['ISO3166-2-lvl4']?.split('-')[1];
  const uf = isoUf || resolverSiglaUF(endereco.state);

  return { bairro, cidade, uf };
}

// Consulta os municípios do estado na API do IBGE e extrai os dados territoriais
export async function buscarDadosMunicipioIBGE(nomeMunicipio, estadoBruto = 'PE') {
  const siglaUf = resolverSiglaUF(estadoBruto);
  const url = `${IBGE_BASE_URL}/estados/${siglaUf}/municipios`;

  const response = await axios.get(url);
  const listaMunicipios = response.data;

  const alvo = normalizarTexto(nomeMunicipio);

  const encontrado =
    listaMunicipios.find((m) => normalizarTexto(m.nome) === alvo) ||
    listaMunicipios[0];

  if (!encontrado) {
    return {
      codigoIbge: '2611606',
      municipio: nomeMunicipio || 'Recife',
      uf: siglaUf,
      microrregiao: 'Não identificada',
      mesorregiao: 'Não identificada',
      regiaoImediata: 'Não identificada',
    };
  }

  return {
    codigoIbge: String(encontrado.id),
    municipio: encontrado.nome,
    uf: encontrado.microrregiao?.mesorregiao?.UF?.sigla || siglaUf,
    microrregiao: encontrado.microrregiao?.nome || 'Não identificada',
    mesorregiao: encontrado.microrregiao?.mesorregiao?.nome || 'Não identificada',
    regiaoImediata: encontrado['regiao-imediata']?.nome || 'Não identificada',
  };
}