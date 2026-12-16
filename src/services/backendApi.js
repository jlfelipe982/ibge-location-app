import axios from 'axios';

// IPv4 da sua máquina na rede Wi-Fi e porta do servidor Node.js
const BASE_URL = 'http://10.60.63.44:3000/api';

const backendApi = axios.create({
  baseURL: BASE_URL,
  timeout: 8000,
});

// Envia o destino marcado no mapa e os dados do IBGE (ROTA POST)
export async function salvarDestinoNoBackend(dadosDestino) {
  const response = await backendApi.post('/locais', dadosDestino);
  return response.data;
}

// Busca todos os destinos persistidos no servidor (ROTA GET)
export async function listarDestinosDoBackend() {
  const response = await backendApi.get('/locais');
  return response.data;
}

// Atualiza título e objetivo de um destino salvo (ROTA PUT)
export async function atualizarDestinoNoBackend(id, dadosAtualizados) {
  const response = await backendApi.put(`/locais/${id}`, dadosAtualizados);
  return response.data;
}

// Exclui um destino salvo no servidor (ROTA DELETE)
export async function excluirDestinoNoBackend(id) {
  const response = await backendApi.delete(`/locais/${id}`);
  return response.data;
}