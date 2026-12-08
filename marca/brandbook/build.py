#!/usr/bin/env python3
"""Gera brandbook.html (páginas 1920×1080) a partir de marca.json.
Render: python3 <design-marcas>/scripts/render.py brandbook.html --largura 1920 --altura 1080 \
          --fontes-extra ../../public/fonts --saida saida/MANUAL_gustavoelian_<data>
Grade: base 8, margem 112, 12 colunas de 128 com gutter de 24. Texto nas colunas 1–5, demonstração nas 7–12."""
import json, re
from pathlib import Path

AQUI = Path(__file__).parent
M = json.loads((AQUI / "marca.json").read_text())
IMG = "../../public/img"

def svg(nome, cls="", style=""):
    s = (AQUI / "assets" / nome).read_text()
    s = re.sub(r'\swidth="[\d.]+"\s+height="[\d.]+"', "", s, count=1)
    return s.replace("<svg ", f'<svg class="{cls}" style="{style}" aria-hidden="true" ', 1)

LOGO = lambda cls="", style="": svg("gustavoelian-assinatura.svg", "lg " + cls, style)
AT = lambda cls="", style="": svg("gustavoelian-simbolo.svg", "at " + cls, style)
OLAB = lambda cls="", style="": svg("olab-assinatura.svg", "lg " + cls, style)

SECOES = [("01", "Universo visual"), ("02", "Universo verbal"), ("03", "A identidade na prática")]
paginas = []

def cab(sec, ref, escuro=False):
    nav = "".join(f'<span class="{"on" if n == sec else ""}">{n} {t.split()[-1]}</span>' for n, t in SECOES)
    return f'''<header class="cab"><span class="ass">@gustavoelian ▸ brand book <i>dezembro 2026</i></span>
      <nav>{nav}<b>{ref}</b></nav></header>'''

def normativo(sec, ref, titulo, sub, corpo, demo, specs="", escuro=False, demo_cls=""):
    sp = f'<dl class="specs">{specs}</dl>' if specs else ""
    paginas.append(f'''<section class="pagina norm{" escuro" if escuro else ""}">{cab(sec, ref)}
      <div class="txt"><span class="ref">{ref}</span><h2>{titulo}</h2><p class="sub">{sub}</p>{corpo}{sp}</div>
      <div class="demo {demo_cls}">{demo}</div></section>''')

def abertura(n, titulo, intencao, itens):
    li = "".join(f"<li>{i}</li>" for i in itens)
    paginas.append(f'''<section class="pagina abre"><div class="glow g1" data-livre></div><div class="glow g2" data-livre></div>
      {cab(n, n, True)}<div class="num" data-livre>{n}</div>
      <div class="abre-txt"><h2>{titulo}</h2><p>{intencao}</p><ol>{li}</ol></div></section>''')

def spec(k, v): return f"<dt>{k}</dt><dd>{v}</dd>"
def ficha(formato, suporte, impressao, acabamento, uso):
    return spec("Formato", formato) + spec("Suporte", suporte) + spec("Impressão", impressao) + spec("Acabamento", acabamento) + spec("Uso", uso)

cores = {c["nome"]: c for g in ("primaria", "secundaria", "neutros") for c in M["cores"][g]}
for _c in cores.values(): _c["hex"] = "#%02X%02X%02X" % tuple(_c["rgb"])  # só para desenhar; o documento mostra RGB
def rgb(c): return " · ".join(str(x) for x in c["rgb"])
def mix(h, pct):  # tint: pct% da cor sobre branco
    r, g, b = [int(h[i:i+2], 16) for i in (1, 3, 5)]
    f = lambda x: round(255 - (255 - x) * pct / 100)
    return "#%02X%02X%02X" % (f(r), f(g), f(b))

# ============================== CAPA ==============================
paginas.append(f'''<section class="pagina capa"><div class="glow g1" data-livre></div><div class="glow g2" data-livre></div>
  <div class="capa-top"><span>Manual de identidade</span><span>v1.0 · dezembro de 2026</span></div>
  <div class="capa-logo">{LOGO()}</div>
  <div class="capa-base"><h1>Brand book</h1><p>Universo visual, universo verbal e a identidade na prática:<br>do site aos apps próprios.</p></div></section>''')

# ============================== ÍNDICE ==============================
IND = [
 ("01", "Universo visual", ["1.01 A marca", "1.02 Construção", "1.03 Área de reserva", "1.04 Reduções mínimas", "1.05 Versões", "1.06 Sobre fundos", "1.07 Usos incorretos", "1.08 Símbolo", "1.09 Coassinatura", "1.10 Paleta Noite", "1.11 Paleta Dia", "1.12 Tints e contraste", "1.13 Tipografia principal", "1.14 Escala tipográfica", "1.15 Família única", "1.16 Grade e forma", "1.17 Fotografia", "1.18 Temas fotográficos", "1.19 Elementos gráficos", "1.20 Ícones"]),
 ("02", "Universo verbal", ["2.01 Tom de voz", "2.02 Manifesto", "2.03 Construção de texto"]),
 ("03", "A identidade na prática", ["3.01 Website", "3.02 Sistemas e documentos", "3.03 Capa de link e e-mail", "3.04 Mídias sociais", "3.05 Apresentação", "3.06 Cartão de visita", "3.07 Crachá", "3.08 Arquitetura de marcas", "3.09 Apps próprios", "3.10 Kit e verificação", "3.11 Brand assets"]),
]
cols = "".join(f'<div class="ind-col"><span class="ind-n">{n}</span><h3>{t}</h3><ol>{"".join(f"<li>{x}</li>" for x in it)}</ol></div>' for n, t, it in IND)
paginas.append(f'''<section class="pagina indice"><div class="glow g2" data-livre></div>{cab("", "Índice", True)}
  <h2 class="ind-t">Índice</h2><div class="ind">{cols}</div></section>''')

# ============================== 01 UNIVERSO VISUAL ==============================
abertura("01", "Universo visual", "Como a marca aparece: assinatura, cor, tipo, imagem e os elementos que fazem cem telas parecerem um só autor.",
         ["Marca e símbolo", "Cor em dois temas", "Tipografia", "Fotografia e grafismos"])

