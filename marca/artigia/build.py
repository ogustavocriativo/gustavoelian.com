#!/usr/bin/env python3
"""Gera manual.html (manual de aplicação e uso da artig.ia, páginas 1920×1080) a partir de artigia.json.
Usa a grade do brand book @gustavoelian (../brandbook/brandbook.css) e a camada artigia.css.
Regras herdadas: família única LT Wave; cor só em RGB e Pantone."""
import json, re
from pathlib import Path

AQUI = Path(__file__).parent
A = json.loads((AQUI / "artigia.json").read_text())
MAE = AQUI / "../brandbook"
IMG = "../../public/img"

def _svg(path, cls="", style=""):
    s = Path(path).read_text()
    s = re.sub(r'\swidth="[\d.]+"\s+height="[\d.]+"', "", s, count=1)
    s = re.sub(r'\srole="img"\s+aria-label="[^"]*"', "", s, count=1)
    return s.replace("<svg ", f'<svg class="{cls}" style="{style}" aria-hidden="true" ', 1)

MENTA, AZUL, ARD, NEV, CHU, PAPEL = "rgb(204 255 204)", "rgb(102 153 255)", "rgb(94 108 115)", "rgb(108 129 158)", "rgb(128 128 128)", "rgb(255 252 247)"
T, TC = AZUL, MENTA   # acento do logotipo: Azul luz sobre fundo claro · Menta sobre escuro
TINTA, NOITE, OSSO, BRANCO = "rgb(14 14 16)", "rgb(10 10 11)", "rgb(241 241 236)", "rgb(255 255 255)"

def LOGO(cor=TINTA, ponto=T, style=""):
    return f'<span class="ai-logo" style="color:{cor};--acento:{ponto};{style}">{_svg(AQUI / "assets/artigia-logotipo.svg", "ai-lg")}</span>'
def LOGO_OF(style="", sec=False):
    """Logotipo oficial (degradê branco → Menta) ou secundário (branco → Azul luz), letras brancas."""
    f = "artigia-logotipo-secundaria.svg" if sec else "artigia-logotipo-oficial.svg"
    return f'<span class="ai-logo" style="{style}">{_svg(AQUI / "assets" / f, "ai-lg")}</span>'
def AURA(style="", sec=False): return f'<div class="aura{" sec" if sec else ""}" data-livre style="{style}"></div>'
def ICONE(px=None, style=""):
    st = f"width:{px}px;height:{px}px;" if px else ""
    return f'<span class="ai-ic" style="{st}{style}">{_svg(AQUI / "assets/artigia-icone.svg", "ai-icsvg")}</span>'
def SIMB(cor=TINTA, ac=T, style=""):
    return f'<span class="ai-simb" style="color:{cor};--acento:{ac};{style}">{_svg(AQUI / "assets/artigia-simbolo.svg", "ai-sb")}</span>'
MAE_AT = lambda cor=TINTA, style="": f'<span class="mae-at" style="color:{cor};{style}">{_svg(MAE / "assets/gustavoelian-simbolo.svg", "at")}</span>'
MAE_LOGO = lambda cor=TINTA, style="": f'<span class="mae" style="color:{cor};{style}">{_svg(MAE / "assets/gustavoelian-assinatura.svg", "lg")}</span>'
X_REL = 881 / 4940  # altura de x ÷ largura do logotipo
def ENDOSSO(cor=TINTA, cor2=None, ponto=T, w=520):
    """Endosso empilhado: assinatura @gustavoelian com 0,75 X de altura, a 0,5 X abaixo, alinhada à esquerda."""
    c2 = cor2 or cor
    x = w * X_REL; alt = .75 * x; larg = alt * 902 / 166
    return f'''<div class="endo" style="width:{w}px">{LOGO(cor, ponto)}<div class="endo-por" style="color:{c2};margin-top:{.5 * x:.1f}px;font-size:{alt * .8:.1f}px;gap:{alt * .45:.1f}px"><span>por</span>{MAE_LOGO(c2, f"width:{larg:.1f}px")}</div></div>'''

SECOES = [("01", "Marca"), ("02", "Cor e forma"), ("03", "Voz"), ("04", "Prática")]
paginas = []

def cab(sec, ref):
    nav = "".join(f'<span class="{"on" if n == sec else ""}">{n} {t.split()[0].lower()}</span>' for n, t in SECOES)
    return f'''<header class="cab"><span class="ass">artig.ia ▸ manual de marca <i>dezembro 2026</i></span><nav>{nav}<b>{ref}</b></nav></header>'''

def spec(k, v): return f"<dt>{k}</dt><dd>{v}</dd>"
def ficha(formato, suporte, saida, acabamento, uso):
    return spec("Formato", formato) + spec("Suporte", suporte) + spec("Saída", saida) + spec("Acabamento", acabamento) + spec("Uso", uso)

def normativo(sec, ref, titulo, sub, corpo, demo, specs="", demo_cls=""):
    sp = f'<dl class="specs">{specs}</dl>' if specs else ""
    paginas.append(f'''<section class="pagina norm">{cab(sec, ref)}
      <div class="txt"><span class="ref">{ref}</span><h2>{titulo}</h2><p class="sub">{sub}</p>{corpo}{sp}</div>
      <div class="demo {demo_cls}">{demo}</div></section>''')

def espec(sec, ref, titulo, sub, corpo, cls=""):
    paginas.append(f'''<section class="pagina espec {cls}">{cab(sec, ref)}
      <div class="esp-h"><span class="ref">{ref}</span><h2>{titulo}</h2><p class="sub">{sub}</p></div>{corpo}</section>''')

def abertura(n, titulo, intencao, itens):
    li = "".join(f"<li>{i}</li>" for i in itens)
    paginas.append(f'''<section class="pagina abre">{AURA("left:-60px;top:20px;width:1060px;height:1060px", int(n) % 2 == 0)}
      {cab(n, n)}<div class="num" data-livre>{n}</div>
      <div class="abre-txt"><h2>{titulo}</h2><p>{intencao}</p><ol>{li}</ol></div></section>''')

