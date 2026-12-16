import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import {
  obterEnderecoPorCoordenadas,
  buscarDadosMunicipioIBGE,
} from '../services/ibgeApi';
import {
  salvarDestinoNoBackend,
  listarDestinosDoBackend,
} from '../services/backendApi';

// Coordenadas centrais do Recife
const REGIAO_INICIAL_RECIFE = {
  latitude: -8.0522,
  longitude: -34.8837,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
};

export default function MapaScreen({ navigation }) {
  const [regiaoMapa, setRegiaoMapa] = useState(REGIAO_INICIAL_RECIFE);
  const [localizacaoUsuario, setLocalizacaoUsuario] = useState(null);
  const [locaisSalvos, setLocaisSalvos] = useState([]);

  // Estado do pino selecionado pelo usuário no mapa
  const [pontoSelecionado, setPontoSelecionado] = useState(null);
  const [dadosGeograficos, setDadosGeograficos] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [carregandoIbge, setCarregandoIbge] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // 1. Rastreamento da localização atual do usuário via GPS
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permissão negada',
          'Ative o GPS para centralizar o mapa na sua localização.'
        );
        return;
      }

      const posicao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        latitude: posicao.coords.latitude,
        longitude: posicao.coords.longitude,
      };

      setLocalizacaoUsuario(coords);
      setRegiaoMapa({
        ...coords,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      });
    })();
  }, []);

  // 2. Carrega os pinos já salvos no backend sempre que voltar para o mapa
  useFocusEffect(
    useCallback(() => {
      carregarLocaisExistentes();
    }, [])
  );

  async function carregarLocaisExistentes() {
    try {
      const lista = await listarDestinosDoBackend();
      setLocaisSalvos(lista);
    } catch (erro) {
      console.log('Aviso: não foi possível buscar locais do backend ainda.', erro.message);
    }
  }

  // 3. Ao tocar no mapa, identifica cidade/estado reais e consulta a API do IBGE
  async function handleToqueNoMapa(evento) {
    if (evento.nativeEvent.action === 'marker-press') {
      return;
    }

    const { latitude, longitude } = evento.nativeEvent.coordinate;
    setPontoSelecionado({ latitude, longitude });
    setTitulo('');
    setObjetivo('');
    setCarregandoIbge(true);

    try {
      const { bairro, cidade, uf } = await obterEnderecoPorCoordenadas(
        latitude,
        longitude
      );

      const dadosIbge = await buscarDadosMunicipioIBGE(cidade, uf);

      setDadosGeograficos({
        bairro,
        latitude,
        longitude,
        ...dadosIbge,
      });
    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível consultar os dados do IBGE para este ponto.');
      setPontoSelecionado(null);
    } finally {
      setCarregandoIbge(false);
    }
  }

  // 4. Envia o destino + dados do IBGE via POST para o backend
  async function handleSalvarDestino() {
    if (!titulo.trim() || !objetivo.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha o nome do local e o objetivo da visita.');
      return;
    }

    setSalvando(true);
    try {
      await salvarDestinoNoBackend({
        titulo: titulo.trim(),
        objetivo: objetivo.trim(),
        ...dadosGeograficos,
      });

      Alert.alert('Sucesso!', 'Destino salvo no servidor com os dados do IBGE.');
      setPontoSelecionado(null);
      setDadosGeograficos(null);
      carregarLocaisExistentes();
    } catch (erro) {
      Alert.alert(
        'Erro de Conexão',
        'Não foi possível salvar no backend. Verifique se o servidor Node está rodando.'
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Recife Explorer</Text>
        <Text style={styles.headerSubtitle}>
          Toque no mapa para marcar um destino futuro
        </Text>
      </View>

      {/* Mapa Interativo */}
      <MapView
        style={styles.map}
        region={regiaoMapa}
        onRegionChangeComplete={setRegiaoMapa}
        onPress={handleToqueNoMapa}
        showsUserLocation={true}
      >
        {localizacaoUsuario && (
          <Marker
            coordinate={localizacaoUsuario}
            title="Sua Localização Atual"
            description="Rastreamento GPS ativo"
            pinColor="#2563EB"
            onPress={(e) => {
              e.stopPropagation();
              setPontoSelecionado(null);
            }}
          />
        )}

        {locaisSalvos.map((item) => (
          <Marker
            key={item.id}
            coordinate={{ latitude: item.latitude, longitude: item.longitude }}
            title={item.titulo}
            description={item.objetivo}
            pinColor="#059669"
            onPress={(e) => {
              e.stopPropagation();
              setPontoSelecionado(null);
            }}
          />
        ))}

        {pontoSelecionado && (
          <Marker
            coordinate={pontoSelecionado}
            pinColor="#DC2626"
            onPress={(e) => e.stopPropagation()}
          />
        )}
      </MapView>

      {/* Cartão de Cadastro quando o usuário clica no mapa */}
      {pontoSelecionado && (
        <View style={styles.cardFormulario}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Marcar Novo Destino</Text>
            <TouchableOpacity onPress={() => setPontoSelecionado(null)}>
              <Text style={styles.btnFechar}>✕</Text>
            </TouchableOpacity>
          </View>

          {carregandoIbge ? (
            <ActivityIndicator size="small" color="#2563EB" style={{ marginVertical: 16 }} />
          ) : (
            dadosGeograficos && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Nome do local (ex: Marco Zero)"
                  value={titulo}
                  onChangeText={setTitulo}
                />
                <TextInput
                  style={[styles.input, styles.inputMultiline]}
                  placeholder="Objetivo: O que você quer fazer lá?"
                  value={objetivo}
                  onChangeText={setObjetivo}
                  multiline
                />

                <Text style={styles.coordsText}>
                  📍 {dadosGeograficos.bairro}, {dadosGeograficos.municipio} -{' '}
                  {dadosGeograficos.uf} | Lat: {dadosGeograficos.latitude.toFixed(4)}, Long:{' '}
                  {dadosGeograficos.longitude.toFixed(4)}
                </Text>

                {/* Caixa com os dados retornados da API do IBGE */}
                <View style={styles.ibgeBox}>
                  <Text style={styles.ibgeLabel}>🌐 DADOS OFICIAIS IBGE:</Text>
                  <Text style={styles.ibgeInfo}>
                    Código: {dadosGeograficos.codigoIbge} | Microrregião:{' '}
                    {dadosGeograficos.microrregiao} | Mesorregião:{' '}
                    {dadosGeograficos.mesorregiao}
                  </Text>
                </View>

                <View style={styles.botoesLinha}>
                  <TouchableOpacity
                    style={styles.btnSalvar}
                    onPress={handleSalvarDestino}
                    disabled={salvando}
                  >
                    <Text style={styles.btnSalvarText}>
                      {salvando ? 'Salvando...' : 'Salvar Local (POST)'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.btnCancelar}
                    onPress={() => setPontoSelecionado(null)}
                  >
                    <Text style={styles.btnCancelarText}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              </>
            )
          )}
        </View>
      )}

      {/* Botão fixo na parte inferior */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.btnVerSalvos}
          onPress={() => navigation.navigate('LocaisSalvos')}
        >
          <Text style={styles.btnVerSalvosText}>
            🔖 Ver Locais Salvos ({locaisSalvos.length})
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  headerSubtitle: { fontSize: 13, color: '#64748B', marginTop: 2 },
  map: { flex: 1 },
  cardFormulario: {
    position: 'absolute',
    bottom: 76,
    left: 12,
    right: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  btnFechar: { fontSize: 18, color: '#64748B', paddingHorizontal: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  inputMultiline: { minHeight: 54, textAlignVertical: 'top' },
  coordsText: { fontSize: 11, color: '#475569', marginBottom: 8 },
  ibgeBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  ibgeLabel: { fontSize: 11, fontWeight: '700', color: '#1D4ED8', marginBottom: 2 },
  ibgeInfo: { fontSize: 11, color: '#1E3A8A' },
  botoesLinha: { flexDirection: 'row', gap: 10 },
  btnSalvar: {
    flex: 2,
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnSalvarText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  btnCancelar: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnCancelarText: { color: '#475569', fontWeight: '600', fontSize: 14 },
  footer: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  btnVerSalvos: {
    backgroundColor: '#0F172A',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnVerSalvosText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});