normativo("01", "1.01", "A marca", "Um endereço, uma técnica, uma mão.",
  '''<p>A assinatura <b>@gustavoelian</b> junta três ideias. O <b>@</b> é o endereço: a marca nasceu e vive no digital. <b>gustavo</b> vem em traço geométrico e regular, a parte técnica do trabalho.</p>
  <p><b>eLiAN</b> é desenhado à mão, com letras de alturas diferentes: a autoria e o olhar de pesquisador. A tensão entre o traço regular e o traço manual é a personalidade da marca.</p>''',
  f'''<div class="anat">{LOGO("anat-logo")}
     <div class="anat-k" style="left:0;width:15%"><b>@</b>endereço e presença digital</div>
     <div class="anat-k" style="left:18%;width:58%"><b>gustavo</b>traço geométrico: técnica</div>
     <div class="anat-k" style="left:79%;width:21%"><b>eLiAN</b>traço à mão: autoria</div></div>''',
  spec("Arquivo", "gustavoelian-assinatura.svg") + spec("Proporção", "902 : 166") + spec("Cor", "uma cor sólida, sempre"))

normativo("01", "1.02", "Construção", "A altura do @ é a medida de tudo.",
  '''<p>A unidade <b>X</b> é a altura do @, praticamente igual à altura total da assinatura. Todas as distâncias do manual derivam dela: área de reserva, espaço até outras marcas e tamanho do endosso nos apps.</p>
  <p>As letras de <b>gustavo</b> se alinham na linha de base e na altura de x; o <b>g</b> desce como única descendente. <b>eLiAN</b> ocupa a altura de x e sobe nos traços do i e do N.</p>''',
  f'''<div class="cons"><div class="cons-in">{LOGO()}
     <i class="ln" style="top:0"></i><i class="ln" style="top:33.7%"></i><i class="ln" style="top:76%"></i><i class="ln" style="top:100%"></i>
     <span class="lbl" style="top:0">topo do @</span><span class="lbl" style="top:33.7%">altura de x</span><span class="lbl" style="top:76%">linha de base</span><span class="lbl" style="top:100%">descendente</span>
     <span class="x-bar"><b>X</b></span></div></div>''',
  spec("Unidade", "X = altura do @") + spec("Assinatura", "5,4 X de largura") + spec("Medidas", "sempre relativas a X, nunca em mm fixos"))

normativo("01", "1.03", "Área de reserva", "Meio X livre em volta, sempre.",
  '''<p>Nenhum texto, borda, foto ou outra marca entra na área de reserva: <b>0,5 X</b> em cada lado da assinatura e do símbolo.</p>
  <p>Em telas, isso dá 8 px de respiro com a assinatura no tamanho do topo do site (150 px de largura). Em impressos, use o mesmo cálculo a partir da altura real do @.</p>''',
  f'''<div class="reserva"><div class="res-box"><div class="res-in">{LOGO()}</div>
     <span class="res-x t">0,5 X</span><span class="res-x b">0,5 X</span><span class="res-x l">0,5 X</span><span class="res-x r">0,5 X</span></div>
     <div class="res-box sm"><div class="res-in">{AT()}</div></div></div>''',
  spec("Reserva", "0,5 X nos quatro lados") + spec("Vale para", "assinatura, símbolo e coassinaturas"))

normativo("01", "1.04", "Reduções mínimas", "Abaixo disto, a mão do eLiAN some.",
  '''<p>Os traços finos de <b>eLiAN</b> são o primeiro detalhe a se perder. Abaixo do mínimo, troque a assinatura pelo símbolo @, que resiste até o tamanho de um favicon.</p>''',
  f'''<div class="reduz">
     <div class="rz"><div class="rz-a">{LOGO("", "width:192px")}</div><b>Assinatura</b><span>96 px · 25 mm</span><small>exibida em 2× para leitura</small></div>
     <div class="rz"><div class="rz-a">{AT("", "height:64px")}</div><b>Símbolo</b><span>16 px · 5 mm</span><small>exibido em 4×</small></div>
     <div class="rz"><div class="rz-a">{LOGO("", "width:300px")}</div><b>Topo do site</b><span>150 px</span><small>exibido em 2×</small></div></div>''',
  spec("Assinatura", "mínimo 96 px (digital) · 25 mm (impresso)") + spec("Símbolo", "mínimo 16 px (digital) · 5 mm (impresso)"))

paginas.append(f'''<section class="pagina espec">{cab("01", "1.05")}
  <div class="esp-h"><span class="ref">1.05</span><h2>Versões</h2><p class="sub">Uma cor sólida por vez. Quatro versões cobrem todos os casos.</p></div>
  <div class="vers">
   <div class="v" style="background:#FFFFFF;color:#0E0E10;box-shadow:inset 0 0 0 2px #E6E6EA">{LOGO()}<p><b>Positiva</b>Tinta · RGB 14 · 14 · 16 · Pantone Neutral Black C</p></div>
   <div class="v" style="background:#0A0A0B;color:#F1F1EC">{LOGO()}<p><b>Negativa</b>Osso · RGB 241 · 241 · 236 · Pantone 9224 C</p></div>
   <div class="v" style="background:#E6E6EA;color:#000000">{LOGO()}<p><b>Mono preto</b>RGB 0 · 0 · 0 · Pantone Black C</p></div>
   <div class="v" style="background:#2E2F33;color:#FFFFFF">{LOGO()}<p><b>Mono branco</b>RGB 255 · 255 · 255 · vazado, sem tinta</p></div>
  </div></section>''')

fundos = [("#FFFFFF", "#0E0E10", "Branco", "positiva", True), ("#E6F0FC", "#0E0E10", "Gelo", "positiva", True), ("#C5DD63", "#0A0A0B", "Lima", "tinta, só em peça de campanha", True),
          ("#2F5FD0", "#FFFFFF", "Azul ação", "mono branco", True), ("#0A0A0B", "#F1F1EC", "Noite", "negativa", True), ("foto", "#FFFFFF", "Foto", "mono branco sobre véu de 60%", True)]
fz = "".join(
  (f'<div class="f foto"><img src="{IMG}/acervo/noite-bandeirinhas.jpg" alt=""><i></i>' if bg == "foto" else f'<div class="f" style="background:{bg}">') +
  f'<div style="color:{fg}">{LOGO()}</div><p style="color:{fg}"><b>{n}</b>{v}</p></div>' for bg, fg, n, v, _ in fundos)
paginas.append(f'''<section class="pagina espec">{cab("01", "1.06")}
  <div class="esp-h"><span class="ref">1.06</span><h2>Sobre fundos</h2><p class="sub">A assinatura escolhe a versão pelo contraste do fundo. Sobre foto, sempre com véu.</p></div>
  <div class="fundos">{fz}</div></section>''')

