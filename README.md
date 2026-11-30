# Folga para Ulanzi Deck

Plugin do app Folga (precisa dele aberto, com "Integração com o Ulanzi Deck" ligada em Ajustes).

## Teclas
- CPU, GPU, VRAM, ventoinha, rede, disco, FPS: mostram o valor; apertar abre o Folga.
- RAM / RAM reservada / Fechar grupo: aperte duas vezes para fechar os apps do grupo.
- Discos: todos numa tecla; cada aperto mostra um disco (volta sozinho em 10 s).
- Limpeza rápida: aperte duas vezes. Apaga de vez só as regras seguras, pulando apps abertos.

Temperatura e consumo da CPU e FPS exigem o Folga como administrador (versão instalada) e o driver PawnIO.

## Instalar
Copie esta pasta, com o nome `com.ulanzi.folga.ulanziPlugin`, para `%APPDATA%\Ulanzi\UlanziDeck\Plugins\`
e reabra o Ulanzi Studio.

`libs/node` é o SDK de plugins da Ulanzi; `node_modules/ws` é a biblioteca ws (MIT).

## Painel Folga

Coloque a ação **Painel Folga** em várias teclas (de preferência 6 ou mais). Elas viram um menu:
apertar CPU, GPU, RAM ou Discos abre o detalhe, com botão de voltar. Na tela de RAM aparecem os apps
que mais usam memória; dois apertos fecham o app. Depois de 1 minuto sem apertar, volta ao início.
Precisa do Folga 0.6.0 ou mais novo.

Criado por [barretojr](https://github.com/barretojr) · https://github.com/barretojr/com.ulanzi.folga.ulanziPlugin
