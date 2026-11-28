/* Solis Viagens · pop-up "Atendimento VIP"
   Aparece uma vez (a cada 7 dias) depois de 30 segundos no site ou quando a pessoa ameaça sair:
   no computador, quando o mouse vai para fora da janela pelo topo; no celular, quando a pessoa
   já rolou boa parte da página e volta rápido para cima. Não aparece para quem já pediu orçamento
   nem enquanto a pessoa está preenchendo o formulário da página. O envio abre o WhatsApp com a
   mensagem pronta; nada é gravado pelo site. */
(function () {
  var CHAVE = 'solis-vip', PAUSA = 7 * 864e5, ESPERA = 30000;
  var body = document.body;
  var phone = (body.dataset.whatsapp || '').replace(/\D/g, '');
  if (!phone) return;
  var miami = /\/miami\/?/.test(location.pathname);
  var destino = miami ? 'Miami' : (body.dataset.destino || '');
  var aberto = false, mostrado = false, voltarFoco = null, caixa = null;

  function ler() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
  function gravar(d) { try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) {} }
  var estado = ler();
  if (estado.lead || (estado.em && Date.now() - estado.em < PAUSA)) return;

  function preenchendoForm() {
    var f = document.getElementById('lead-form');
    return !!(f && f.contains(document.activeElement));
  }

  function montar() {
    caixa = document.createElement('div');
    caixa.className = 'vip';
    caixa.innerHTML =
      '<div class="vip__fundo" data-fechar></div>' +
      '<section class="vip__caixa" role="dialog" aria-modal="true" aria-labelledby="vip-titulo">' +
        '<button type="button" class="vip__fechar" data-fechar aria-label="Fechar">×</button>' +
        '<p class="vip__selo">Atendimento VIP</p>' +
        '<h2 id="vip-titulo" class="vip__titulo">Um consultor só para a sua viagem.</h2>' +
        '<p class="vip__texto">Deixe seu nome e WhatsApp. Um consultor da Solis monta a sua cotação sem compromisso, com prioridade no atendimento.</p>' +
        '<form class="vip__form" novalidate>' +
          '<label class="vip__campo"><span>Seu nome</span><input name="nome" autocomplete="name" required></label>' +
          '<label class="vip__campo"><span>WhatsApp com DDD</span><input name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="(47) 99999 9999" required></label>' +
          '<label class="vip__campo"><span>Para onde quer ir?</span><input name="destino" placeholder="Ex.: Orlando, Nordeste, Caribe"></label>' +
          '<label class="vip__check"><input type="checkbox" name="consent" required> Autorizo a Solis Viagens a falar comigo pelo WhatsApp sobre esta cotação.</label>' +
          '<p class="vip__erro" aria-live="polite"></p>' +
          '<button type="submit" class="vip__enviar">Quero minha cotação VIP</button>' +
          '<p class="vip__nota">Atendemos todos os dias. <a href="' + (location.pathname.split('/').filter(Boolean).length ? '../' : '') + 'privacidade.html">Privacidade</a></p>' +
        '</form>' +
      '</section>';
    var form = caixa.querySelector('form');
    if (destino) form.elements.destino.value = destino;
    caixa.addEventListener('click', function (e) { if (e.target.closest('[data-fechar]')) fechar(); });
    caixa.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { fechar(); return; }
      if (e.key !== 'Tab') return;
      var f = caixa.querySelectorAll('button, input, a[href]');
      var primeiro = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
    form.addEventListener('submit', enviar);
    document.body.appendChild(caixa);
  }

  function enviar(e) {
    e.preventDefault();
    var f = e.target, erro = f.querySelector('.vip__erro');
    var nome = f.elements.nome.value.trim(), wa = f.elements.whatsapp.value.trim(), dest = f.elements.destino.value.trim();
    var msg = '';
    if (!nome) msg = 'Informe o seu nome.';
    else if (wa.replace(/\D/g, '').length < 10) msg = 'Informe o WhatsApp com DDD.';
    else if (!f.elements.consent.checked) msg = 'Marque a autorização para continuar.';
    erro.textContent = msg;
    if (msg) return;
    var linhas = ['Olá! Quero o atendimento VIP da Solis Viagens.', 'Nome: ' + nome, 'WhatsApp: ' + wa];
    if (dest) linhas.push('Destino: ' + dest);
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(linhas.join('\n')), '_blank', 'noopener');
    document.dispatchEvent(new CustomEvent('solis:lead'));
    gravar({ lead: true, em: Date.now() });
    f.innerHTML = '<p class="vip__ok">Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar que um consultor responde.</p>';
    setTimeout(fechar, 6000);
  }

  function abrir(motivo) {
    if (mostrado || aberto || preenchendoForm() || document.hidden) return;
    mostrado = aberto = true;
    gravar({ em: Date.now(), motivo: motivo });
    if (!caixa) montar();
    voltarFoco = document.activeElement;
    body.classList.add('com-vip');
    requestAnimationFrame(function () { caixa.classList.add('vip--aberto'); });
    // No celular não foca o campo (abriria o teclado sem a pessoa pedir); foca a própria caixa.
    var alvo = matchMedia('(pointer: coarse)').matches ? caixa.querySelector('.vip__caixa') : caixa.querySelector('input[name="nome"]');
    if (alvo === caixa.querySelector('.vip__caixa')) alvo.setAttribute('tabindex', '-1');
    setTimeout(function () { alvo.focus({ preventScroll: true }); }, 50);
    limpar();
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    caixa.classList.remove('vip--aberto');
    body.classList.remove('com-vip');
    if (voltarFoco && voltarFoco.focus) voltarFoco.focus({ preventScroll: true });
  }

  // Gatilhos
  var tempo = setTimeout(function () { abrir('30s'); }, ESPERA);
  function saidaMouse(e) { if (!e.relatedTarget && e.clientY <= 0) abrir('saida'); }
  var ultimaY = window.scrollY, ultimoT = Date.now(), maxY = 0;
  function rolagem() {
    var y = window.scrollY, t = Date.now(), alt = document.documentElement.scrollHeight - innerHeight;
    maxY = Math.max(maxY, y);
    var velocidade = (ultimaY - y) / Math.max(1, t - ultimoT); // px/ms subindo
    if (alt > 0 && maxY / alt > 0.4 && velocidade > 1.2 && y < maxY - 500) abrir('saida');
    ultimaY = y; ultimoT = t;
  }
  function limpar() {
    clearTimeout(tempo);
    document.removeEventListener('mouseout', saidaMouse);
    window.removeEventListener('scroll', rolagem);
  }
  document.addEventListener('mouseout', saidaMouse);
  if (matchMedia('(pointer: coarse)').matches) window.addEventListener('scroll', rolagem, { passive: true });
  document.addEventListener('solis:lead', function () { gravar({ lead: true, em: Date.now() }); limpar(); });
})();