erros = [
 ("transform:scaleX(1.45)", "Esticar", "A proporção é 902 : 166, sem exceção."),
 ("transform:rotate(-12deg)", "Rotacionar", "A assinatura fica sempre na horizontal."),
 ("color:#2F5FD0", "Pintar com a cor de ação", "Azul e lima são da interface, não da marca."),
 ("color:transparent;-webkit-text-stroke:0;stroke:#0E0E10;stroke-width:3;fill:none", "Contornar", "A assinatura é chapada."),
 ("filter:drop-shadow(8px 10px 6px rgba(0,0,0,.45))", "Sombrear", "Sem sombra, brilho ou relevo."),
 ("color:#C9CCD2", "Baixo contraste", "Mínimo 3:1 contra o fundo."),
 ("FOTO", "Foto sem véu", "Detalhe do fundo atravessa as letras."),
 ("FONTE", "Digitar a assinatura", "Nem em LT Wave: a assinatura é desenhada, não digitada."),
 ("SEPARA", "Separar o @", "O @ só sai sozinho como símbolo, nunca afastado do nome."),
]
def erro(css, t, why):
    if css == "FOTO": d = f'<div data-livre class="e-d foto"><img src="{IMG}/acervo/rio2c-letreiro.jpg" alt=""><div style="color:#FFFFFF">{LOGO()}</div></div>'
    elif css == "FONTE": d = '<div data-livre class="e-d"><span style="font-size:56px;color:#0E0E10;letter-spacing:-1px">@gustavoelian</span></div>'
    elif css == "SEPARA": d = f'<div data-livre class="e-d"><div style="display:flex;align-items:center;gap:56px;color:#0E0E10">{AT("", "height:70px")}<span style="font-family:LT Wave;font-size:44px">gustavoelian</span></div></div>'
    elif "stroke" in css: d = f'<div data-livre class="e-d"><div class="outline">{LOGO()}</div></div>'
    else: d = f'<div data-livre class="e-d"><div style="color:#0E0E10;{css}">{LOGO()}</div></div>'
    return f'<div class="e">{d}<p><b>✕ {t}</b>{why}</p></div>'
paginas.append(f'''<section class="pagina espec">{cab("01", "1.07")}
  <div class="esp-h"><span class="ref">1.07</span><h2>Usos incorretos</h2><p class="sub">Nove erros que mais acontecem. Todos valem também para o símbolo.</p></div>
  <div class="erros">{"".join(erro(*e) for e in erros)}</div></section>''')

normativo("01", "1.08", "Símbolo", "O @ sozinho, onde o nome não cabe.",
  '''<p>O símbolo é o @ da assinatura, sem redesenho. Ele aparece em favicon, foto de perfil, ícone de atalho e selo de documento.</p>
  <p>É <b>exclusivo da marca-mãe</b>: apps com marca própria nunca usam o @ no nome, no logotipo ou no ícone. As exceções aprovadas são a marca-irmã ol@b criativo e a <b>artig.ia</b>, cujo logotipo usa o próprio @ da assinatura, sem redesenho.</p>''',
  f'''<div class="simb">
     <div class="sb big" style="background:#0A0A0B;color:#F1F1EC">{AT()}</div>
     <div class="sb-col"><div class="sb av" style="background:#E6F0FC;color:#0E0E10">{AT()}</div><small>Avatar · círculo</small>
       <div class="sb fav" style="background:#FFFFFF;color:#0E0E10;box-shadow:inset 0 0 0 2px #E6E6EA">{AT()}</div><small>Favicon · 32 px</small></div></div>''',
  spec("Arquivo", "gustavoelian-simbolo.svg") + spec("Reserva", "0,5 X") + spec("Mínimo", "16 px · 5 mm"))

normativo("01", "1.09", "Coassinatura", "Lado a lado, mesma altura óptica, separadas por um fio.",
  '''<p>Com parceiros, as marcas ficam na mesma linha, com a mesma <b>altura óptica</b> e um fio de 1 px entre elas, a <b>1 X</b> de cada lado.</p>
  <p>Até três marcas, em linha. Com mais de três, a assinatura @gustavoelian sai da linha e vai para uma régua separada, com o rótulo <b>Desenvolvido por</b>: é como ela entra em catálogos, apresentações e manuais entregues a clientes.</p>''',
  f'''<div class="coas">
     <div class="co"><small>1 marca</small><div class="co-l">{LOGO("", "height:40px")}</div></div>
     <div class="co"><small>2 marcas</small><div class="co-l">{LOGO("", "height:40px")}<i></i><img src="{IMG}/academico/logos/alcar.png" alt="Alcar" style="height:52px"></div></div>
     <div class="co"><small>3 marcas</small><div class="co-l">{LOGO("", "height:34px")}<i></i><img src="{IMG}/academico/logos/alcar.png" alt="Alcar" style="height:46px"><i></i><img src="{IMG}/academico/logos/ppgcom.png" alt="PPGCom UERJ" style="height:52px"></div></div>
     <div class="co"><small>mais de 3</small><div class="co-l"><img src="{IMG}/academico/logos/alcar.png" alt="Alcar" style="height:40px"><img src="{IMG}/academico/logos/ppgcom.png" alt="PPGCom" style="height:46px"><img src="{IMG}/academico/logos/fadenorte.png" alt="Fadenorte" style="height:30px"><img src="{IMG}/academico/logos/afyapp.png" alt="Afya" style="height:24px"></div>
       <div class="co-dev"><span>Desenvolvido por</span>{LOGO("", "height:22px")}</div></div></div>''',
  spec("Separação", "1 X até o fio, nos dois lados") + spec("Até 3", "em linha, mesma altura óptica") + spec("Mais de 3", "régua separada: Desenvolvido por @gustavoelian"))

def paleta(titulo, ref, sub, nomes, texto_escuro):
    blocos = ""
    for n in nomes:
        c = cores[n]; fg = "#0A0A0B" if c["hex"] in texto_escuro else "#F1F1EC"
        blocos += f'''<div class="pc" style="background:{c["hex"]};color:{fg};flex:{c.get("_flex", 1)}"><b>{c["nome"]}</b>
          <dl><dt>RGB</dt><dd>{rgb(c)}</dd><dt>Pantone</dt><dd>{c["pantone"]}</dd><dt>Token</dt><dd>{c["token"]}</dd></dl><small>{c["papel"]}</small></div>'''
    paginas.append(f'''<section class="pagina espec paleta">{cab("01", ref)}
      <div class="esp-h"><span class="ref">{ref}</span><h2>{titulo}</h2><p class="sub">{sub}</p></div>
      <div class="pal">{blocos}</div><p class="nota">{M["cores"]["especificacao"]} {M["cores"]["pantone_nota"]}</p></section>''')