# ============================== CAPA ==============================
paginas.append(f'''<section class="pagina capa">{AURA("left:330px;top:-170px;width:1420px;height:1420px")}
  <div class="capa-top"><span>Manual de aplicação e uso</span><span>v2.0 · dezembro de 2026</span></div>
  <div class="ai-capa">{LOGO_OF()}</div>
  <div class="capa-base"><div class="capa-endo"><span>por</span>{MAE_LOGO(TINTA)}</div>
    <p>{A["promessa"]}<br>Marca, cor, voz e aplicação do sistema de artigos.</p></div></section>''')

# ============================== ÍNDICE ==============================
IND = [
 ("01", "Marca", ["1.01 O que é a artig.ia", "1.02 Arquitetura", "1.03 Logotipo", "1.04 Construção", "1.05 Reserva e reduções", "1.06 Versões", "1.07 Endosso", "1.08 Ícone do app", "1.09 Usos incorretos"]),
 ("02", "Cor e forma", ["2.01 Paleta", "2.02 Aura", "2.03 Contraste nos dois temas", "2.04 Tipografia", "2.05 Componentes", "2.06 Estados do artigo"]),
 ("03", "Voz", ["3.01 Tom de voz", "3.02 Vocabulário", "3.03 Mensagens do sistema"]),
 ("04", "Prática", ["4.01 Entrada", "4.02 Painel", "4.03 Celular", "4.04 Rascunho exportado", "4.05 Ícone e favicon", "4.06 Divulgação", "4.07 Kit e verificação", "4.08 Brand assets"]),
]
cols = "".join(f'<div class="ind-col"><span class="ind-n">{n}</span><h3>{t}</h3><ol>{"".join(f"<li>{x}</li>" for x in it)}</ol></div>' for n, t, it in IND)
paginas.append(f'''<section class="pagina indice">{AURA("right:-420px;bottom:-520px;width:1100px;height:1100px", True)}{cab("", "Índice")}
  <h2 class="ind-t">Índice</h2><div class="ind ai-ind">{cols}</div></section>''')

# ============================== 01 MARCA ==============================
abertura("01", "Marca", "Um nome de ofício, um ponto e um @ que brilha. A artig.ia tem identidade própria e veste a ID @gustavoelian por baixo.",
         ["Posicionamento", "Arquitetura", "Logotipo e ícone", "Endosso", "Usos incorretos"])

etapas = ["Ideia", "Corpus e fontes", "Literatura", "Estrutura", "Rascunho", "Revisão crítica", "Conferência humana"]
normativo("01", "1.01", "O que é a artig.ia", "Um sistema para escrever artigos de pesquisa, não um gerador de textos.",
  f'''<p>A artig.ia organiza o trabalho acadêmico de Gustavo Elian, em História Social e Comunicação: <b>ideias</b>, <b>buscas</b> de literatura e <b>rascunhos</b> em português, nas normas ABNT ou da revista-alvo.</p>
  <p>Ela aprende a cada artigo fechado e a cada parecer. A promessa é uma só: <b>{A["promessa"]}</b></p>''',
  f'''<div class="fluxo">{"".join(f'<div class="et{" hum" if i == 6 else ""}"><span>{i+1}</span><b>{e}</b></div>' for i, e in enumerate(etapas))}</div>
     <p class="cap">Sete etapas por artigo. A última é sempre de uma pessoa: nada vai para a revista sem conferência humana.</p>''',
  spec("Público", "o próprio pesquisador e coautores") + spec("Produto", "sistema de artigos · nível 2") + spec("Promessa", A["promessa"]))

her = [("Herda da marca-mãe", ["LT Wave, família única", "grade de 8, raios e espaçamentos", "neutros dos temas Dia e Noite", "o @ da assinatura, dentro do nome", "componentes e movimento", "regra 60 · 30 · 10", "tokens.css"]),
       ("É só da artig.ia", ["o nome e o logotipo artig.I@", "o acento luminoso: Menta e Azul luz", "a aura: Ardósia, Névoa e Chumbo", "o ícone: I@ sobre a aura", "a voz e o vocabulário do ofício"])]
normativo("01", "1.02", "Arquitetura", "Nível 2: marca própria, endossada.",
  '''<p>Na arquitetura @gustavoelian, a artig.ia é um <b>app com marca própria</b>. Tem nome e cor, mas o sistema por baixo é o da marca-mãe, e o endosso <b>por @gustavoelian</b> aparece sempre que a marca se apresenta.</p>
  <p>É o único app autorizado a usar o <b>@</b> e o <b>Azul luz</b> da marca-mãe: o “a” de IA é o próprio @ da assinatura @gustavoelian, e o Azul luz é a ponte de cor entre as duas marcas.</p>''',
  f'''<div class="her">{"".join(f'<div class="hr{" own" if i else ""}"><small>{t}</small><ul>{"".join(f"<li>{x}</li>" for x in it)}</ul></div>' for i, (t, it) in enumerate(her))}</div>''',
  spec("Nível", "2 · endossada") + spec("Título de página", A["arquitetura"]["titulo"]) + spec("Endosso", "por @gustavoelian"))

normativo("01", "1.03", "Logotipo", "Artigo, ponto e IA escrito com o @ da marca-mãe.",
  '''<p>O logotipo se lê <b>artig.ia</b> e se desenha <b>artig.I@</b>. <b>artig</b> é o artigo, o trabalho do pesquisador. O <b>ponto</b> é o ponto final de quem escreve e a fronteira com a ferramenta.</p>
  <p><b>I@</b> é a inteligência que ajuda. O @ é o mesmo da assinatura @gustavoelian: o endosso mora <b>dentro</b> do nome. As letras são brancas; só o ponto e o @ acendem, num degradê do branco para a cor. O desenho é o vetor oficial, nunca digitado.</p>''',
  f'''<div class="ai-anat"><div class="anat-bg" data-livre></div>{LOGO_OF()}
     <div class="anat-k" style="left:0;width:64%"><b>artig</b>o artigo: o trabalho do pesquisador</div>
     <div class="anat-k ponto" style="left:67%;width:7%"><b>.</b>ponto</div>
     <div class="anat-k ponto" style="left:76%;width:24%"><b>I@</b>IA, com o @ da mãe</div></div>
     <p class="cap">Acento (ponto e @): degradê radial do branco para a Menta (oficial) ou para o Azul luz (secundária).</p>''',
  spec("Arquivos", "LOGO-OFC.svg · LOGO-SEC.svg (originais)") + spec("Camadas", "letras brancas · acento: ponto e @ em degradê") + spec("Grafia em texto", "artig.ia, em caixa baixa"))

