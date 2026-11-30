// Escolha do que a tecla mostra: menu automático ou um item fixo.
const lista = document.querySelector('#fixo');

$UD.connect('com.ulanzi.ulanzideck.folga.deck');

function aplicar(jsn) {
  if (jsn && jsn.param && typeof jsn.param.fixo === 'string') lista.value = jsn.param.fixo;
}

$UD.onAdd(aplicar);
$UD.onParamFromApp(aplicar);
lista.addEventListener('change', () => $UD.sendParamFromPlugin({ fixo: lista.value }));