cores["Noite"]["_flex"] = 2.2; cores["Branco"]["_flex"] = 2.2
paleta("Paleta Noite", "1.10", "A vitrine: site, capas de link, redes e palco. Padrão do gustavoelian.com.", ["Noite", "Grafite Noite", "Osso", "Lima", "Oliva"], {"#F1F1EC", "#C5DD63"})
paleta("Paleta Dia", "1.11", "O escritório: Studio, propostas, contratos, PDFs e e-mails.", ["Branco", "Cinza cartão", "Gelo", "Tinta", "Grafite", "Azul ação", "Azul luz"], {"#FFFFFF", "#F4F4F5", "#E6F0FC", "#6699FF"})

def _lum(h):
    h = h.lstrip("#"); v = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]
def txt_sobre(bg):
    l = _lum(bg); return "#0A0A0B" if (l + .05) / .0533 >= 1.05 / (l + .05) else "#FFFFFF"
tints = ""
for n in ("Lima", "Azul ação", "Tinta"):
    c = cores[n]
    tints += f'<div class="tr"><b>{n}</b>' + "".join(f'<span style="background:{mix(c["hex"], p)};color:{txt_sobre(mix(c["hex"], p))}">{p}%</span>' for p in [100] + c["tints"]) + "</div>"
contr = [("Tinta sobre Branco", "#0E0E10", "#FFFFFF", "19,3"), ("Grafite sobre Branco", "#55575E", "#FFFFFF", "7,2"), ("Azul ação sobre Branco", "#2F5FD0", "#FFFFFF", "5,7"),
         ("Azul luz sobre Branco", "#6699FF", "#FFFFFF", "2,8"), ("Osso sobre Noite", "#F1F1EC", "#0A0A0B", "17,5"), ("Lima sobre Noite", "#C5DD63", "#0A0A0B", "13,1")]
ct = "".join(f'<tr><td><i style="background:{b};color:{f}">Aa</i>{n}</td><td>{v}:1</td><td class="{"ok" if float(v.replace(",", ".")) >= 4.5 else "no"}">{"AA texto" if float(v.replace(",", ".")) >= 4.5 else "só decorativo"}</td></tr>' for n, f, b, v in contr)
normativo("01", "1.12", "Tints e contraste", "60 · 30 · 10, medido.",
  '''<p>Cada tema divide a tela em <b>60%</b> de fundo, <b>30%</b> de cartões e texto e <b>10%</b> de acento. Tints servem para gráficos e estados, nunca para criar uma segunda cor de marca.</p>
  <p>Todo par de texto passa em <b>4,5 : 1</b>. O Azul luz (RGB 102 · 153 · 255) não passa e fica restrito a pontos e brilhos.</p>''',
  f'''<div class="tints">{tints}</div>
     <div class="bars"><div class="bar"><span style="flex:6;background:#0A0A0B;color:#A6A79F">60 Noite</span><span style="flex:3;background:#26262A;color:#F1F1EC">30</span><span style="flex:1;background:#C5DD63;color:#0A0A0B">10</span></div>
     <div class="bar"><span style="flex:6;background:#FFFFFF;color:#55575E;box-shadow:inset 0 0 0 2px #E6E6EA">60 Dia</span><span style="flex:3;background:#ECECEE;color:#0E0E10">30</span><span style="flex:1;background:#2F5FD0;color:#FFFFFF">10</span></div></div>
     <table class="contr"><tbody>{ct}</tbody></table>''')

paginas.append(f'''<section class="pagina espec tipo">{cab("01", "1.13")}
  <div class="esp-h"><span class="ref">1.13</span><h2>Tipografia principal</h2><p class="sub">LT Wave em quatro pesos, do título ao rodapé. Uma família só.</p></div>
  <div class="aa"><span>Aa</span></div>
  <div class="pesos">
    <div><b style="font-weight:300">Light 300</b><small>títulos, lead, números grandes</small></div>
    <div><b style="font-weight:400">Regular 400</b><small>corpo de texto</small></div>
    <div><b style="font-weight:500">Medium 500</b><small>botões, rótulos, nomes</small></div>
    <div><b style="font-weight:700">Bold 700</b><small>só em PDFs e impressos curtos</small></div>
    <p class="alf">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 · R$ 3.690,00 · àéêíõç</p></div></section>''')

esc = [("Display", "104 · 300 · −0,035em", "Ei, sou o Gustavo", "font-size:104px;font-weight:300;letter-spacing:-.035em;line-height:1"),
       ("H2", "56 · 300", "Trabalhos realizados", "font-size:56px;font-weight:300;letter-spacing:-.035em"),
       ("H3", "28 · 400", "Universo Instituto Demian", "font-size:28px;letter-spacing:-.02em"),
       ("Lead", "22 · 300", "Os cases completos mostram o processo.", "font-size:22px;font-weight:300;color:#55575E"),
       ("Corpo", "17 · 400 · 1,55", "Conte o que você precisa. Eu monto a proposta.", "font-size:17px"),
       ("Rótulo", "13 · 500 · +0,12em", "PROJETOS", "font-size:13px;font-weight:500;letter-spacing:.12em;color:#55575E")]
er = "".join(f'<div class="er"><small>{n}<br>{m}</small><span style="{s}">{t}</span></div>' for n, m, t, s in esc)
normativo("01", "1.14", "Escala tipográfica", "Perfect Fourth (× 1,333), base 17 px.",
  '''<p>Seis degraus bastam para qualquer tela. Títulos são <b>leves e apertados</b>; o peso fica para botões e rótulos. Para destacar parte de um título, troque a cor, não o peso.</p>
  <p>Toda linha de título, parágrafo e botão é <b>equilibrada</b>: sem palavra sozinha na última linha.</p>''',
  f'<div class="escala">{er}</div>',
  spec("Razão", "1,333 · base 17 px") + spec("Entrelinha", "1,02 títulos · 1,55 corpo") + spec("Medida", "até 60 caracteres por linha"))

