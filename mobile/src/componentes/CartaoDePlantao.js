import { StyleSheet, Text, View } from 'react-native';
import Faixa from './Faixa';
import { NotaResumida } from './Estrelas';
import { base, cores, espaco } from '../tema';
import { ROTULO_DA_MODALIDADE, ROTULO_DO_STATUS, dataHora, moeda, periodo } from '../util/formatos';

const NOME_DA_PARTE = { familia: 'família', cuidador: 'cuidador' };

function textoDosRegistros(registros, tipo) {
  const doTipo = registros.filter((r) => r.tipo === tipo);
  if (doTipo.length === 0) return null;
  const partes = doTipo.map((r) =>
    `${NOME_DA_PARTE[r.parte]} em ${dataHora(r.registrado_em)}`);
  return `${tipo === 'inicio' ? 'Início' : 'Fim'}: ${partes.join('; ')}`;
}

function QuemEAFamilia({ familia }) {
  return (
    <View style={estilos.familia}>
      <View style={base.entre}>
        <Text style={[base.texto, estilos.forte]}>Família</Text>
        <Text style={[estilos.selo, familia.status_verificacao === 'aprovado' ? estilos.seloOk : estilos.seloPendente]}>
          {familia.status_verificacao === 'aprovado' ? 'Identidade verificada' : 'Identidade não verificada'}
        </Text>
      </View>
      <Text style={base.texto}>{familia.responsavel}</Text>
      <Text style={base.textoSecundario}>{familia.bairro}, {familia.cidade}</Text>
      {familia.moradores
        ? <Text style={base.textoSecundario}>Na casa: {familia.moradores}</Text>
        : <Text style={base.textoSuave}>A família não informou quem mora na casa.</Text>}
      <NotaResumida media={familia.nota_media} total={familia.total_avaliacoes} />
    </View>
  );
}

const COR_DO_STATUS = {
  solicitado: { fundo: cores.alertaSuave, texto: cores.alerta },
  aceito: { fundo: cores.sucessoSuave, texto: cores.sucesso },
  concluido: { fundo: cores.marcaSuave, texto: cores.marcaEscura },
  recusado: { fundo: cores.criticoSuave, texto: cores.critico },
  cancelado: { fundo: cores.preenchimento, texto: cores.textoSecundario },
};

function textoDoAviso(aviso) {
  const inicio = aviso.tipo === 'atraso'
    ? `Atraso de ${aviso.minutos_atraso} minutos.`
    : 'Cancelado pelo cuidador.';
  return aviso.mensagem ? `${inicio} ${aviso.mensagem}` : inicio;
}

export default function CartaoDePlantao({ plantao, lado, children }) {
  const cor = COR_DO_STATUS[plantao.status] ?? COR_DO_STATUS.cancelado;
  const avisoRecente = plantao.avisos?.[0];
  return (
    <View style={base.cartao}>
      <View style={base.entre}>
        <Text style={[base.subtitulo, estilos.nome]}>
          {lado === 'familia' ? plantao.cuidador.nome : plantao.familia?.responsavel ?? 'Família'}
        </Text>
        <View style={[estilos.status, { backgroundColor: cor.fundo }]}>
          <Text style={[estilos.textoDoStatus, { color: cor.texto }]}>
            {ROTULO_DO_STATUS[plantao.status] ?? plantao.status}
          </Text>
        </View>
      </View>
      <Text style={base.texto}>
        Para {plantao.idoso.nome}, {plantao.idoso.idade} anos
      </Text>
      {lado === 'cuidador' && plantao.idoso.condicao
        ? <Text style={base.textoSecundario}>{plantao.idoso.condicao}</Text>
        : null}
      <Text style={base.textoSecundario}>{periodo(plantao)}</Text>
      <Text style={base.textoSecundario}>
        {ROTULO_DA_MODALIDADE[plantao.modalidade] ?? plantao.modalidade} · {moeda(plantao.valor_total)}
      </Text>
      {lado === 'cuidador' && plantao.familia ? <QuemEAFamilia familia={plantao.familia} /> : null}
      {plantao.registros?.length ? (
        <View style={estilos.registros}>
          {['inicio', 'fim'].map((tipo) => {
            const texto = textoDosRegistros(plantao.registros, tipo);
            return texto ? <Text key={tipo} style={base.textoSecundario}>{texto}</Text> : null;
          })}
        </View>
      ) : null}
      {avisoRecente ? <Faixa tipo="alerta" titulo="Aviso do cuidador" texto={textoDoAviso(avisoRecente)} /> : null}
      {children ? <View style={estilos.acoes}>{children}</View> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  nome: { flex: 1 },
  status: { borderRadius: 999, paddingHorizontal: espaco.m, paddingVertical: espaco.pp },
  textoDoStatus: { fontSize: 13, fontWeight: '700' },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p, marginTop: espaco.p },
  familia: {
    gap: espaco.pp, padding: espaco.m, borderRadius: 12, backgroundColor: cores.preenchimento,
  },
  forte: { fontWeight: '700' },
  selo: { fontSize: 13, fontWeight: '700', borderRadius: 999, paddingHorizontal: espaco.p, paddingVertical: 2, overflow: 'hidden' },
  seloOk: { color: cores.sucesso, backgroundColor: cores.sucessoSuave },
  seloPendente: { color: cores.alerta, backgroundColor: cores.alertaSuave },
  registros: { gap: espaco.pp },
});
