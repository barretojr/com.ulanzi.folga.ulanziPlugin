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

## Como usar
Há uma ação só, **Folga**. Arraste para quantas teclas quiser e escolha, no painel abaixo do deck:

- **Menu automático** (padrão): as teclas viram um menu. Apertar CPU, GPU, RAM ou Discos abre o detalhe, com botão
  de voltar. Sobrando teclas, entram mais leituras. Na tela de RAM, dois apertos fecham um app.
  Depois de 1 minuto sem apertar, volta ao início.
- **Um item fixo**: a tecla mostra sempre aquele item.

Teclas colocadas com as ações antigas, uma por sensor, precisam ser trocadas pela ação **Folga**.
Precisa do Folga 0.6.0 ou mais novo.
Criado por [barretojr](https://github.com/barretojr) · https://github.com/barretojr/com.ulanzi.folga.ulanziPlugin