normativo("01", "1.15", "Família única", "LT Wave em todo lugar. Nenhuma substituta.",
  '''<p>A marca fala <b>única e exclusivamente em LT Wave</b>: títulos, textos, números, código, documentos e e-mail. Não existe fonte auxiliar, monoespaçada ou manuscrita.</p>
  <p>O traço à mão vive só no <b>eLiAN</b> da assinatura, que é desenho, não fonte. Onde a LT Wave não carrega, o conteúdo sai em <b>PDF</b> com a fonte embutida ou em <b>imagem</b> com texto alternativo, nunca na fonte do programa.</p>''',
  '''<div class="aux">
     <div class="ax"><small>Web e apps · tokens.css</small><span style="font-size:44px;line-height:1.2;font-weight:300;letter-spacing:-.02em">font-family: "LT Wave", sans-serif</span></div>
     <div class="ax"><small>Documentos · PDF</small><span style="font-size:40px;line-height:1.3">Proposta, contrato e manual<br>com a LT Wave embutida.</span></div>
     <div class="ax no-ex"><small>Não faça</small><span style="font-size:36px;line-height:1.3">Trocar por Arial, Helvetica, fonte do sistema, monoespaçada ou manuscrita.</span><em>a voz da marca muda junto com a letra</em></div></div>''',
  spec("Família", "LT Wave · 300 · 400 · 500 · 700") + spec("Substituta", "nenhuma") + spec("Sem a fonte", "PDF embutido ou imagem com texto alternativo"))

normativo("01", "1.16", "Grade e forma", "Tudo múltiplo de 8. Cantos que acolhem.",
  '''<p>Espaços em passos de <b>8</b> (4 só para ajuste fino). Na tela, o conteúdo vai até 1280 px com margem de 16 px no celular. Neste manual: margem de 112 e 12 colunas de 128.</p>
  <p>Cartões agrupam o que é relacionado, com raio grande. Botões, filtros e selos são <b>pílulas</b>. Imagem dentro de cartão usa o raio de fora menos o respiro.</p>''',
  '''<div class="grade">
     <div class="gp">''' + "".join(f'<div><i style="width:{w}px;height:{w}px"></i><small>{w}</small></div>' for w in (4, 8, 16, 24, 32, 48, 64, 96)) + '''</div>
     <div class="raios"><div style="border-radius:36px"><small>36 · cartão</small></div><div style="border-radius:20px"><small>20 · bloco</small></div><div style="border-radius:12px"><small>12 · campo</small></div><div class="pil"><small>999 · pílula</small></div></div>
     <div class="aninh"><div class="an-o"><div class="an-i"></div></div><small>raio interno = raio externo − 8 px de respiro</small></div></div>''',
  spec("Base", "8 · ajuste fino 4") + spec("Toque", "alvos de 44 px no mínimo"))

normativo("01", "1.17", "Fotografia", "Gente real, trabalho acontecendo.",
  '''<p><b>Luz:</b> natural e de ambiente. À noite, luz de rua; de dia, luz de janela.<br><b>Ângulo:</b> altura dos olhos, três quartos, sem pose de estúdio.<br><b>Emoção:</b> presença tranquila, trabalho acontecendo.</p>
  <p>No tema Noite, retratos em <b>preto e branco</b> com brilho lima atrás. No Dia, cor natural, sem filtro.</p>
  <p class="nao"><b>Não usamos:</b> banco de imagem, fundo infinito de estúdio, HDR e filtros de app, foto de pessoa sem autorização, texto sobre foto sem véu.</p>''',
  f'''<div class="foto-hero"><img class="bw" src="{IMG}/hero-foto.jpg" alt="Retrato de Gustavo Elian em preto e branco"><div class="glow-in"></div>
     <img class="cor" src="{IMG}/acervo/trabalho-notebook.jpg" alt="Gustavo trabalhando no notebook"></div>''',
  spec("Noite", "P&B + brilho lima") + spec("Dia", "cor natural"))

temas = [("retrato-bracos-cruzados", "Retrato"), ("palestra-comunicacao-oportunidades", "Palco"), ("tetecult-2026-tcc", "Sala de aula"),
         ("trabalho-notebook", "Bastidores"), ("calourada-dragao", "Comunidade"), ("noite-bandeirinhas", "Território")]
tg = "".join(f'<figure><img src="{IMG}/acervo/{f}.jpg" alt="{t}"><figcaption>{t}</figcaption></figure>' for f, t in temas)
paginas.append(f'''<section class="pagina espec">{cab("01", "1.18")}
  <div class="esp-h"><span class="ref">1.18</span><h2>Temas fotográficos</h2><p class="sub">Seis temas cobrem a marca. Todas as fotos são do acervo próprio.</p></div>
  <div class="tg">{tg}</div></section>''')

normativo("01", "1.19", "Elementos gráficos", "Brilho, pílula, ponto e cartão.",
  '''<p>O <b>brilho</b> é o grafismo principal: manchas desfocadas atrás do conteúdo, lima e oliva no Noite, azul, rosa e menta no Dia. Até 40% de opacidade e no máximo dois por peça.</p>
  <p>De apoio: a <b>pílula</b> (botões e selos), o <b>ponto</b> de 6 px que abre cada rótulo, o <b>cartão</b> que agrupa e a <b>seta circular</b> que convida a seguir.</p>''',
  '''<div class="graf">
     <div class="gf noite" data-livre><div class="gl a"></div><div class="gl b"></div><small>Brilho · Noite</small></div>
     <div class="gf dia" data-livre><div class="gl c"></div><div class="gl d"></div><div class="gl e"></div><small>Brilho · Dia</small></div>
     <div class="gf ap"><span class="pl dk">Orçar um projeto</span><span class="pl lm">Ver projetos</span><span class="rot"><i></i>PROJETOS</span><span class="seta">→</span><small>Apoio</small></div>
     <div class="gf er" data-livre><div class="gl x"></div><span>Texto pequeno sobre brilho forte perde leitura</span><small>✕ Brilho saturado atrás de texto</small></div></div>''')

ic = ["M5 12h14M13 6l6 6-6 6", "M4 6h16M4 12h16M4 18h10", "M12 3v18M3 12h18", "M20 6L9 17l-5-5", "M4 4h16v16H4z", "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 3",
      "M4 20V10l8-6 8 6v10h-5v-6H9v6z", "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z", "M14 3h7v7M10 14L21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5",
      "M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8", "M6 9l6 6 6-6", "M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M21 21l-5-5"]
icg = "".join(f'<div class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="{p}"/></svg></div>' for p in ic)
normativo("01", "1.20", "Ícones", "Linha de 2 px, pontas redondas.",
  '''<p>Ícones de linha em grade de <b>24 px</b>, traço de <b>1,8 a 2 px</b>, pontas e junções arredondadas, sempre na cor do texto ao lado.</p>
  <p>Ícone acompanha texto, não o substitui, exceto em controles universais (fechar, menu, seta). Nada de ícones preenchidos misturados com os de linha.</p>''',
  f'<div class="icones">{icg}</div>', spec("Grade", "24 px") + spec("Traço", "1,8–2 px · round") + spec("Cor", "currentColor"))

