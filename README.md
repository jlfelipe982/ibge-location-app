# IBGE Location App

Aplicativo mobile desenvolvido em React Native com Expo para marcação de destinos em mapa interativo, rastreamento de localização via GPS e consulta de dados territoriais oficiais por meio da API de Localidades do IBGE. Todos os registros são persistidos no backend `ibge-location-api` com operações completas de cadastro, listagem, edição e exclusão.

## Funcionalidades

* Rastreamento da localização atual do usuário via GPS com centralização automática no mapa.
* Marcação de novos destinos ao tocar em qualquer ponto do mapa no Brasil.
* Geocodificação reversa das coordenadas clicadas para identificar bairro, município e UF reais em qualquer estado brasileiro.
* Consulta oficial à API de Localidades do IBGE para obter código do município, microrregião, mesorregião e região imediata.
* Listagem de locais salvos em tela dedicada com atualização automática e puxar para atualizar.
* Edição de título e objetivo de destinos já salvos por meio de modal.
* Exclusão de destinos salvos com janela de confirmação, removendo também o marcador correspondente do mapa.
* Navegação entre as telas de Mapa e Locais Salvos utilizando React Navigation.

## Tecnologias utilizadas

* React Native e Expo
* React Navigation
* `react-native-maps`
* `expo-location`
* Axios

## Integrações externas

### Geocodificação reversa (OpenStreetMap / Nominatim)
Como a API de Localidades do IBGE não recebe latitude e longitude diretamente, o aplicativo consulta primeiro o endpoint do Nominatim para descobrir o bairro, o município e o estado a partir das coordenadas selecionadas:

```text
[https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=](https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=){LAT}&lon={LON}
```

### API de Localidades do IBGE (v1)
Com a sigla do estado normalizada (convertendo nomes completos como "Paraíba" ou "Piauí" para "PB" ou "PI"), o aplicativo consulta os municípios oficiais e filtra os dados territoriais:

```text
[https://servicodados.ibge.gov.br/api/v1/localidades/estados/](https://servicodados.ibge.gov.br/api/v1/localidades/estados/){UF}/municipios
```

Os dados extraídos e exibidos são: código IBGE de 7 dígitos, município, UF, microrregião, mesorregião e região imediata.

## Estrutura do projeto

```text
ibge-location-app/
├── assets/
├── src/
│   ├── navigation/
│   ├── screens/
│   │   ├── LocaisSalvosScreen.js
│   │   └── MapaScreen.js
│   └── services/
│       ├── backendApi.js
│       └── ibgeApi.js
├── .gitignore
├── App.js
├── app.json
├── index.js
└── package.json
```

## Como executar localmente

### Pré-requisitos
* Node.js instalado.
* Aplicativo **Expo Go** instalado no celular.
* Servidor `ibge-location-api` em execução na mesma rede Wi-Fi do celular.

### Passo a passo

1. Clone o repositório:
   ```bash
   git clone [https://github.com/jlfelipe982/ibge-location-app.git](https://github.com/jlfelipe982/ibge-location-app.git)
   ```

2. Acesse a pasta do projeto:
   ```bash
   cd ibge-location-app
   ```

3. Instale as dependências:
   ```bash
   npm install
   ```

4. Configure o endereço IP do backend:
   Verifique o IPv4 da máquina na rede local (no Windows, rode `ipconfig` no terminal) e atualize a constante `BASE_URL` no arquivo `src/services/backendApi.js`:
   ```javascript
   const BASE_URL = 'http://SEU_IPV4_AQUI:3000/api';
   ```

5. Inicie o servidor de desenvolvimento do Expo:
   ```bash
   npx expo start
   ```

6. Escaneie o QR Code exibido no terminal usando o aplicativo Expo Go.

## Repositório relacionado

* Backend (Node.js / Express): https://github.com/jlfelipe982/ibge-location-api
