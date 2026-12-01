# Folga para Ulanzi Deck

Plugin do app Folga (precisa dele aberto, com "Integração com o Ulanzi Deck" ligada em Ajustes).

## Teclas
Há uma ação só, **Folga**. Arraste para quantas teclas quiser. Deixadas em **Menu automático**, elas mostram, na
ordem de leitura: CPU, GPU, RAM, Discos, FPS, Rede, Limpar temporários, Fechar apps e Abrir o Folga. Sobrando teclas,
ficam em branco. No painel abaixo do deck dá para fixar um item em uma tecla.

Apertar **CPU, GPU, RAM, Discos ou Rede** (fixa ou automática) transforma todas as teclas no detalhe.
O voltar fica sempre na primeira tecla (em cima, à esquerda), e depois de 1 minuto sem apertar o deck volta sozinho.

- Limpar temporários, Fechar apps, Testar a rede e fechar um app: aperte duas vezes.
- Fechar apps: são os que você marca no Folga, em Ajustes.
- Rede: último teste de velocidade. No Folga, aba Rede, dá para testar sozinho de tempos em tempos.

Temperatura e consumo da CPU e FPS exigem o Folga como administrador (versão instalada) e o driver PawnIO.
Precisa de um Folga com as teclas de resumo e de rede (versão posterior à 1.3.0).

## Instalar
Copie esta pasta, com o nome `com.ulanzi.folga.ulanziPlugin`, para `%APPDATA%\Ulanzi\UlanziDeck\Plugins\`
e reabra o Ulanzi Studio.

`libs/node` é o SDK de plugins da Ulanzi; `node_modules/ws` é a biblioteca ws (MIT).

Criado por [barretojr](https://github.com/barretojr) · https://github.com/barretojr/com.ulanzi.folga.ulanziPlugin