# ============================== 02 UNIVERSO VERBAL ==============================
abertura("02", "Universo verbal", "Como a marca fala: quem fala é o Gustavo, direto com você, explicando o que acontece e o que você ganha.",
         ["Tom de voz", "Manifesto", "Construção de texto"])

pil = [("Claro", "Uma ideia por frase. O texto diz o que vai acontecer.", "Conte o que você precisa. Eu monto a proposta com escopo, prazo e investimento."),
       ("Pesquisador", "Mostra o porquê por trás da decisão.", "Antes de desenhar, pesquiso quem fala, para quem e em que contexto."),
       ("Próximo", "Primeira pessoa, você, sem formalidade de cartório.", "Ei, sou o Gustavo Elian. Vem conhecer um pouco do meu trabalho ;)"),
       ("Preciso", "Números, datas e valores exatos. Nada de mais ou menos.", "Entrada de 60% (R$ 2.214,00) e 40% na entrega final."),
       ("Autoral", "Assume a direção criativa e responde por ela.", "Direção criativa com um repertório que pode fazer total sentido pra você.")]
pv = "".join(f'<div class="pv"><span class="pv-n">0{i+1}</span><b>{n}</b><p>{a}</p><q>{e}</q></div>' for i, (n, a, e) in enumerate(pil))
paginas.append(f'''<section class="pagina espec">{cab("02", "2.01")}
  <div class="esp-h"><span class="ref">2.01</span><h2>Tom de voz</h2><p class="sub">Cinco pilares. Cada exemplo é texto real do site, da proposta ou do Studio.</p></div>
  <div class="pvs">{pv}</div></section>''')

paginas.append(f'''<section class="pagina manif"><div class="glow g1" data-livre></div>{cab("02", "2.02", True)}
  <div class="mf"><span class="ref">2.02 · Manifesto</span>
  <p>Toda marca é lida antes de ser entendida. Por isso eu pesquiso antes de desenhar: quem fala, para quem, em que contexto. Aprendi isso estudando jornais do século XIX, que já usavam imagem e texto para convencer. O desafio continua o mesmo: ser lido, entendido e lembrado.</p>
  <p>Faço sites, sistemas, identidades e campanhas em que cada cor, fonte e layout tem um porquê que você pode defender. Técnica no traço, autoria na mão.</p>
  <span class="mf-ass">{LOGO()}</span></div></section>''')

normativo("02", "2.03", "Construção de texto", "Mensagens-chave, palavras e o que não dizemos.",
  '''<p><b>Ordem:</b> o que é → o que você ganha → o próximo passo. Título curto, lead de uma frase, botão com a ação.</p>
  <p><b>Separadores:</b> "·" entre itens e dois-pontos para explicar. Travessão não entra.</p>
  <p><b>Formatos:</b> 18 de outubro de 2026 · R$ 3.690,00 · 17h30.</p>''',
  '''<div class="verb">
     <div class="vb"><small>Mensagens-chave</small><ol><li>Pesquisa antes do desenho.</li><li>Cada decisão tem um porquê que você pode defender.</li><li>Do briefing à entrega, você sabe o que vem depois.</li></ol></div>
     <div class="vb"><small>Palavras da marca</small><div class="kw"><span>marca</span><span>site</span><span>sistema</span><span>pesquisa</span><span>proposta</span><span>processo</span><span>resultado</span></div></div>
     <div class="vb nd"><small>O que não dizemos</small><ul><li>inovador, disruptivo, alavancar</li><li>promessa de resultado sem número</li><li>UX, KPI e jargão sem tradução para cliente</li><li>"clique aqui", "OK", "enviar" sem objeto</li></ul></div>
     <div class="vb ex"><small>Na prática</small><p><s>Soluções inovadoras para alavancar seu negócio.</s></p><p>Crio sites, sistemas e o reposicionamento da sua marca.</p></div></div>''')

# ============================== 03 NA PRÁTICA ==============================
abertura("03", "A identidade na prática", "Da vitrine ao escritório e aos apps próprios: onde cada regra vira peça.",
         ["Digital: site, sistemas, link, e-mail, redes", "Impresso: cartão e crachá", "Arquitetura e apps próprios", "Brand assets"])

normativo("03", "3.01", "Website", "A vitrine abre no Noite.",
  '''<p>O gustavoelian.com abre no tema <b>Noite</b>: retrato em preto e branco, brilho lima e cartões de serviço brancos flutuando sobre a foto. O tema Dia fica a um toque, no interruptor do topo.</p>
  <p>Uma ação principal por dobra (<b>Ver projetos</b>), o WhatsApp como segunda via e a navegação em pílula.</p>''',
  f'''<div class="mk-web"><div class="lap"><div class="scr"><img src="telas/site-desk.jpg" alt="Site gustavoelian.com no computador"></div><div class="base"></div></div>
     <div class="ph" style="right:0;bottom:0"><img src="telas/site-mob.jpg" alt="Site no celular"></div></div>''',
  ficha("1440 × 900 e 390 × 844 px", "navegador, todos os tamanhos", "tela · sRGB", "temas Noite (padrão) e Dia", "vitrine pública e portfólio"))

normativo("03", "3.02", "Sistemas e documentos", "O escritório trabalha no Dia.",
  '''<p>Studio, propostas, contratos e PDFs usam o tema <b>Dia</b>: fundo branco, cartões cinza e o azul só na ação. Leitura longa e números pedem calma.</p>
  <p>Todo sistema importa <b>tokens.css</b> e respeita o tema Noite quando a pessoa pede.</p>''',
  f'''<div class="mk-apps"><div class="ph"><img src="telas/kit-mob.jpg" alt="Painel de app no tema Dia"></div><div class="ph"><img src="telas/kit-mob-dark.jpg" alt="Painel de app no tema Noite"></div></div>''',
  ficha("390 × 844 px (celular)", "PWA e navegador", "tela · sRGB", "temas Dia (padrão) e Noite", "Studio, propostas, pagamentos, prévias"))

normativo("03", "3.03", "Capa de link e e-mail", "O primeiro contato acontece no WhatsApp e na caixa de entrada.",
  '''<p><b>Capa de link</b> (1200 × 630): título em LT Wave Light, retrato P&B e conteúdo dentro da área segura da miniatura do WhatsApp.</p>
  <p><b>Assinatura de e-mail</b>: bloco em PNG de 2× composto em LT Wave (símbolo, nome, função e canais), com texto alternativo completo e link para gustavoelian.com. Nunca refeita na fonte do programa de e-mail.</p>''',
  f'''<div class="mk-og"><img src="{IMG}/og-home-2.jpg" alt="Capa de link do site">
     <div class="mail"><div class="m-at">{AT()}</div><div><b>Gustavo Elian</b><span>Designer e pesquisador</span><span>gustavoelian.com · (38) 98412-0719</span></div></div></div>''',
  ficha("1200 × 630 px · e-mail 600 px", "WhatsApp, redes, Gmail", "JPG 85% · assinatura de e-mail em PNG 2×", "área segura central de 630 × 630", "todo link e todo e-mail enviado"))