normativo("01", "1.04", "Construção", "A altura de x é a medida de tudo.",
  '''<p>A unidade <b>X</b> é a altura de x do logotipo: a altura do <b>a</b>, do <b>r</b> e do <b>g</b> até a linha de base. O logotipo tem 1,7 X de altura e 5,6 X de largura.</p>
  <p>O <b>@</b> e o <b>I</b> sobem acima da altura de x, como maiúsculas, e o <b>g</b> é a única descendente. Reserva, ícone e endosso derivam de X.</p>''',
  f'''<div class="cons ai-cons"><div class="cons-in">{LOGO()}
     <i class="ln" style="top:0"></i><i class="ln" style="top:18.8%"></i><i class="ln" style="top:77.6%"></i><i class="ln" style="top:100%"></i>
     <span class="lbl" style="top:0">topo do @</span><span class="lbl" style="top:18.8%">altura de x</span><span class="lbl" style="top:77.6%">linha de base</span><span class="lbl" style="top:100%">descendente</span>
     <span class="x-bar" style="top:18.8%;bottom:22.4%"><b>X</b></span></div></div>''',
  spec("Unidade", "X = altura de x") + spec("Logotipo", "5,6 X × 1,7 X") + spec("Proporção", "4940 : 1498 (3,3 : 1)"))

normativo("01", "1.05", "Reserva e reduções", "Um X livre em volta. Abaixo do mínimo, só o ícone.",
  '''<p>Nada entra na área de reserva: <b>1 X</b> em cada lado do logotipo. Ela protege o ponto e o miolo do @, os primeiros detalhes a sumir.</p>
  <p>O logotipo tem <b>80 px</b> de largura mínima na tela e <b>20 mm</b> no impresso. Abaixo disso, use o <b>símbolo I@</b> ou o ícone, que funcionam até 16 px.</p>''',
  f'''<div class="reserva"><div class="res-box ai-res"><div class="res-in">{LOGO()}</div>
       <span class="res-x t">1 X</span><span class="res-x b">1 X</span><span class="res-x l">1 X</span><span class="res-x r">1 X</span></div></div>
     <div class="reduz ai-reduz">
       <div class="rz"><div class="rz-a">{LOGO(style="width:160px")}</div><b>Logotipo</b><span>80 px · 20 mm</span><small>exibido em 2×</small></div>
       <div class="rz"><div class="rz-a">{ICONE(64)}</div><b>Símbolo e ícone</b><span>16 px</span><small>exibido em 4×</small></div>
       <div class="rz"><div class="rz-a">{LOGO(style="width:270px")}</div><b>Topo do app</b><span>135 px</span><small>exibido em 2×</small></div></div>''',
  spec("Reserva", "1 X nos quatro lados") + spec("Logotipo", "mínimo 80 px (tela) · 20 mm (impresso)") + spec("Símbolo e ícone", "mínimo 16 px"))

vers = [("v-of", LOGO_OF("width:340px"), "Oficial", "aura azul · letras Branco · acento branco → Menta"),
        ("v-se", LOGO_OF("width:340px", True), "Secundária", "aura grafite · letras Branco · acento branco → Azul luz"),
        ("v-ar", LOGO(BRANCO, MENTA, "width:340px"), "Sólida", "Ardósia · letras Branco · acento Menta"),
        ("v-po", LOGO(TINTA, AZUL, "width:340px"), "Positiva", "fundo claro · letras Tinta · acento Azul luz"),
        ("v-mp", LOGO("rgb(0 0 0)", "rgb(0 0 0)", "width:340px"), "Mono preto", "RGB 0 · 0 · 0 · Pantone Black C"),
        ("v-mb", LOGO(BRANCO, BRANCO, "width:340px"), "Mono branco", "vazado, sem tinta")]
espec("01", "1.06", "Versões", "A oficial vive na aura. As outras existem para quando a aura não cabe.",
  f'''<div class="vers ai-vers">{"".join(f'<div class="v {k}">{l}<p><b>{n}</b>{d}</p></div>' for k, l, n, d in vers)}</div>''')

normativo("01", "1.07", "Endosso", "A artig.ia assina primeiro. @gustavoelian assina embaixo.",
  '''<p>O @ já carrega a marca-mãe, mas o endosso por extenso continua: a palavra <b>por</b> seguida da assinatura @gustavoelian. Ele fica <b>abaixo</b> do logotipo, alinhado à esquerda, a 0,5 X de distância, com a assinatura na altura de <b>0,75 X</b>.</p>
  <p>Em rodapés e linhas estreitas, use a versão em linha, separada por um fio. A assinatura @gustavoelian nunca fica com menos de <b>96 px</b> de largura; se não couber, o endosso vai para o rodapé ou para a tela Sobre.</p>''',
  f'''<div class="endos">
       <div class="en-b">{ENDOSSO(w=440)}<small>Empilhado · entrada, capa, divulgação</small></div>
       <div class="en-b"><div class="endo-l">{LOGO(style="width:140px")}<i></i><span>por</span>{MAE_LOGO(TINTA, "width:100px")}</div><small>Em linha · rodapé, documentos</small></div>
       <div class="en-b dk au">{ENDOSSO(BRANCO, BRANCO, TC, 270).replace(LOGO(BRANCO, TC), LOGO_OF())}<small>Sobre a aura</small></div></div>''',
  spec("Altura", "assinatura @gustavoelian = 0,75 X") + spec("Distância", "0,5 X abaixo do logotipo") + spec("Mínimo", "assinatura com 96 px · logotipo com 136 px"))

