import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Botao from '../componentes/Botao';
import { Carregando, Falha, Vazio } from '../componentes/EstadoDaLista';
import Etiqueta from '../componentes/Etiqueta';
import Tela from '../componentes/Tela';
import { useAviso } from '../contexto/AvisoContexto';
import { useAcao } from '../hooks/useAcao';
import { useConsulta } from '../hooks/useConsulta';
import * as familiasRepositorio from '../repositorios/familiasRepositorio';
import { base, cores, espaco } from '../tema';
import { ROTULO_DA_VERIFICACAO, dataHora } from '../util/formatos';
import { mensagemDoErro } from '../util/validacao';

const FILTROS = [
  { valor: 'pendente', rotulo: 'Em análise' },
  { valor: 'aprovado', rotulo: 'Aprovadas' },
  { valor: 'reprovado', rotulo: 'Reprovadas' },
];

export default function VerificacaoDeFamiliasTela() {
  const aviso = useAviso();
  const { ocupadoCom, ocupado, executar } = useAcao();
  const [filtro, setFiltro] = useState('pendente');
  const consulta = useConsulta(useCallback(() => familiasRepositorio.todas(), []));

  async function definir(familia, status) {
    await executar(`${status}-${familia.id}`, async () => {
      try {
        await familiasRepositorio.definirVerificacao(familia.id, status);
        aviso.sucesso(status === 'aprovado'
          ? `${familia.responsavel} já pode solicitar plantões.`
          : `Documento de ${familia.responsavel} recusado.`);
      } catch (erro) {
        aviso.erro(mensagemDoErro(erro));
      }
      await consulta.recarregar();
    });
  }

  let corpo;
  if (consulta.carregando) corpo = <Carregando />;
  else if (!consulta.dados) corpo = <Falha erro={consulta.erro} aoTentarDeNovo={consulta.tentarDeNovo} />;
  else {
    corpo = (
      <FlatList
        data={consulta.dados.filter((f) => f.status_verificacao === filtro)}
        keyExtractor={(familia) => String(familia.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={consulta.atualizando} onRefresh={consulta.recarregar} />}
        ListHeaderComponent={consulta.erro ? <Falha erro={consulta.erro} aoTentarDeNovo={consulta.tentarDeNovo} /> : null}
        renderItem={({ item }) => (
          <View style={base.cartao}>
            <Text style={base.subtitulo}>{item.responsavel}</Text>
            <Text style={base.textoSecundario}>{item.email} · {item.telefone}</Text>
            <Text style={base.textoSecundario}>{item.bairro}, {item.cidade}</Text>
            {item.moradores ? <Text style={base.textoSecundario}>Na casa: {item.moradores}</Text> : null}
            <Text style={base.textoSuave}>
              {item.documento_enviado_em
                ? `Documento com foto enviado em ${dataHora(item.documento_enviado_em)}`
                : 'Documento com foto ainda não enviado'}
            </Text>
            <Text style={base.textoSuave}>Situação: {ROTULO_DA_VERIFICACAO[item.status_verificacao]}</Text>
            <View style={[base.linhaQuebravel, { marginTop: espaco.p }]}>
              {item.status_verificacao !== 'aprovado' ? (
                <Botao compacto titulo="Aprovar" carregando={ocupadoCom === `aprovado-${item.id}`}
                  desabilitado={ocupado || !item.documento_enviado_em} aoPressionar={() => definir(item, 'aprovado')} />
              ) : null}
              {item.status_verificacao !== 'reprovado' ? (
                <Botao compacto variante="secundario" titulo="Reprovar"
                  carregando={ocupadoCom === `reprovado-${item.id}`} desabilitado={ocupado}
                  aoPressionar={() => definir(item, 'reprovado')} />
              ) : null}
            </View>
          </View>
        )}
        ListEmptyComponent={consulta.erro ? null : (
          <Vazio titulo="Nenhuma família" texto="Não há famílias nesta situação." />
        )}
      />
    );
  }

  return (
    <Tela secao="VerificacaoDeFamilias">
      <View style={estilos.filtros}>
        {FILTROS.map((opcao) => (
          <Etiqueta key={opcao.valor} texto={opcao.rotulo} selecionada={filtro === opcao.valor}
            aoPressionar={() => setFiltro(opcao.valor)} />
        ))}
      </View>
      {corpo}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  filtros: {
    flexDirection: 'row', flexWrap: 'wrap', gap: espaco.p, padding: espaco.g,
    borderBottomWidth: 1, borderBottomColor: cores.linha,
  },
  lista: { padding: espaco.g, gap: espaco.m, flexGrow: 1 },
});