normativo("03", "3.04", "Mídias sociais", "Feed e story no Noite, como o site.",
  '''<p>Posts e stories herdam a vitrine: fundo Noite, retrato ou trabalho real, título em LT Wave Light e o lima só na chamada.</p>
  <p>O rótulo com ponto abre a peça; a assinatura fecha, no canto inferior, dentro da área segura.</p>''',
  f'''<div class="mk-soc">
     <div class="post" data-livre><div class="glow-s"></div><span class="rot"><i></i>NOVO CASE</span><h4>Fazenda<br>Encantada</h4><p>Marca, 7 rótulos e loja virtual</p><span class="pl lm">Ver o case</span><div class="ps-l">{LOGO()}</div></div>
     <div class="story" data-livre><img src="{IMG}/acervo/palestra-comunicacao-oportunidades.jpg" alt=""><div class="st-v"></div><span class="rot"><i></i>PALESTRA</span><h4>Comunicação &amp; Oportunidades</h4><div class="ps-l">{LOGO()}</div></div></div>''',
  ficha("1080 × 1350 · 1080 × 1920 px", "Instagram, LinkedIn, WhatsApp", "PNG ou JPG 90% · sRGB", "área segura de 250 px no topo e na base do story", "divulgação de cases, palestras e eventos"))

normativo("03", "3.05", "Apresentação", "Slides que parecem o site.",
  '''<p>Template 16:9 com dois modelos: <b>capa</b> em Noite com brilho e <b>conteúdo</b> em branco com a mesma grade deste manual.</p>
  <p>Uma ideia por slide, título de até duas linhas e a referência no canto superior.</p>''',
  f'''<div class="mk-sl"><div class="sl n" data-livre><div class="glow-s"></div><span class="rot"><i></i>PALESTRA · 2026</span><h4>Comunicação &amp;<br>Oportunidades</h4><div class="sl-l">{LOGO()}</div></div>
     <div class="sl b"><span class="rot"><i></i>02</span><h4>Ser lido, entendido<br>e lembrado</h4><p>A imprensa do século XIX já usava imagem e texto para convencer.</p><div class="sl-l">{AT()}</div></div></div>''',
  ficha("1920 × 1080 px (16:9)", "Google Slides, Keynote, PDF", "tela · projeção", "LT Wave instalada e embutida no PDF", "palestras, aulas e reuniões"))

normativo("03", "3.06", "Cartão de visita", "Frente Noite, verso branco.",
  '''<p>Frente com a assinatura em osso sobre Noite e um brilho lima discreto. Verso com nome, função e canais, alinhados à esquerda na grade de 4 mm.</p>''',
  f'''<div class="mk-ct"><div class="ct f"><div class="glow-c"></div>{LOGO()}</div>
     <div class="ct v"><b>Gustavo Elian</b><span>Designer e pesquisador</span><span class="ln2">contato@gustavoelian.com<br>(38) 98412-0719<br>gustavoelian.com</span><div class="ct-at">{AT()}</div></div></div>''',
  ficha("90 × 50 mm · sangria 3 mm", "couché fosco 300 g/m²", "frente Pantone Black 6 C + 9224 C + 374 C · verso Neutral Black C", "laminação fosca + refile", "reuniões e eventos"))

normativo("03", "3.07", "Crachá", "Nome grande, leitura a três metros.",
  '''<p>Crachá de palestrante e banca: nome em LT Wave Light no maior tamanho que couber, função em uma linha e o símbolo @ no topo.</p>''',
  f'''<div class="mk-cr"><div class="cordao"></div><div class="cr"><div class="furo"></div><div class="cr-at">{AT()}</div><h4>Gustavo<br>Elian</h4><span>Designer e pesquisador</span><span class="pl lm">PALESTRANTE</span></div></div>''',
  ficha("100 × 140 mm · sangria 3 mm", "PVC 0,76 mm ou couché 300 g/m²", "Pantone Black 6 C + 9224 C + 374 C", "furo oblongo + cordão preto", "palestras, bancas e eventos"))

normativo("03", "3.08", "Arquitetura de marcas", "Quatro níveis, uma família.",
  '''<p>A marca-mãe empresta o nome às ferramentas, endossa os apps com marca própria e convive com marcas-irmãs independentes.</p>
  <p>Quanto mais o produto se afasta do trabalho do Gustavo, mais nome próprio ele ganha, mas a ID (fonte, grade, componentes) nunca muda.</p>''',
  '''<div class="arq">
     <div class="nv"><span>0</span><div><b>Marca-mãe</b><small>@gustavoelian · site, propostas, contratos</small></div><em>ID inteira</em></div>
     <div class="nv"><span>1</span><div><b>Ferramentas · monolítica</b><small>Studio · Prévias · Pagar · Acompanhar</small></div><em>"Nome · Gustavo Elian"</em></div>
     <div class="nv"><span>2</span><div><b>Apps com marca · endossada</b><small>artig.ia e novos apps</small></div><em>nome e cor próprios<br>+ "por @gustavoelian"</em></div>
     <div class="nv off"><span>3</span><div><b>Marcas-irmãs · independentes</b><small>ol@b criativo</small></div><em>fora deste manual</em></div></div>''')

def ai_svg(nome, style=""):
    """Vetor final da artig.ia (marca/artigia/assets), exceção aprovada do @."""
    s = (AQUI.parent / "artigia" / "assets" / nome).read_text()
    s = re.sub(r'\swidth="[\d.]+"\s+height="[\d.]+"', "", s, count=1)
    return s.replace("<svg ", f'<svg style="display:block;{style}" aria-hidden="true" ', 1)

def appcard(nome, cor, corn, gl, kpi, n, btn, end, icone=None):
    ic = icone or f'<i class="orb" style="--g:{gl}"></i>'
    return f'''<div class="ap"><div class="ap-s"><div class="ap-t"><b class="wm">{nome}</b>{ic}</div>
      <span class="pill" style="color:{cor};background:{cor}1F">{kpi}</span><strong>{n}</strong><span class="btn-a" style="background:{cor};color:{corn}">{btn}</span><div class="ap-e">{end}</div></div></div>'''