tam = [(180, "App · 1024 px"), (96, "Tela inicial · 180 px"), (48, "Aba · 32 px"), (24, "Favicon · 16 px")]
normativo("01", "1.08", "Símbolo e ícone", "I@: a IA da artig.ia, acesa sobre a aura.",
  '''<p>O <b>símbolo</b> é o final do logotipo, <b>I@</b>, recortado do vetor sem redesenho. Ele entra onde o nome inteiro não cabe: ícone do app, favicon, avatar e selo de documento.</p>
  <p>O <b>ícone</b> é o símbolo oficial (I branco, @ em degradê para a Menta) sobre a <b>aura</b> em vetor: núcleo Ardósia, Azul luz no alto à direita e Névoa embaixo. Ocupa 54% da largura do quadrado e não muda com o tema.</p>''',
  f'''<div class="icones">{"".join(f'<div class="icn">{ICONE(p)}<small>{t}</small></div>' for p, t in tam)}</div>
     <div class="ic-temas"><div class="ict" style="background:{BRANCO};box-shadow:inset 0 0 0 2px rgb(230 230 234)">{SIMB(TINTA, AZUL, "height:88px")}<span style="color:rgb(107 110 118)">símbolo · positivo</span></div>
       <div class="ict" style="background:{ARD}">{SIMB(BRANCO, MENTA, "height:88px")}<span style="color:rgb(255 255 255)">símbolo · sólido</span></div></div>''',
  spec("Arquivos", "artigia-simbolo-oficial.svg · artigia-icone.svg") + spec("Ícone", "símbolo a 54% da largura · cantos 22,7%") + spec("Cores", "I Branco · @ branco → Menta · aura Ardósia, Azul luz, Névoa"))

erros = [
 ("ESTICA", "Esticar", "A proporção é 3,3 : 1."),
 ("DIGITA", "Digitar o logotipo", "artig.I@ é desenho; em fonte, perde o @."),
 ("SEMPONTO", "Tirar o ponto", "Sem ponto, o nome perde a ideia."),
 ("AZUL", "Acento fora da paleta", "O acento é Menta ou Azul luz. Lima é da mãe."),
 ("TODO", "Letras coloridas", "As letras são brancas; só o ponto e o @ acendem."),
 ("OUTROAT", "Trocar o @", "É o @ da assinatura, sem redesenho."),
 ("ENDOSSO", "Endosso maior que a marca", "@gustavoelian assina embaixo, menor."),
 ("NOITE", "Branco sobre aura clara", "A aura precisa do núcleo escuro sob o nome."),
 ("SEPARA", "Separar o I do @", "O símbolo é o par I@, sempre junto."),
]
def erro(k, t, why):
    if k == "ESTICA": d = f'<div style="transform:scaleX(1.5)">{LOGO(style="width:180px")}</div>'
    elif k == "DIGITA": d = f'<span style="font-size:52px;font-weight:500;letter-spacing:-.03em;color:{TINTA}">artig.I<span style="color:{T}">@</span></span>'
    elif k == "SEMPONTO": d = f'<div style="display:flex;align-items:flex-end;gap:0">{LOGO(style="width:220px;clip-path:inset(0 34.5% 0 0)")}<span style="margin-left:-77px">{SIMB(style="height:51px")}</span></div>'
    elif k == "AZUL": d = LOGO(TINTA, "rgb(197 221 99)", "width:220px")
    elif k == "TODO": d = f'<div class="e-n ar">{LOGO(MENTA, AZUL, "width:220px")}</div>'
    elif k == "OUTROAT": d = f'<div style="display:flex;align-items:flex-end;gap:2px"><span style="font-size:58px;font-weight:300;letter-spacing:-.03em;line-height:.8;color:{TINTA}">artig.I</span><span style="font-size:62px;font-weight:500;line-height:.8;color:{T}">@</span></div>'
    elif k == "ENDOSSO": d = f'<div class="endo-x">{LOGO(style="width:110px")}<div style="display:flex;gap:8px;align-items:center;font-size:18px;color:{TINTA}">por{MAE_LOGO(TINTA, "width:190px")}</div></div>'
    elif k == "NOITE": d = f'<div class="e-n pa">{LOGO_OF("width:220px")}</div>'
    else: d = f'<div style="display:flex;align-items:center;gap:56px">{SIMB(style="height:70px;clip-path:inset(0 82% 0 0);margin-right:-60px")}{SIMB(style="height:70px;clip-path:inset(0 0 0 17%)")}</div>'
    return f'<div class="e"><div data-livre class="e-d">{d}</div><p><b>✕ {t}</b>{why}</p></div>'
espec("01", "1.09", "Usos incorretos", "Nove erros que mais acontecem com o logotipo, o símbolo e o endosso.",
  f'<div class="erros">{"".join(erro(*e) for e in erros)}</div>')

# ============================== 02 COR E FORMA ==============================
abertura("02", "Cor e forma", "Luz sobre ardósia: um acento que acende o @ e uma aura que o envolve. Todo o resto é o sistema @gustavoelian.",
         ["Paleta", "Aura", "Contraste", "Tipografia", "Componentes", "Estados"])

prop = A["cores"]["proprias"]
herd = [("Branco", "255 · 255 · 255", "sem tinta (papel)", BRANCO, TINTA), ("Cinza cartão", "244 · 244 · 245", "Cool Gray 1 C", "rgb(244 244 245)", TINTA),
        ("Tinta", "14 · 14 · 16", "Neutral Black C", TINTA, OSSO), ("Noite", "10 · 10 · 11", "Black 6 C", NOITE, OSSO)]
def _fg(c): return BRANCO if c["nome"] == "Ardósia" else NOITE
pc = "".join(f'''<div class="pc big{" g" if c["grupo"] == "acento" else ""}" style="background:rgb({" ".join(map(str, c["rgb"]))});color:{_fg(c)}"><b>{c["nome"]}</b>
   <dl><dt>RGB</dt><dd>{" · ".join(map(str, c["rgb"]))}</dd><dt>Pantone</dt><dd>{c["pantone"]}</dd></dl><small>{c["papel"]}</small></div>''' for c in prop)
hc = "".join(f'<div class="hc" style="background:{bg};color:{fg}"><b>{n}</b><span>RGB {r}</span><span>Pantone {p}</span></div>' for n, r, p, bg, fg in herd)
espec("02", "2.01", "Paleta", "Dois acentos de luz, três tons de aura e o papel. Os neutros de tela vêm da marca-mãe.",
  f'''<div class="ai-pal v2"><div class="ai-prop">{pc}</div><div class="ai-herd"><small>Neutros herdados (interface)</small><div class="hcs">{hc}</div></div></div>
  <p class="nota">{A["cores"]["especificacao"]} {A["cores"]["pantone_nota"]} Cores extraídas dos vetores oficiais LOGO-OFC e LOGO-SEC e das auras aprovadas.</p>''', "paleta")

