# Changelog — Anime a Dois (e portfólio como app)

> Registo do que foi feito, para quem pegar no projeto a seguir (pessoa ou chat) saber o ponto de situação.
> Atualizar este ficheiro sempre que houver mudanças.

3 a 6 de outubro de 2026 · repo `gustavobiazini97/Portfolio`

---

## 1. Portfólio como app (PWA)

Já está tudo no `main` (PRs #11, #12 e #13).

- **Instalável no Android** a partir do browser, com `manifest.json`, service worker, ícones e uma página offline.
- **Ícone de arranque sem cartão** à volta. O chip "Android" no portfólio também foi atualizado.
- **Botões "Instalar" e "Partilhar"**, mais atalhos no ícone (toque longo) e capturas de ecrã para a janela de instalação.

---

## 2. Anime a Dois

Serve para registar os episódios que tu e a Andreia já viram, lado a lado. Começou com Naruto, Shippuden e Boruto; agora aceita qualquer anime do MyAnimeList.

- **Onde está:** `projetos/anime-a-dois`, no ramo `feat/anime-a-dois`. Juntado ao `main` no PR #14.
- **Online:** alojada no alwaysdata, com o site a apontar para `anime-a-dois/public/`.

### Stack e arquitetura

- PHP 8.3 com um mini-MVC: front controller `public/index.php?c=&a=` e uma lista branca de rotas.
- Eloquent (`illuminate/database`) a correr sem o resto do Laravel.
- MySQL/MariaDB, com `database/migrate.php` (`CREATE TABLE IF NOT EXISTS`) e `database/seed.php` (upsert que não mexe nos vistos).
- A lógica fica nos Models. Os controllers usam try/catch, mensagens flash e PRG. Todo o CSS está em `public/css/app.css`, com comentários em PHP e CSS.

### Base de dados

| Tabela | Para quê |
|---|---|
| `users` | as duas contas (nome, username, palavra-passe) |
| `series` | a biblioteca e as propostas: Naruto, Shippuden e Boruto do seed, mais as que vêm do MyAnimeList (capa, estado, cor, quem adicionou) |
| `episodios` | os episódios de cada série, com título, filler e recap |
| `vistos` | quem viu cada episódio e quando |
| `fotos` | fotos de perfil (webp de 320 px, guardadas na BD) |
| `comentarios` | comentários por episódio |
| `preferencias` | o que cada um quer receber nas notificações, e por onde |
| `subscricoes` | telemóveis subscritos às notificações |
| `config_app` | chaves VAPID, geradas no servidor |

### Funcionalidades

**Contas**
- Registo com nome personalizado. Fecha sozinho depois da 2.ª conta.
- Login e logout com sessões, `password_hash` e CSRF.

**Início**
- Biblioteca: fila de capas que desliza na horizontal, com as duas barrinhas de progresso por baixo de cada uma.
- Estados por série (a ver, em pausa, acabado). Os acabados vão para o fim da fila; dentro de cada estado, a série mais mexida vem primeiro.
- Tirar da biblioteca uma série que ainda ninguém começou.
- Último episódio que o par viu, num cartão que abre a série nesse episódio.
- Vs da série: uma barra por pessoa e quem vai à frente.
- Botão de convite enquanto o par ainda não tem conta.
- Botões de Estatísticas, tema e perfil (o teu avatar) na barra de topo.

**Página da série**
- Mapa dos dois com barras sempre do mesmo tamanho, seja qual for o comprimento do nome.
- Pista de cartões que desliza na horizontal. Cada cartão mostra:
  - o número e o título do episódio;
  - a etiqueta "filler" bem visível;
  - os avatares de quem viu;
  - um balão quando o episódio tem comentários.
- Os episódios vistos têm um destaque próprio.
- Marcar sem recarregar a página, e seleção múltipla para marcar vários de uma vez.
- Cabe sempre no ecrã, sem scroll, também na app instalada (o botão fica acima da barra do Android).

**Adicionar série** (botão + no Início)
- Pesquisa e capas pelo **AniList**; títulos dos episódios pelo **Kitsu**; fillers e recaps pelo **Jikan** (MyAnimeList).
- O Jikan público está em baixo desde 28/08/2026 (504/timeouts; issue #612 do jikan-rest). A app tenta-o 6 s e, se falhar, fica 30 min sem tentar; as séries ficam com `sincronizada_em` a null e a página da série volta a tentar (no máximo 1×/hora) até os fillers chegarem.
- **Quem fala com as APIs é o telemóvel**, não o servidor (o alwaysdata não chegava ao Jikan). O servidor valida tudo em `app/models/DadosAnime.php` (capas só de anilist.co, myanimelist.net ou kitsu). Endereços em `apis` no config.
- "Adicionar" põe a série logo na biblioteca; "Quero ver com Andreia" fica como proposta.
- Vêm todos os episódios com título; filler e recap quando o Jikan responde (os do Kitsu nunca apagam os do Jikan).
- Séries em emissão: ao abrir a série (no máximo 1×/hora; 12 h depois de dados completos), o telemóvel vai buscar os episódios novos e avisa ("Saíram 3 episódios novos · toca para ver").
- As capas que faltam (as do Naruto, na primeira visita) também são buscadas pelo telemóvel.
- A mesma série não entra duas vezes (o `mal_id` é único; as do Naruto já têm o seu).

**Bibliotecas individuais** (tabela `bibliotecas`)
- Cada um tem a sua biblioteca e o seu estado em cada série (a ver, em pausa, acabado).
- Série **conjunta** = está nas duas bibliotecas; só passa a conjunta por convite aceite. Capas das conjuntas têm os dois avatares.
- Ao adicionar: "Só para mim" ou "Quero ver com…" (fica na tua + convite). Numa série só tua, "Ver com…" envia o convite.
- Fila "A … está a ver" com as séries só do par: tocar abre uma folha com o progresso dele e "Adicionar à minha biblioteca" (passa a conjunta e o par é avisado).
- Tirar da biblioteca: só da tua e só se ainda não marcaste episódios dela; a do par fica igual.
- Notificações de episódios e comentários só nas séries conjuntas; séries só tuas não avisam o par.
- O `migrate.php` criou as bibliotecas a partir das séries antigas (as do seed para os dois, as adicionadas só para quem as adicionou).

**Perfil do par e atualizações**
- Tocar na foto do par (Início) abre o perfil dele: último episódio visto e a biblioteca (`?c=perfil&a=pessoa&id=`; só o par).
- Perfil → "Atualizações": mostra a versão (id da última novidade) e o botão "Procurar atualizações" (apaga as caches e recarrega).
- Service worker v8: CSS/JS com rede primeiro (a app atualiza ao abrir; offline usa a cache).

**Amigos**
- Página Amigos (ícone no Início): lista, pedidos, link de convite e adicionar por utilizador exato (sem pesquisa parcial).
- Link de convite (`convites_amigo`): uso único, 7 dias; abre o registo (que é fechado) e a conta nasce amiga de quem convidou, sem par e com a biblioteca vazia.
- Os amigos veem o perfil e a biblioteca uns dos outros (`?c=perfil&a=pessoa`); não partilham séries. O par é só um: `users.par_id` (o `migrate.php` liga as duas contas existentes).
- Tabelas novas: `amizades` (duas linhas por amizade), `pedidos_amizade`, `convites_amigo`.

**Manter sessão iniciada**
- A sessão do PHP expira no servidor ao fim de poucos minutos sem uso, por isso a app pedia login. Novo `SessaoLonga` (tabela `sessoes_longas`, cookie `lembrar` = seletor:validador, 90 dias deslizantes, só o hash do validador na base de dados). `SessaoLonga::restaurar()` corre em `public/index.php`. Ligado por defeito no login e nas contas novas; terminar sessão apaga-o; mudar a palavra-passe termina as dos outros telemóveis.

**Privacidade, Continuar e avisos de amizade**
- `users.so_juntos`: com a opção ligada (Perfil → Privacidade) os amigos só veem as séries que a pessoa vê com eles, e o último episódio dessas (`User::veTudo/ultimoVistoPara`); o par vê sempre tudo. Aplica-se no perfil do amigo e na lista de Amigos.
- Início: o botão passa a "Continuar · episódio N" (seguinte ao mais avançado) quando já começaste e falta ver.
- Avisos de amizade (`Notificador::amigos`, preferências `amigo_push/amigo_email`): pedido recebido e pedido aceite; `Amizade::pedir` devolve `pedido` ou `amigos`.

**Cores à escolha**
- `users.paleta` (índice em `User::PALETAS`, 6 paletas); `paleta_atual()` põe `data-paleta` no `<html>` (sem piscar) e o `app.css` redefine `--tu/--par/--tu-txt/--par-txt/--orbe-*` por paleta, nos dois temas. Perfil → "Cores" com pré-visualização imediata (`#form-paleta` em `app.js`). Só muda para quem escolhe.

**Página da série em ecrãs baixos**
- No browser (com a barra de endereço) os cartões de episódio ficavam cortados por baixo do mapa. Agora o painel "Episódio N" sai a partir de 820px de altura (900px com 2+ companheiros, classe `com-N` no body) e o cartão nunca é maior do que a pista (`height: min(236px, 100%)`).

**Ecrã de entrar com apresentação**
- Por baixo do login: carrossel com 5 capturas reais (`public/img/apresentacao/*.jpg`, dados de teste, sem capas) e vantagens; campo "Tenho um convite" que pede o link do convite (aceita também só o código) (`AuthController::registo` apanha os 32 caracteres). O link "Criar conta" só aparece se o registo livre ainda estiver aberto.

**Backoffice (admin)**
- `users.admin` e `users.ultimo_acesso` (atualizado no máximo de 5 em 5 min em `exigirLogin`). O `migrate.php` marca como admin a conta mais antiga se ainda não houver nenhum; ninguém se promove na app.
- `?c=admin` (só admins; as outras contas vão para o Início): números (contas, novas, ativas 1/7/30 dias, séries, vistos, comentários, amizades, push), séries mais vistas, lista de contas com pesquisa, criar, editar (nome, utilizador, repor palavra-passe) e apagar (nunca admins). Link no Perfil.

**Apagar conta**
- Perfil → "Apagar conta": pede a palavra-passe e apaga o utilizador (`User::apagarConta`); o resto vai por `ON DELETE CASCADE` e o `par_id` de quem o tinha como par é limpo. Termina a sessão.

**Séries com amigos** (várias pessoas por série)
- Cada série pode ser vista com VÁRIAS pessoas (o par e amigos ao mesmo tempo); cada ligação é entre duas pessoas e vive na tabela `series_juntos` (duas linhas por ligação; `bibliotecas.com_id` ficou como legado e é migrado, marcador `juntos_migrado`). O Vs, os episódios, os comentários, as estatísticas e as notificações mostram só quem vê a série contigo.
- Convites "Quero ver contigo" passam a ser da tabela `convites_serie` (de → para). "Ver com…" (série aberta) e "Só para mim / Ver com…" (pesquisa) escolhem a pessoa; aceitar liga as bibliotecas (e mantém o progresso de quem já tinha a série).
- Fila "está a ver" do par e perfil de um amigo: tocar numa série abre uma folha com "Adicionar só para mim" ou "Ver com …" (aviso ao outro; pode ver a mesma série com várias pessoas).
- "Deixar de ver juntos" separa (cada um fica com o seu progresso); terminar a amizade também separa.
- Comentários: só os teus e os do companheiro da série (antes eram de qualquer conta).
- O `migrate.php` liga as séries que o casal já tinha as duas e converte os convites antigos (marcador `com_id_migrado` em `config_app`).

**Quero ver contigo**
- Convites recebidos ("Bora ver" / "Agora não") e enviados ("à espera de…" / "Cancelar").

**O que há de novo** (popup)
- Ao abrir o Início, cada um vê as novidades que ainda não viu; ao fechar, ficam vistas até à próxima.
- A lista está em `database/novidades.json` (`users.novidades_vistas` guarda a última vista). Contas novas começam sem nada por ver.
- **A cada atualização da app, acrescentar uma entrada nova no fim desse ficheiro.**

**Comentários**
- Cada episódio tem os seus comentários. Os dois veem tudo e cada um apaga os seus.

**Perfil**
- Foto (tira-se ou escolhe-se; é recortada e reduzida).
- Nome, nome de utilizador e palavra-passe editáveis.
- Terminar sessão.

**Notificações**
- O par recebe uma notificação quando marcas episódios, comentas, adicionas ou propões uma série (com a capa) e quando aceitas uma proposta.
- No perfil, cada um escolhe que tipos quer receber e por onde: telemóvel (Web Push), email, ou os dois.
- Há um botão para testar.

**Estatísticas** (o ecrã mais recente)
- Cartões tu vs Andreia com episódios, horas (duração do MyAnimeList, ou 23 min nas do Naruto) e fillers vistos.
- Os separadores deslizam quando há muitas séries.
- Ritmo: episódios por semana nas últimas 6 semanas e a previsão de quando acabas a série.
- Arcos:
  - os canónicos estão em `database/arcos.json`;
  - os intervalos entre eles são preenchidos sozinhos, como "Filler" ou "Episódios avulsos";
  - cada arco tem duas barras e um selo: ✓ (acabaram os dois) ou ½ (acabou um).
  - O Boruto fica sem arcos, por falta de dados fiáveis.
- Curiosidades: comentários trocados e máximo de episódios marcados num dia.

**Visual**
- Vidro (glassmorphism), letra pequena e arredondada (M PLUS Rounded 1c).
- Sálvia para ti (`#B9D3B0`), alperce para a Andreia (`#F5C89A`) e uma cor de destaque por série (as novas recebem uma de 8 cores pastel).
- Tema claro/escuro com botão, guardado no telemóvel.
- Logótipo com dois ecrãs empilhados.

**App instalável (PWA)**
- Instala-se no Android, com atalhos por série no ícone e uma página offline.
- O ecrã de arranque mostra só o logótipo sobre fundo claro, sem quadrado. É a correção de hoje e ainda não foi confirmada no telemóvel.

### Dados dos episódios

- **Fillers:** vêm de `../naruto-fillers/data/fillers.json`, o projeto irmão no portfólio.
- **Títulos dos 1013 episódios:** estão em `database/episodios.json`. São gerados por `database/titulos.py`, que o workflow "Títulos Anime a Dois" corre no GitHub.
- **Arcos:** estão em `database/arcos.json`.
- **Séries novas:** tudo vem do Jikan (`jikan_url` no config), pedido pelo browser. Colunas novas em bases de dados antigas são acrescentadas pelo `migrate.php`.

### Deploy

*(Substituído a 19 de novembro por `deploy/atualizar.sh`, ver mais abaixo.)* O workflow `.github/workflows/anime-a-dois.yml` corria em cada push para `feat/anime-a-dois` ou `main` que mexa na pasta da app. Faz isto:

1. `composer install`;
2. gera o `config.php` a partir do secret `AD_PASSWORD` (a palavra-passe nunca passa pelo chat nem pelo código);
3. envia a app por SSH (`rsync --delete`);
4. corre `migrate.php` e `seed.php` no servidor.

### Histórico (commits do Anime a Dois)

| Data | Commit |
|---|---|
| 03/10 | Base de dados, seed e login/registo |
| 03/10 | Deploy automático para o alwaysdata |
| 03/10 | Visual em vidro, página da série e dashboard |
| 03/10 | App instalável (PWA) |
| 03/10 | Marcar sem recarregar e seleção múltipla |
| 03/10 | Página da série cabe sempre no ecrã |
| 03/10 | Logótipo novo (dois ecrãs empilhados) |
| 03/10 | Botão "Instalar app" no login e no registo |
| 03/10 | Botão da série acima da barra do Android |
| 03/10 | Cartões compactos, página da série sem scroll |
| 03/10 | Episódios vistos com destaque próprio |
| 03/10 | Perfil com foto e nome de utilizador editável |
| 03/10 | Cartões do início clicáveis e convite ao par |
| 03/10 | "Quem viu" com avatares |
| 03/10 | Títulos de todos os episódios e "filler" bem visível |
| 03/10 | Comentários por episódio |
| 04/10 | Mapa da série com barras sempre iguais |
| 04/10 | Notificações ao par (telemóvel e email) |
| 04/10 | Ecrã de Estatísticas |
| 04/10 | Ícone e ecrã de arranque sem quadrado |
| 04/10 | Cartão do Anime a Dois no portfólio e este changelog |
| 04/10 | Biblioteca, adicionar série pelo MyAnimeList e "Quero ver contigo" |
| 04/10 | Jikan chamado pelo telemóvel (o alwaysdata não chega lá): pesquisa rápida e sem erro |
| 04/10 | Popup "O que há de novo" |
| 04/10 | AniList + Kitsu no lugar do Jikan (em baixo); fillers chegam quando o Jikan voltar |
| 04/10 | Bibliotecas individuais, séries conjuntas por convite |
| 04/10 | Perfil do par, adicionar séries da fila do par, botão de atualizações |
| 04/10 | Amigos: link de convite, pedidos, perfil do amigo, `par_id` |
| 04/10 | Séries com amigos: várias pessoas por série (`series_juntos`), convites por pessoa, comentários isolados |

---

## 3. API REST + app Flutter (6 de outubro)

Sugestão do professor: expor os dados por uma API e fazer uma app nativa que a usa.

### Incidente (6/10, à noite) e regra nova

- A API foi feita a partir do `main`, que estava parado em 04/10 de manhã; o site novo (amigos, bibliotecas,
  backoffice, paletas…) estava só no `feat/anime-a-dois`. O merge da API fez deploy da versão antiga por cima.
- Reposto no mesmo dia: o `feat/anime-a-dois` foi juntado ao `main` (nos conflitos ficou a versão do site novo).
  Os dados não foram tocados (o deploy só cria tabelas/colunas que faltam).
- **Regra:** o deploy do site passou a correr **só a partir do `main`**. Trabalho novo sai de um ramo criado a partir do `main` e volta para o `main`.

### API v2 (`public/api.php`, documentada em `docs/API.md`)

- JSON por cima dos mesmos Models do site, com as mesmas regras: biblioteca por pessoa, companheiros por série,
  convites "Quero ver contigo", amigos (link de convite e pedidos), perfil de amigo com a privacidade "só juntos",
  comentários só entre quem vê a série junto, paletas, apagar conta.
- Login com **token** (tabela `tokens`, só o sha256; 90 dias sem uso). Controllers em `app/api/`.
- Fica de fora (só no site): backoffice, popup de novidades e a sincronização de fillers/episódios novos.

### App Flutter (`projetos/anime-a-dois-flutter`)

- Ecrãs equivalentes ao site: entrar/criar conta (com link de convite), Início (biblioteca em capas, Vs, estado,
  ver com…, convites, fila do par), adicionar série (AniList + Jikan/Kitsu pelo telemóvel), série com vários
  companheiros, comentários, estatísticas, amigos, perfil de amigo e perfil (6 paletas, privacidade, apagar conta).
- Compilada no GitHub Actions (workflow **APK Anime a Dois**, release, só arm64) e publicada na release `anime-a-dois-apk`.
- Ainda sem notificações nativas (precisaria de Firebase): os avisos chegam pela app do site e por email.

### Novidades da app (8 de outubro, versão 1.2.0)

- **Barra de navegação** em baixo: Início · Biblioteca · **+** · Amigos · Perfil (ecrã Biblioteca novo, em grelha por estado).
- **Retrospetiva** mensal e anual em stories: episódios e horas, série do período, mês a mês (ano), melhor dia,
  hora preferida, sequência de dias, tu vs par, extras e um cartão final que se partilha como imagem.
  Cartão no Início (o mês atual; o anterior nos primeiros 7 dias; o ano a partir de 20 de dezembro) e lista no Perfil.
- **Medalhas** (21, em 5 grupos), com progresso e animação de desbloqueio; aviso no Início quando há uma nova.
- **Menu radial** no cartão do episódio (toque longo e arrastar): marcar, comentários, marcar até aqui, partilhar, selecionar vários.
- API: `/resumos` e `/medalhas` (Models `Resumo` e `Conquistas`). Por agora só na app; o site ainda não as mostra.

### Perfil de outra pessoa (17 de outubro, versão 1.4.0)

- **Números** no perfil do par/amigo: episódios, horas, séries e acabadas, mais um bloco "Tu e …" com os episódios
  vistos pelos dois e as séries que vêem juntos. Com "só juntos", os números dele contam só as séries que vê contigo.
- **Medalhas em destaque** (as 3 melhores obtidas) e "Ver todas" numa folha por grupo. Com "só juntos" ficam privadas.
- **Biblioteca arrumada** por estado (A ver · Em pausa · Acabado), com a tua barra por baixo da dele nas séries que
  também tens, e o "Só para mim" passou para um menu ⋯.
- API: `/pessoas/{id}` passa a devolver `numeros`, `medalhas` e `teuPct` em cada série. Só na app; o site fica igual.

### Medalhas novas (17 de outubro, versão 1.5.0)

- **57 medalhas** (eram 21) em 6 grupos: Episódios (até 3000), Tempo (até 1000 h), Ritmo, Séries, Juntos e Especiais
  (1 de janeiro, 24 de dezembro, fim de semana, dia de anos da conta, explorador). Os ids antigos mantêm-se.
- Cada medalha tem `nivel` (bronze/prata/ouro). Na app: emblema metálico do nível, as de ouro com brilho;
  as que faltam com cadeado e progresso. Muitas novas de uma vez → só as 3 melhores têm animação.

### Dia dos registos no perfil (19 de outubro, versão 1.5.1)

- No perfil do par/amigo, cada série mostra por baixo de cada barra o último episódio e o dia: "Ep. 14 · ontem, 22:10".
- API: cada item da `biblioteca` do `/pessoas/{id}` traz `ultimo` e `teuUltimo` (`{ numero, vistoEm }`), lidos de `vistos.visto_em` (Model `Serie::ultimoDe`).
- App: `LinhaPct` ganhou `detalhe`; `diaDoRegisto()` formata hoje/ontem/dia da semana/data.

### Perfil próprio com dados (19 de outubro, versão 1.6.0)

- O separador Perfil usa o mesmo ecrã do perfil do par/amigo (`EcraPessoa.proprio()`): último episódio, números, medalhas, retrospetiva e a tua biblioteca com "Ep. 14 · ontem, 22:10".
- As definições (o antigo `EcraPerfil`, agora com o título "Definições") abrem na ⚙️ do canto.
- API: `GET /pessoas/eu` devolve o teu perfil no mesmo formato (`proprio: true`, sem `teuPct`/`teuUltimo`).
- Voltar (Android) num separador que não é o Início volta ao Início, em vez de fechar a app (`PopScope` no `EcraPrincipal`).

### Atualização automática (19 de outubro, versão 1.6.1)

- Mixin `AutoAtualizar` (`lib/estado/auto_atualizar.dart`): enquanto o ecrã está à vista, volta a pedir os dados de 15 em 15 s e ao voltar do fundo. Só com a app em primeiro plano, ecrã no topo, separador aberto e sem ações a meio; falhas ficam caladas.
- Usado no Início, na Série (mantém o cartão ao centro), nos Comentários e no perfil do par/amigo. Sem mudanças no servidor.
- Nas novidades da app aparece só "Melhorias de desempenho": o Gustavo não quer detalhes técnicos nas notas para o utilizador.

### Sininho (19 de outubro, versão 1.7.0)

- API: `GET /notificacoes` (`NotificacoesApi`) — últimos 30 dias, calculado dos dados existentes (sem tabela): episódios e comentários de quem vê a série contigo (marcações com menos de 3 h de intervalo juntam-se: "viu os episódios 12 a 14"), convites de série e pedidos de amizade por responder. Mesmas regras do `Notificador`.
- App: 🔔 no topo do Início com bolinha de não vistas (`Sino.naoVistas`); `EcraNotificacoes` com as novas destacadas; tocar leva à série no episódio, ao Início (convites) ou a Amigos. O "já vi" fica no telemóvel (`shared_preferences`, por conta). Atualiza com a atualização automática.
- `EcraPrincipal` ouve `separadorAtual` para outros ecrãs poderem pedir um separador.
- Só com a app aberta; notificações com a app fechada (Firebase) ficam para depois e podem usar a mesma lista.

### Filtros do sininho (19 de outubro, versão 1.7.1)

- `/notificacoes` passa a trazer os episódios do par, dos amigos e de quem vê séries contigo (com "só juntos", só as séries em comum), cada um com `juntos` e `relacao` (`par`/`amigo`).
- App: ícone de filtro no ecrã do 🔔 (`FiltrosSino`, no telemóvel): séries juntos ✓, outras do par ✓, outras dos amigos ✗, comentários ✓, convites e pedidos ✓. A bolinha conta só o que está ligado. Tocar num episódio de uma série que não vês com a pessoa abre o perfil dela.

### "Uau" (19 de outubro, versão 1.8.0)

- `lib/widgets/efeitos.dart`: `ViraCartao` (o cartão do episódio vira ao marcar), `explosao()` (partículas na cor da série), `coracao()` (❤️ quando os companheiros já viram), `NumeroAContar`, `PistaCorrida` (foto a correr na barra, ⚡ em quem vai à frente), `Cascata`/`emCascata` (entrada um a um), `Confettis`.
- Série: vibração + partículas + ❤️ ao marcar; capa pequena no topo que "voa" da lista (`Capa(voa: true)` → Hero `capa-<slug>`; `EcraSerie(serie:)` para a capa aparecer logo).
- Ao marcar o último episódio que faltava: `EcraCelebracao` (confettis, cartão 9:16 com capa, fotos de quem acabou e números a contar, partilha como PNG). Uma vez por pessoa e série (`celebrou_<user>_<slug>` no telemóvel).
- Início: placar em corrida; blocos em cascata. Perfil: números a contar. Biblioteca e 🔔: cascata.
- `Carregando` passou de rodinha a esqueleto a brilhar.
- Modelo `Serie` ganhou `minutosEp` (para as horas da celebração; sem valor, 24 min).

### Capas do Início abrem a série (19 de outubro, versão 1.8.1)

- Tocar numa capa da tua biblioteca no Início escolhe-a no placar e abre a série (antes só a escolhia; na já escolhida não fazia nada).
- O cartão "Andreia viu…" de uma série que não tens abre o perfil dela (antes não fazia nada).

### Site ao nível da app (19 de outubro)

- **Modelos partilhados**: `Notificacoes` (a lógica do 🔔, antes só na `NotificacoesApi`) e `Perfil` (`numeros()` e `medalhas()`, antes privados na `AmigosApi`). A API passou a usá-los.
- **🔔 no site**: botão no topo do Início com o número por ver; página `notificacoes` com a lista e os filtros (folha "O que mostrar"). O "já vi" e os filtros ficam em cookies HttpOnly por conta (`sino_visto_<id>`, `sino_filtros_<id>`).
- **Perfil**: `perfil/pessoa` serve também o teu (o avatar do Início leva lá; a ⚙️ abre as definições, agora "Definições"); números a contar, "Tu e …", 3 medalhas, atalho da retrospetiva, biblioteca por estado com o último episódio e o dia (`dia_do_registo()`), tua barra por baixo da dele, "Ver com …".
- **Medalhas**: `perfil/medalhas` (tuas ou de quem mostra tudo), por grupo, emblemas bronze/prata/ouro com brilho no ouro e cadeado nas que faltam; toque abre o detalhe.
- **Retrospetivas**: `retrospetiva` (lista) e `retrospetiva/ver` (stories com barrinhas, toque/teclas, pausa ao manter; cartão final partilhado como PNG desenhado num canvas).
- **"Uau"**: corrida no placar com ⚡, cartões que viram + partículas + ❤️ ao marcar, celebração ao acabar uma série (o `serie/marcar` devolve `acabou` e `comigo`), entradas em cascata, capas que voam (View Transitions) e capa no topo da série. Tudo respeita "reduzir movimento".
- Capas da fila do Início e o cartão do par passam a abrir a série / o perfil (como na app 1.8.1). Service worker v9.

### 🔔 com amizades novas (19 de outubro, só servidor)

- `Notificacoes::amizades()`: as amizades dos últimos 30 dias aparecem como "X e tu são agora amigos" (tipo `amigo`: mesmo filtro e destino dos pedidos). Antes, ao aceitar um pedido ele saía do sininho sem deixar rasto. O par não conta. Serve à app e ao site sem atualizar a app.

### Hora certa nos registos automáticos (19 de outubro)

- A MariaDB do alojamento está no fuso de Paris: as colunas com `DEFAULT CURRENT_TIMESTAMP` (amizades, pedidos, convites) ficavam 1 h à frente. `Database::boot()` passa a ligar com `timezone` = fuso do PHP (Europe/Lisbon). Vistos e comentários já eram gravados pelo PHP e estavam certos. As linhas antigas criadas pela BD continuam 1 h à frente.

### Segurança (15 de novembro, servidor + app 1.11.1)

Auditoria ao código seguindo o checklist das regras de construção (OWASP). Corrigido:

- **Limite de tentativas de login** (`Limite`, tabela `limites`): 5 falhas por utilizador ou 20 por IP em 15 min bloqueiam 15 min, no site e na API (429). As falhas ficam no log.
- **Séries:** só quem tem a série na biblioteca a pode atualizar (antes qualquer conta mexia em qualquer série). Ao criar ou atualizar, o servidor confirma nome, capa, total e emissão no AniList (`DadosAnime::confirmar`); episódios além do total confirmado ficam de fora. Se o AniList não responder, ficam os dados do browser.
- **Juntar a uma série de um amigo** passa a enviar-lhe um convite (só veem juntos quando ele aceitar; se ele já te tinha convidado, é como aceitar). Com o par continua direto. Antes um amigo tornava-se companheiro sem autorização e via comentários e progresso, furando o "só o que vemos juntos".
- **Cabeçalhos de segurança** em todas as respostas (`cabecalhos_seguranca()`): CSP, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy, HSTS (por HTTPS), sem X-Powered-By. `display_errors` desligado também no site.
- **Mudar a palavra-passe no site** termina também as sessões da app Android; repor a palavra-passe no backoffice termina todas as sessões dessa conta.
- **Push:** só endpoints dos serviços de push dos browsers (FCM, Mozilla, Windows, Apple). **Testar notificação:** no máximo 5 por hora.
- **Fotos:** imagens com mais de 8000 px de lado ou 40 MP são recusadas antes de abrir (evita esgotar a memória).
- **API:** a raiz (`/api.php`) já não lista as rotas. **Registo por convite** numa transação (sem contas soltas).
- **Testes:** `tests/seguranca_test.php` + workflow `anime-a-dois-testes.yml` (MariaDB + servidor do PHP) em cada push e PR.

Por fazer (precisa do painel do alwaysdata): utilizador da base de dados só para a app e ativar "forçar HTTPS" no site. A chave SSH deixou de ser precisa (ver "Deploy pelo servidor").

### Cópias semanais da base de dados (19 de novembro)

- O alwaysdata só guarda 4 dias de backups. O `deploy/atualizar.sh` passa a guardar também uma cópia por semana (`mysqldump` + gzip) em `~/backups-anime-a-dois/`, durante 3 meses, só legível pela conta.
- As credenciais vêm do `config.php` para um ficheiro temporário (nunca na linha de comandos). Se a cópia falhar fica no log e a atualização do site segue na mesma.

### Terminar sessão no topo do Perfil (19 de novembro)

- Botão ao lado da ⚙️ no teu perfil (site e app 1.11.2), com confirmação; saiu do fundo das definições.

### Segurança para o lançamento (19 de novembro)

- **2FA no backoffice:** código TOTP (Google/Microsoft Authenticator) antes de entrar no admin, pedido outra vez após 30 min sem uso. Na primeira vez mostra a chave para pôr na app. O mesmo código não serve duas vezes e 5 erros em 15 min bloqueiam. Recuperação no SSH: `php database/repor-2fa.php <utilizador>`. Colunas novas `users.totp_segredo` e `users.totp_passo` (nunca saem no JSON).
- **Sessão:** termina após 2 h sem pedidos ou 12 h desde o início (`sessao_expirada` em helpers.php). Com "manter sessão iniciada" volta logo pelo cookie; o 2FA não.
- **Anti-bots:** campo isco escondido no login e no registo; o registo também recusa envios em menos de 3 s.
- **CORS:** a API deixa de enviar `Access-Control-Allow-Origin: *`.
- **`composer audit`** no workflow de testes: dependências com falhas conhecidas chumbam os testes (e o servidor não publica).
- **Letra alojada no site** (`public/fonts/`, licença OFL): sem Google Fonts, CSP só `'self'` para estilos e fontes; service worker v10.

### Deploy pelo servidor (19 de novembro)

- O workflow de deploy (`.github/workflows/anime-a-dois.yml`) e o secret `AD_PASSWORD` saem: o GitHub deixa de ter acesso ao alwaysdata.
- No lugar, `deploy/atualizar.sh` corre no alwaysdata como tarefa agendada (5 em 5 min): vai buscar o `main` ao GitHub, só publica commits com os testes a passar, copia a app sem tocar no `config.php` e corre `composer install` + migrate + seed.
- O `config/config.php` passa a existir só no servidor, com um utilizador da base de dados próprio da app.
- `__pycache__/` no `.gitignore` (tinha ido um `.pyc` para o repo).

### Pré-visualização do link (15 de novembro, só servidor)

- `layout/header.php` passa a ter meta description e Open Graph/Twitter. Assim o link mostra título, descrição e imagem no LinkedIn (Featured), no WhatsApp, etc. Antes o LinkedIn não conseguia gerar a pré-visualização e não deixava guardar.
- Imagem nova `public/img/og-image.png` (1200×627), feita com a captura do ecrã inicial. Os URLs são absolutos (`url_absoluto()`).

### Processo de lançamento (17 de outubro)

- A 1.4.0 não abria: o R8 apagava métodos do `shared_preferences` (chamado do Dart por JNI). Regras do R8 no workflow
  e um passo **"Verificar o APK"** que chumba a publicação se faltar alguma classe/método chamado por JNI.
- Flutter fixo (3.47.7) e `pubspec.lock` no Git (`--enforce-lockfile`).
- Ramos que não são o `main` publicam um **APK de teste** (`/app-teste`); só o `main` publica para todos.

---

## Incidente de segurança do alwaysdata (18 de dezembro de 2026)

O alwaysdata foi invadido a 15–16/12/2026: o atacante teve acesso a tudo o que estava alojado e levou passwords, chaves e tokens que encontrou nos ficheiros. O repo nunca teve segredos (o `config.php` está no `.gitignore` desde o início), mas o servidor tinha.

- **Feito pelo deploy** (`migrate.php`, uma vez só, marcador `incidente_2026_12` em `config_app`): 2FA do backoffice reposto em todas as contas, chaves VAPID novas, subscrições do site apagadas, sessões da app Android e do "manter sessão iniciada" terminadas.
- **À mão:** chave nova da conta de serviço do Firebase (`~/firebase-conta.json`), password nova do MySQL (`config/config.php`), password e 2FA da conta alwaysdata, e reinstalação limpa (`rm -rf ~/repo-portfolio ~/.anime-a-dois-deploy` e correr o `atualizar.sh`).
- Depois: voltar a configurar o 2FA do backoffice; quem usava notificações no site volta a ligá-las no perfil.
- **Modo de manutenção ligado** (`config/manutencao.php`, `'ativa' => true`): o site mostra `manutencao.html` (503), a API responde 503 com a mensagem (a app Android mostra-a) e o Fcm não lê a chave do Firebase. Os testes do GitHub desligam-no só na cópia deles. **Para voltar ao normal:** depois de trocar as três passwords/chaves, pôr `'ativa' => false` e fazer commit no `main`.

---

## 4. O que falta

- Confirmar no telemóvel o arranque sem quadrado. Para ver já, desinstala e volta a instalar a app.
- Confirmar no telemóvel a entrega real das notificações. Só foi testada com um servidor falso, e o email depende do `mail()` do alwaysdata.
- Novas ideias que ainda tens para a app.