normativo("03", "3.09", "Apps próprios", "Muda o nome e uma cor. O resto é herdado.",
  '''<p>O app de nível 2 troca só a <b>vaga da sub-marca</b>: quatro variáveis de cor (--sub-*), definidas para Dia e Noite. Fonte, escala, grade, raios, neutros, componentes e movimento vêm da marca-mãe.</p>
  <p>A cor do app passa em <b>4,5 : 1</b> nos dois temas e fica a <b>30° ou mais</b> do azul oficial e do lima. O @ não entra no nome nem no ícone (exceção aprovada: <b>artig.ia</b>, que usa o próprio @ da assinatura e o Azul luz como ponte de cor); o endosso "por @gustavoelian" é obrigatório na entrada, no rodapé, no título e nos e-mails.</p>''',
  '<div class="aps">' +
  appcard("Studio", "#2F5FD0", "#FFFFFF", "#9DB8FF", "3 propostas abertas", "R$ 12.480", "Novo orçamento", "Studio · Gustavo Elian") +
  appcard(ai_svg("artigia-logotipo.svg", "height:40px;width:auto;aspect-ratio:4940/1498;color:var(--ink);--acento:#6699FF"), "#5E6C73", "#FFFFFF", "#CCFFCC", "2 rascunhos", "148", "Novo artigo", "por " + LOGO("", "height:14px;vertical-align:-2px"), ai_svg("artigia-icone.svg", "width:56px;height:56px")) +
  '</div><p class="cap">Nível 1 usa a cor oficial · nível 2 usa a vaga (artig.ia: exceção aprovada, Ardósia 5,4 : 1 na ação e Azul luz no acento)</p>',
  spec("Vaga", "--sub-accent · --sub-accent-ink · --sub-on-accent · --sub-glow") + spec("Ícone", "orbe de brilhos sobre a Noite · artig.ia: símbolo I@"))

normativo("03", "3.10", "Kit e verificação", "Começa certo e não sai do trilho.",
  '''<p>Todo app novo copia o <b>kit</b> (/marca/kit/): entrada com endosso, topo, indicadores, lista e rodapé já ligados aos tokens. O app edita só <b>sub-marca.css</b>.</p>
  <p>Antes de publicar, <b>npm run marca:check</b> reprova contraste baixo, matiz perto do azul ou do lima, vaga sem Noite, Azul luz em texto, página sem tokens, título fora do padrão e falta de endosso.</p>''',
  '''<div class="term"><div class="tt"><i></i><i></i><i></i></div><pre>$ npm run marca:check -- apps/artigia

✓ Dia · --sub-accent-ink rgb(94 108 115) sobre --bg rgb(255 255 255) = 5.43:1
✓ Dia · --sub-accent-ink rgb(94 108 115) sobre --card rgb(244 244 245) = 4.94:1
✓ Noite · --sub-accent-ink rgb(204 255 204) sobre --bg rgb(10 10 11) = 17.66:1
✓ matiz: exceção aprovada (artig.ia · cores oficiais)

<b>APROVADO</b> · 0 erro(s), 0 aviso(s)

$ npm run marca:check -- apps/teste
✗ Dia · matiz 223° a 1° do azul oficial (mínimo 30°)
✗ index.html: sem endosso visível
<em>REPROVADO</em> · 10 erro(s)</pre></div>''',
  spec("Kit", "public/marca/kit/") + spec("Verificação", "scripts/marca-check.mjs") + spec("Tokens", "gustavoelian.com/marca/tokens.css"))

ast = [("Assinatura", "gustavoelian-assinatura.svg · PNG 902 px"), ("Símbolo", "gustavoelian-simbolo.svg · favicon 16–512 px"), ("Marca-irmã", "olab-assinatura.svg"),
       ("Tokens", "tokens.css · marca.json"), ("Fonte", "LT Wave 300 · 400 · 500 · 700, família única"), ("Kit de app", "kit/ · sub-marca.css · app.css"),
       ("Verificação", "marca-check.mjs"), ("Fotos", "acervo/ · 17 fotos com legenda"), ("Manual web", "gustavoelian.com/marca/")]
paginas.append(f'''<section class="pagina espec">{cab("03", "3.11")}
  <div class="esp-h"><span class="ref">3.11</span><h2>Brand assets</h2><p class="sub">Tudo o que acompanha este manual, no repositório gustavoelian.com.</p></div>
  <div class="assets">{"".join(f'<div><b>{a}</b><span>{b}</span></div>' for a, b in ast)}</div></section>''')

paginas.append(f'''<section class="pagina capa colofao"><div class="glow g1" data-livre></div>
  <div class="col-t"><span class="ref">Colofão</span><p>Brand book @gustavoelian · v1.0 · dezembro de 2026.<br>Composto exclusivamente em LT Wave, em páginas de 1920 × 1080.<br>Fotos do acervo próprio. Tokens e regras em gustavoelian.com/marca.</p></div>
  <div class="col-l"><span>Desenvolvido por</span>{LOGO()}<span>gustavoelian.com</span></div></section>''')

css = (AQUI / "brandbook.css").read_text()
html = f'''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Brand book · Gustavo Elian</title><style>{css}</style></head>
<body>{"".join(paginas)}</body></html>'''
# LT Wave não tem estes glifos: viram ícones de linha (sistema 1.20) para o PDF sair 100% LT Wave
_I = lambda d, w=".8em": f'<svg class="gi" viewBox="0 0 24 24" style="width:{w};height:{w};vertical-align:-.08em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round" aria-hidden="true">{d}</svg>'
GLIFOS = {"▸": _I('<path d="M8 5l9 7-9 7z" fill="currentColor" stroke="none"/>', ".6em"),
          "✕": _I('<path d="M6 6l12 12M18 6L6 18"/>'), "✗": _I('<path d="M6 6l12 12M18 6L6 18"/>'),
          "✓": _I('<path d="M5 12.5l4.5 4.5L19 7"/>'), "→": _I('<path d="M4 12h15M13 6l6 6-6 6"/>', "1em")}
import re as _re
def _glifos(h):
    partes = _re.split(r'(<style.*?</style>|<script.*?</script>|<[^>]+>)', h, flags=_re.S)
    return "".join(p if p.startswith("<") else _re.sub("[▸✕✗✓→]", lambda m: GLIFOS[m.group(0)], p) for p in partes)
html = _glifos(html)
(AQUI / "brandbook.html").write_text(html)
print(len(paginas), "páginas")