espec("02", "2.02", "Aura", "Um núcleo escuro e uma luz que vaza. O acento é sempre a cor que a aura não tem.",
  f'''<div class="auras">
     <div class="au-c"><div class="au-q">{AURA("inset:0")}<div class="au-l">{LOGO_OF()}</div></div>
       <div class="au-t"><b>Oficial</b><span>Ardósia + Névoa + Azul luz, sobre o Papel. Acento em Menta.</span><div class="sw"><i style="background:{ARD}"></i><i style="background:{NEV}"></i><i style="background:{AZUL}"></i><em>→</em><i style="background:{MENTA}"></i></div></div></div>
     <div class="au-c"><div class="au-q">{AURA("inset:0", True)}<div class="au-l">{LOGO_OF(sec=True)}</div></div>
       <div class="au-t"><b>Secundária</b><span>Ardósia + Chumbo + Menta, sobre o Papel. Acento em Azul luz.</span><div class="sw"><i style="background:{ARD}"></i><i style="background:{CHU}"></i><i style="background:{MENTA}"></i><em>→</em><i style="background:{AZUL}"></i></div></div></div>
     <ul class="au-r"><li><b>Cruzamento</b>A luz da aura e a do acento nunca são a mesma: aura azul acende Menta; aura com Menta acende Azul luz.</li>
       <li><b>Núcleo</b>O logotipo branco fica sobre o núcleo escuro (Ardósia, 5,4 : 1 com o branco), nunca na borda clara.</li>
       <li><b>Borda</b>A aura se dissolve no Papel, sem contorno, sem forma geométrica e sem textura.</li>
       <li><b>Onde</b>Capas, divulgação, ícone e telas de abertura. Nunca atrás de texto corrido ou de dados.</li></ul></div>''', "aura-p")

ct = [("Ardósia sobre Branco", ARD, BRANCO, "5,4", True), ("Ardósia sobre Cinza cartão", ARD, "rgb(244 244 245)", "4,9", True), ("Branco sobre Ardósia", BRANCO, ARD, "5,4", True),
      ("Menta sobre Noite", MENTA, NOITE, "17,7", True), ("Azul luz sobre Noite", AZUL, NOITE, "7,1", True), ("Noite sobre Menta", NOITE, MENTA, "17,7", True),
      ("Branco sobre Névoa", BRANCO, NEV, "4,0", False), ("Azul luz sobre Branco", AZUL, BRANCO, "2,8", False), ("Menta sobre Branco", MENTA, BRANCO, "1,1", False)]
ctr = "".join(f'<tr><td><i style="background:{b};color:{f}">Aa</i>{n}</td><td>{v}:1</td><td class="{"ok" if ok else "no"}">{"AA texto" if ok else "só decorativo"}</td></tr>' for n, f, b, v, ok in ct)
normativo("02", "2.03", "Contraste nos dois temas", "A luz decora. Quem faz texto e botão é a Ardósia, no Dia, e a Menta, no Noite.",
  '''<p>Menta e Azul luz são cores de <b>luz</b>: brilham sobre o escuro e somem sobre o branco. Por isso, no <b>Dia</b>, texto, link e botão usam a <b>Ardósia</b>; o Azul luz fica no acento do logotipo e nos pontos. No <b>Noite</b>, a <b>Menta</b> assume a ação.</p>
  <p>Regra 60 · 30 · 10: 60% de fundo (Branco ou Noite; Papel nas peças), 30% de cartões, texto e aura, 10% de acento.</p>''',
  f'''<div class="bars ai-bars"><div class="bar"><span style="flex:6;background:{BRANCO};color:rgb(85 87 94);box-shadow:inset 0 0 0 2px rgb(230 230 234)">60 Dia</span><span style="flex:3;background:rgb(236 236 238);color:{TINTA}">30</span><span style="flex:1;background:{ARD};color:{BRANCO}">10</span></div>
     <div class="bar"><span style="flex:6;background:{NOITE};color:rgb(166 167 159)">60 Noite</span><span style="flex:3;background:rgb(38 38 42);color:{OSSO}">30</span><span style="flex:1;background:{MENTA};color:{NOITE}">10</span></div></div>
     <table class="contr"><tbody>{ctr}</tbody></table>''',
  spec("Mínimo", "4,5 : 1 para texto, nos dois temas") + spec("Verificação", "npm run marca:check"))

normativo("02", "2.04", "Tipografia", "LT Wave, a mesma da marca-mãe. Nenhuma outra.",
  '''<p>A artig.ia usa <b>única e exclusivamente a LT Wave</b>, herdada do sistema: títulos em 300, texto em 400, rótulos e botões em 500. O logotipo não é texto: é o vetor final, sempre aplicado como arquivo.</p>
  <p>Títulos de artigo, referências e números de página também saem em LT Wave na interface. Só o <b>.docx final</b>, no modelo da revista, segue a fonte que a revista exige.</p>''',
  f'''<div class="ai-tipo">
     <div class="tp"><small>Logotipo · vetor, não digitado</small>{LOGO(TINTA, AZUL, "width:300px")}</div>
     <div class="tp"><small>Título de tela · 300 · −0,035 em</small><span style="font-size:58px;font-weight:300;letter-spacing:-.035em;line-height:1.05">Bom dia. Dois rascunhos<br>esperam revisão.</span></div>
     <div class="tp"><small>Item de lista · 400</small><span style="font-size:28px">Imagem e texto na Gazeta de Notícias</span><span style="font-size:20px;color:rgb(107 110 118)">Revista de História · ABNT</span></div>
     <div class="tp row"><div><small>Indicador · 300</small><span style="font-size:64px;font-weight:300;letter-spacing:-.04em;line-height:1">148</span></div><div><small>Rótulo · 500 · +0,12 em</small><span class="eb">REFERÊNCIAS</span></div><div><small>Botão · 500</small><span class="btn-t">Novo artigo</span></div></div></div>''',
  spec("Família", "LT Wave · 300 · 400 · 500 · 700") + spec("Exceção", "só o .docx no modelo da revista"))

