import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  listarDestinosDoBackend,
  atualizarDestinoNoBackend,
  excluirDestinoNoBackend,
} from '../services/backendApi';

export default function LocaisSalvosScreen() {
  const [locais, setLocais] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroConexao, setErroConexao] = useState(false);

  // Estados do Modal de Edição
  const [modalVisivel, setModalVisivel] = useState(false);
  const [itemEditando, setItemEditando] = useState(null);
  const [novoTitulo, setNovoTitulo] = useState('');
  const [novoObjetivo, setNovoObjetivo] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  useFocusEffect(
    useCallback(() => {
      buscarLocais();
    }, [])
  );

  async function buscarLocais() {
    setCarregando(true);
    setErroConexao(false);
    try {
      const dados = await listarDestinosDoBackend();
      setLocais(dados);
    } catch (erro) {
      setErroConexao(true);
    } finally {
      setCarregando(false);
    }
  }

  function abrirModalEdicao(item) {
    setItemEditando(item);
    setNovoTitulo(item.titulo);
    setNovoObjetivo(item.objetivo);
    setModalVisivel(true);
  }

  async function handleSalvarEdicao() {
    if (!novoTitulo.trim() || !novoObjetivo.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha o nome do local e o objetivo.');
      return;
    }

    setSalvandoEdicao(true);
    try {
      await atualizarDestinoNoBackend(itemEditando.id, {
        titulo: novoTitulo.trim(),
        objetivo: novoObjetivo.trim(),
      });

      setModalVisivel(false);
      setItemEditando(null);
      Alert.alert('Atualizado', 'As informações do destino foram editadas.');
      buscarLocais();
    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível salvar a edição no servidor.');
    } finally {
      setSalvandoEdicao(false);
    }
  }

  function confirmarExclusao(item) {
    Alert.alert(
      'Excluir destino',
      `Deseja realmente excluir "${item.titulo}" da sua lista?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await excluirDestinoNoBackend(item.id);
              buscarLocais();
            } catch (erro) {
              Alert.alert('Erro', 'Não foi possível excluir o destino no servidor.');
            }
          },
        },
      ]
    );
  }

  function renderItem({ item }) {
    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <Text style={styles.titulo}>{item.titulo}</Text>
          <View style={styles.acoesLinha}>
            <TouchableOpacity
              style={styles.btnEditar}
              onPress={() => abrirModalEdicao(item)}
            >
              <Text style={styles.btnEditarText}>Editar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnExcluir}
              onPress={() => confirmarExclusao(item)}
            >
              <Text style={styles.btnExcluirText}>Excluir</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.objetivo}>
          <Text style={styles.bold}>Objetivo: </Text>
          {item.objetivo}
        </Text>

        <Text style={styles.localizacao}>
          Local: {item.bairro}, {item.ibge?.municipio} - {item.ibge?.uf} (Lat:{' '}
          {Number(item.latitude).toFixed(4)}, Long: {Number(item.longitude).toFixed(4)})
        </Text>

        {/* Bloco destacado com todas as informações do IBGE */}
        <View style={styles.ibgeBadge}>
          <Text style={styles.ibgeTitulo}>Dados Oficiais do IBGE</Text>
          <Text style={styles.ibgeTexto}>Código IBGE: {item.ibge?.codigo}</Text>
          <Text style={styles.ibgeTexto}>
            Município / UF: {item.ibge?.municipio} - {item.ibge?.uf}
          </Text>
          <Text style={styles.ibgeTexto}>Microrregião: {item.ibge?.microrregiao}</Text>
          <Text style={styles.ibgeTexto}>Mesorregião: {item.ibge?.mesorregiao}</Text>
          <Text style={styles.ibgeTexto}>
            Região Imediata: {item.ibge?.regiaoImediata}
          </Text>
        </View>

        <Text style={styles.dataText}>Salvo em {item.dataCriacao}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Locais Salvos e Planejamento</Text>
        <Text style={styles.headerSubtitle}>
          {locais.length} {locais.length === 1 ? 'local registrado' : 'locais registrados'} no
          backend
        </Text>
      </View>

      {carregando ? (
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 40 }} />
      ) : erroConexao ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Sem conexão com o backend</Text>
          <Text style={styles.emptySubtitle}>
            Verifique se o servidor Node.js está rodando na porta 3000 e se o celular está
            na mesma rede Wi-Fi.
          </Text>
        </View>
      ) : (
        <FlatList
          data={locais}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl refreshing={carregando} onRefresh={buscarLocais} />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Nenhum destino marcado ainda</Text>
              <Text style={styles.emptySubtitle}>
                Volte na aba Mapa e toque em qualquer ponto para salvar seu primeiro
                objetivo.
              </Text>
            </View>
          }
        />
      )}

      {/* Modal para editar Título e Objetivo */}
      <Modal
        visible={modalVisivel}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisivel(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Editar Destino</Text>

            <Text style={styles.inputLabel}>Nome do local:</Text>
            <TextInput
              style={styles.input}
              value={novoTitulo}
              onChangeText={setNovoTitulo}
              placeholder="Ex: Marco Zero"
            />

            <Text style={styles.inputLabel}>Objetivo da visita:</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={novoObjetivo}
              onChangeText={setNovoObjetivo}
              placeholder="O que você quer fazer lá?"
              multiline
            />

            <View style={styles.modalBotoes}>
              <TouchableOpacity
                style={styles.btnSalvarModal}
                onPress={handleSalvarEdicao}
                disabled={salvandoEdicao}
              >
                <Text style={styles.btnSalvarModalText}>
                  {salvandoEdicao ? 'Salvando...' : 'Salvar Alterações'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnCancelarModal}
                onPress={() => setModalVisivel(false)}
              >
                <Text style={styles.btnCancelarModalText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: {
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  headerSubtitle: { fontSize: 13, color: '#64748B', marginTop: 2 },
  lista: { padding: 14, paddingBottom: 30 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  titulo: { flex: 1, fontSize: 17, fontWeight: '700', color: '#0F172A' },
  acoesLinha: { flexDirection: 'row', gap: 6 },
  btnEditar: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  btnEditarText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  btnExcluir: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  btnExcluirText: { fontSize: 12, fontWeight: '600', color: '#DC2626' },
  objetivo: { fontSize: 14, color: '#334155', marginBottom: 8, lineHeight: 20 },
  bold: { fontWeight: '700' },
  localizacao: { fontSize: 12, color: '#64748B', marginBottom: 10 },
  ibgeBadge: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    marginBottom: 8,
  },
  ibgeTitulo: { fontSize: 12, fontWeight: '700', color: '#1D4ED8', marginBottom: 4 },
  ibgeTexto: { fontSize: 12, color: '#1E3A8A', marginBottom: 2 },
  dataText: { fontSize: 11, color: '#94A3B8', textAlign: 'right' },
  emptyBox: { alignItems: 'center', marginTop: 60, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#334155', marginBottom: 6 },
  emptySubtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 8,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 14 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
  },
  inputMultiline: { minHeight: 70, textAlignVertical: 'top' },
  modalBotoes: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btnSalvarModal: {
    flex: 2,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnSalvarModalText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  btnCancelarModal: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnCancelarModalText: { color: '#475569', fontWeight: '600', fontSize: 14 },
});