normativo("02", "2.05", "Componentes", "Os do kit, com a vaga em Ardósia e Menta.",
  '''<p>Todos os componentes vêm do kit @gustavoelian. A artig.ia só preenche a <b>vaga</b> de cor: botão de ação, foco, link, rótulo com ponto e pílula de estado.</p>
  <p>Hierarquia de botões: <b>Ardósia</b> no Dia e <b>Menta</b> no Noite para a ação do app (Novo artigo), <b>cinza</b> para a secundária (Buscar literatura). Uma ação de cor por tela.</p>''',
  f'''<div class="ai-comp">
     <div class="cp"><small>Botões</small><div class="cp-r"><span class="b-a">Novo artigo</span><span class="b-s">Buscar literatura</span></div></div>
     <div class="cp"><small>Rótulo e pílula</small><div class="cp-r"><span class="eb dot">PAINEL</span><span class="pil">Em revisão</span></div></div>
     <div class="cp"><small>Campo com foco</small><div class="campo"><span>Revista-alvo</span><div>Revista Brasileira de História<i></i></div></div></div>
     <div class="cp"><small>Indicadores</small><div class="kp"><div><small>REFERÊNCIAS</small><b>148</b></div><div><small>RASCUNHOS</small><b>2</b></div><div><small>SUBMETIDOS</small><b>5</b></div></div></div></div>''',
  spec("Altura de toque", "52 px · botões e campos") + spec("Raios", "pílula · 24 px cartão · 12 px campo") + spec("Origem", "public/marca/kit/app.css"))

est = [("Embrião", "neutro", "ideia sem problema definido"), ("Delimitada", "neutro", "problema, corpus e revista-alvo"),
       ("Em escrita", "ativo", "etapas 1 a 5"), ("Em revisão", "ativo", "revisão crítica e parecer"),
       ("Em conferência", "humano", "etapa 7, com você"), ("Submetido", "feito", "fora do sistema")]
normativo("02", "2.06", "Estados do artigo", "Quatro aparências para seis estados. Nada de semáforo.",
  '''<p>O estado de cada ideia e artigo aparece numa <b>pílula</b>. A cor diz o tipo de momento, não se está bom ou ruim: cinza quando parado; cor de ação a 10% em andamento; contorno na cor de ação quando espera você; contorno cinza quando concluído.</p>
  <p>Verde e vermelho ficam reservados para sucesso e erro do sistema, nunca para o estado de um artigo.</p>''',
  f'''<div class="ests">{"".join(f'<div class="es"><span class="pil {k}">{n}</span><small>{d}</small></div>' for n, k, d in est)}</div>
     <div class="ests dk">{"".join(f'<div class="es"><span class="pil {k}">{n}</span></div>' for n, k, d in est[1:5])}</div>''',
  spec("Andamento", "Ardósia 10% + texto Ardósia (4,7 : 1) · no Noite, Menta") + spec("Com você", "contorno de 1,5 px na cor de ação") + spec("Proibido", "verde e vermelho em estado"))

# ============================== 03 VOZ ==============================
abertura("03", "Voz", "A artig.ia fala como uma colega de pesquisa: precisa, honesta sobre o que não sabe e nunca dona do texto.",
         ["Tom de voz", "Vocabulário", "Mensagens do sistema"])

pil = [("Rigorosa", "Toda referência tem link ou DOI aberto. Número sem fonte não entra.", "Encontrei 18 trabalhos; 6 entram na biblioteca. Os outros tratam de outro período."),
       ("Honesta", "Diz o que falta em vez de preencher. A lacuna fica visível.", "Este parágrafo afirma uma data sem fonte. Marquei [FONTE?] para você conferir."),
       ("Do ofício", "Fala a língua da pesquisa: corpus, fontes primárias, fichamento, parecer.", "O corpus tem 42 edições da Gazeta de Notícias, de 1888 a 1890."),
       ("Coadjuvante", "Propõe; quem decide é você. Nunca se apresenta como autora.", "A estrutura está pronta para sua leitura. Nada é redigido antes do seu ok."),
       ("Clara", "Frases curtas, uma ideia por frase, o próximo passo explícito.", "Rascunho salvo. Próximo passo: revisão crítica da seção 2.")]
espec("03", "3.01", "Tom de voz", "Cinco traços. Cada exemplo é uma frase que o sistema pode dizer.",
  f'''<div class="pvs">{"".join(f'<div class="pv"><span class="pv-n">0{i+1}</span><b>{n}</b><p>{d}</p><q>{q}</q></div>' for i, (n, d, q) in enumerate(pil))}</div>''')

d_, n_ = A["vocabulario"]["dizemos"], A["vocabulario"]["nao_dizemos"]
normativo("03", "3.02", "Vocabulário", "As palavras do ofício, sem promessa de atalho.",
  '''<p>A artig.ia usa o vocabulário da pesquisa em Humanidades, em português. Termos de produto e de IA ficam fora da conversa.</p>
  <p>Ela nunca diz que um texto está pronto para submeter, nunca promete artigo em minutos e nunca coloca a IA como sujeito da escrita. O texto é sempre <b>rascunho</b> até a conferência humana.</p>''',
  f'''<div class="verb">
     <div class="vb"><small>Dizemos</small><div class="kw">{"".join(f"<span>{w}</span>" for w in d_)}</div></div>
     <div class="vb nd"><small>Não dizemos</small><ol style="list-style:none;padding:0">{"".join(f"<li>{w}</li>" for w in n_)}</ol></div>
     <div class="vb ex" style="grid-column:1/-1"><small>Na prática</small><p><s>Seu artigo está pronto! Gerado com IA em 3 minutos.</s></p><p>Rascunho completo das seções 1 a 4. Faltam duas fontes ([FONTE?]) e a sua conferência.</p></div></div>''',
  spec("Marcador de lacuna", "[FONTE?] · sempre visível, nunca apagado sozinho"))

msgs = [("Estado vazio", "Nenhuma ideia ainda.", "Comece por uma pergunta que te incomoda na pesquisa."),
        ("Aviso fixo", "Tudo aqui é rascunho.", "Nada vai para a revista sem a sua conferência."),
        ("Erro", "A busca no OpenAlex não respondeu.", "Nada foi perdido. Tente de novo em um minuto."),
        ("Sucesso", "Sessão de busca salva.", "6 referências entraram na biblioteca como “a ler”.")]
normativo("03", "3.03", "Mensagens do sistema", "O que aconteceu, o que muda para você e o próximo passo.",
  '''<p>Toda mensagem tem duas linhas: o <b>fato</b>, em LT Wave 500, e a <b>consequência ou o próximo passo</b>, em 400. Sem exclamação, sem desculpas longas e sem culpar quem usa.</p>
  <p>O aviso <b>Tudo aqui é rascunho</b> aparece fixo no editor e em todo documento exportado.</p>''',
  f'''<div class="msgs">{"".join(f'<div class="mg {k.split()[0].lower()}"><small>{k}</small><b>{a}</b><span>{b}</span></div>' for k, a, b in msgs)}</div>''',
  spec("Forma", "fato (500) + próximo passo (400)") + spec("Nunca", "exclamação, culpa, jargão técnico"))

# ============================== 04 PRÁTICA ==============================
abertura("04", "Prática", "Da tela de entrada ao rascunho exportado: onde a marca aparece e onde ela sai de cena.",
         ["Entrada", "Painel", "Celular", "Rascunho", "Ícone", "Divulgação", "Kit"])

normativo("04", "4.01", "Entrada", "O logotipo é o protagonista; o endosso assina embaixo.",
  '''<p>A tela de entrada é o único lugar com o logotipo grande. Ícone, logotipo e endosso empilhados à esquerda, uma frase de valor e um campo só.</p>
  <p>O botão Entrar é a ação do app: Ardósia no Dia, Menta no Noite. No logotipo, o acento é Azul luz no Dia e Menta no Noite.</p>''',
  '''<div class="mk-apps"><div class="ph"><img src="telas/entrada-mob.jpg" alt="Entrada da artig.ia no tema Dia"></div><div class="ph"><img src="telas/entrada-mob-noite.jpg" alt="Entrada da artig.ia no tema Noite"></div></div>''',
  ficha("390 × 844 px (celular) · fluido", "navegador e PWA", "tela · sRGB", "temas Dia (padrão) e Noite", "login e primeira visita"))

normativo("04", "4.02", "Painel", "No topo, o logotipo pequeno. A cor fica para a ação.",
  '''<p>No painel, o logotipo vai para o topo, à esquerda, com 135 px. O ícone fica à direita, junto ao seletor de tema. O endosso desce para o rodapé.</p>
  <p>A cor aparece em três lugares: o acento do logotipo (ponto e @), o ponto do rótulo PAINEL e o botão Novo artigo. A aura fica fora da área de trabalho.</p>''',
  '''<div class="mk-desk"><img src="telas/painel-desk.jpg" alt="Painel da artig.ia no tema Dia"><img src="telas/painel-desk-noite.jpg" alt="Painel da artig.ia no tema Noite"></div>''',
  ficha("1280 × 800 px · largura útil de 960 px", "navegador", "tela · sRGB", "topo fixo com desfoque", "uso diário"))

normativo("04", "4.03", "Celular", "Os mesmos três indicadores, lado a lado.",
  '''<p>No celular, a casca é a mesma. Os indicadores ficam lado a lado, com rótulos de 10 px que não quebram a palavra, e as ações vão para baixo da lista.</p>
  <p>Áreas de toque de no mínimo 44 px. O seletor de tema fica sempre visível no topo.</p>''',
  '''<div class="mk-apps"><div class="ph"><img src="telas/painel-mob.jpg" alt="Painel da artig.ia no celular, tema Dia"></div><div class="ph"><img src="telas/painel-mob-noite.jpg" alt="Painel da artig.ia no celular, tema Noite"></div></div>''',
  ficha("390 × 844 px", "iOS e Android, como PWA", "tela · sRGB", "área segura do topo e da base", "consultas rápidas"))

normativo("04", "4.04", "Rascunho exportado", "A marca assina o rascunho. A versão da revista sai limpa.",
  '''<p>Todo <b>rascunho</b> exportado leva a faixa “artig.ia · rascunho · não submeter” no topo e o endosso no rodapé. Lacunas aparecem como <b>[FONTE?]</b>, sublinhadas em Ardósia.</p>
  <p>A <b>versão para a revista</b>, no modelo dela, não leva logotipo, faixa nem endosso: a autoria é do pesquisador.</p>''',
  f'''<div class="docs"><div class="doc" data-livre><div class="doc-f"><span>{LOGO(style="width:90px")}</span><span>rascunho 3 · não submeter</span></div>
       <h5>Imagem e texto na Gazeta de Notícias (1888–1890)</h5>
       <p>Entre 1888 e 1890, a Gazeta de Notícias passou a combinar ilustração e texto nas primeiras páginas <u>[FONTE?]</u>. O corpus reúne 42 edições, lidas a partir da noção de visualidade da imprensa (BARBOSA, 2010).</p>
       <p>A hipótese é que a imagem funcionava como argumento, e não como ornamento, num momento de disputa pela abolição.</p>
       <div class="doc-r"><span>Tudo aqui é rascunho.</span><span class="dr">por {MAE_LOGO(TINTA, "width:96px")}</span></div></div>
     <div class="doc limpo" data-livre><div class="doc-f limpo"><span>Revista de História · modelo da revista</span></div><h5>Imagem e texto na Gazeta de Notícias (1888–1890)</h5><p>Entre 1888 e 1890, a Gazeta de Notícias passou a combinar ilustração e texto nas primeiras páginas.</p><span class="tag-l">versão de submissão · sem marca</span></div></div>''',
  ficha("A4 · margens ABNT (3 / 2 cm)", "PDF e .docx", "PDF com LT Wave embutida", "faixa no topo + endosso no rodapé", "rascunho para leitura e coautores"))

normativo("04", "4.05", "Ícone e favicon", "O I@ reconhecido de longe, na tela inicial e na aba.",
  f'''<p>Na tela inicial do celular, o ícone vem com o nome <b>artig.ia</b> embaixo, escrito pelo sistema. Na aba do navegador, o favicon de 32 px acompanha o título <b>{A["arquitetura"]["titulo"]}</b>.</p>
  <p>O ícone é o símbolo <b>I@</b> sobre a aura. Exporte em 1024, 512, 192, 180, 32 e 16 px a partir do SVG, sempre com a aura inteira.</p>''',
  f'''<div class="home"><div class="home-g">{"".join(f'<div class="hi"><i></i><span>&nbsp;</span></div>' for _ in range(3))}<div class="hi">{ICONE(112)}<span>artig.ia</span></div>{"".join(f'<div class="hi"><i></i><span>&nbsp;</span></div>' for _ in range(4))}</div></div>
     <div class="aba"><div class="tab">{ICONE(28)}<span>{A["arquitetura"]["titulo"]}</span></div><div class="tab off"><i></i><span>Nova aba</span></div></div>''',
  spec("Tamanhos", "1024 · 512 · 192 · 180 · 32 px") + spec("Título", A["arquitetura"]["titulo"]) + spec("Arquivo", "artigia-icone.svg"))

normativo("04", "4.06", "Divulgação", "Quando a artig.ia aparece nas redes, ela vem endossada.",
  '''<p>Posts e slides usam a <b>aura</b> sobre o Papel, como nas peças oficiais: logotipo branco no núcleo, título em LT Wave Light branco e o endosso no canto inferior.</p>
  <p>A peça mostra o processo (busca, fichamento, rascunho, conferência), nunca um texto “pronto” gerado por IA.</p>''',
  f'''<div class="mk-soc"><div class="post ai-post" data-livre><div class="glow-ai"></div><div class="ps-ai">{LOGO_OF("width:200px")}</div>
       <span class="rot"><i></i>PESQUISA</span><h4>Do fichamento ao rascunho, sem inventar fonte.</h4><div class="ps-endo"><span>por</span>{MAE_LOGO(BRANCO, "width:150px")}</div></div>
     <div class="post ai-post sq" data-livre><div class="glow-ai b"></div><div class="sq-l">{LOGO_OF("", True)}</div><div class="ps-endo sq-e"><span>por</span>{MAE_LOGO(BRANCO, "width:110px")}</div></div></div>''',
  ficha("1080 × 1350 px · 1080 × 1080 px", "Instagram, LinkedIn", "PNG · sRGB", "endosso dentro da área segura", "lançamento e bastidores da pesquisa"))

normativo("04", "4.07", "Kit e verificação", "Quatro cores num arquivo. O verificador confere o resto.",
  '''<p>A artig.ia nasce do kit @gustavoelian. A cor cabe em <b>sub-marca.css</b>: Ardósia e Menta na ação, Azul luz e Menta no acento do logotipo. Logotipo e ícone entram como SVG.</p>
  <p>Antes de publicar, <b>npm run marca:check</b> mede contraste e matiz nos dois temas e confere título, endosso e tokens.</p>''',
  f'''<div class="term"><div class="tt"><i></i><i></i><i></i></div><pre>/* sub-marca.css · artig.ia · marca-check: excecao-aprovada artig.ia */
:root{{
  --sub-accent-ink:rgb(94 108 115);     /* Ardósia: ação no Dia */
  --sub-accent:rgb(102 153 255);        /* Azul luz: ponto, só decorativo */
  --sub-logo-acento:rgb(102 153 255);
}}
html.dark{{
  --sub-accent-ink:rgb(204 255 204);    /* Menta: ação no Noite */
  --sub-on-accent:rgb(10 10 11);
  --sub-logo-acento:rgb(204 255 204);
}}

$ npm run marca:check -- public/marca/kit
✓ Dia · --sub-accent-ink rgb(94 108 115) sobre --bg rgb(255 255 255) = 5.43:1
✓ Noite · --sub-accent-ink rgb(204 255 204) sobre --bg rgb(10 10 11) = 17.66:1
✓ matiz: exceção aprovada (artig.ia · cores oficiais)
<b>APROVADO</b> · 0 erro(s)</pre></div>''',
  spec("Kit", "public/marca/kit/") + spec("Arquivo da marca", "sub-marca.css") + spec("Verificação", "scripts/marca-check.mjs"))

ast = [("Logotipo", "oficial · secundária · sólida · positiva · mono, em SVG e PNG"), ("Símbolo e ícone", "I@ oficial e de tema · ícone em PNG de 1024 a 16 px"), ("Originais", "LOGO-OFC · LOGO-SEC · VETOR-FINAL · aplicações da aura"),
       ("Cor", "paleta .ase e .csv · RGB e Pantone"), ("Código", "sub-marca.css · artigia.json"), ("Fonte", "LT Wave 300 · 400 · 500 · 700"),
       ("Aura", "aura oficial e secundária em PNG transparente"), ("Telas", "entrada e painel · Dia e Noite"), ("Manual", "MANUAL_artigia_20261208.pdf")]
espec("04", "4.08", "Brand assets", "Tudo o que acompanha este manual, em marca/artigia/brand-assets.",
  f'<div class="assets">{"".join(f"<div><b>{a}</b><span>{b}</span></div>" for a, b in ast)}</div>')

paginas.append(f'''<section class="pagina capa colofao">{AURA("right:-300px;top:-380px;width:1100px;height:1100px", True)}
  <div class="col-t"><span class="ref">Colofão</span><p>Manual de aplicação e uso artig.ia · v2.0 · dezembro de 2026.<br>Composto exclusivamente em LT Wave, em páginas de 1920 × 1080.<br>Cores oficiais dos vetores LOGO-OFC e LOGO-SEC, em RGB e Pantone.<br>Subordinado ao brand book @gustavoelian.</p></div>
  <div class="col-l"><span>Desenvolvido por</span>{MAE_LOGO(TINTA)}<span>gustavoelian.com</span></div></section>''')

# ============================== SAÍDA ==============================
css = (MAE / "brandbook.css").read_text() + "\n" + (AQUI / "artigia.css").read_text()
html = f'''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>artig.ia · Manual de marca</title><style>{css}</style></head>
<body>{"".join(paginas)}</body></html>'''
_I = lambda d, w=".8em": f'<svg class="gi" viewBox="0 0 24 24" style="width:{w};height:{w};vertical-align:-.08em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round" aria-hidden="true">{d}</svg>'
GLIFOS = {"▸": _I('<path d="M8 5l9 7-9 7z" fill="currentColor" stroke="none"/>', ".6em"),
          "✕": _I('<path d="M6 6l12 12M18 6L6 18"/>'), "✓": _I('<path d="M5 12.5l4.5 4.5L19 7"/>')}
partes = re.split(r'(<style.*?</style>|<[^>]+>)', html, flags=re.S)
html = "".join(p if p.startswith("<") else re.sub("[▸✕✓]", lambda m: GLIFOS[m.group(0)], p) for p in partes)
(AQUI / "manual.html").write_text(html)
print(len(paginas), "páginas")
