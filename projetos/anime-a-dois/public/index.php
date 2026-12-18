<?php
// Ponto de entrada único (front controller). Todos os pedidos passam por aqui:
// index.php?c=<controller>&a=<ação>

// Modo de manutenção (config/manutencao.php): pára tudo antes da sessão e da base de dados.
// 503 + Retry-After dizem aos browsers e aos motores de busca que é temporário.
$manutencao = require __DIR__ . '/../config/manutencao.php';
if (!empty($manutencao['ativa'])) {
    http_response_code(503);
    header('Retry-After: 3600');
    header('Cache-Control: no-store');                  // quando voltar, ninguém fica preso nesta página
    header('X-Content-Type-Options: nosniff');
    header('Content-Type: text/html; charset=UTF-8');
    readfile(__DIR__ . '/manutencao.html');
    exit;
}

// Cookie de sessão: inacessível ao JavaScript e não enviado por outros sites.
// HTTPS direto ou atrás do proxy do alojamento (X-Forwarded-Proto) → cookie só por HTTPS
$https = !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => $https,
]);
session_start();

require __DIR__ . '/../app/bootstrap.php';

// Erros do PHP nunca aparecem na página em produção (ficam só no log do servidor)
ini_set('display_errors', '0');
ini_set('log_errors', '1');

// CSP, nosniff, sem iframes, HSTS... (ver cabecalhos_seguranca em app/core/helpers.php)
cabecalhos_seguranca();

// Sessão parada há mais de 2 h, ou com mais de 12 h: começa do zero (ver sessao_expirada em helpers.php)
if (sessao_expirada($_SESSION, time())) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION['_inicio'] ??= time();
$_SESSION['_ultimo'] = time();

// Sessão expirada mas com "manter sessão iniciada": reabre-a pelo cookie
SessaoLonga::restaurar();

// Token CSRF da sessão, criado uma vez e usado em todos os formulários
$_SESSION['_csrf'] ??= bin2hex(random_bytes(32));

// Rotas permitidas: controller => [ações]. O que não estiver aqui dá 404.
$rotas = [
    'auth'  => ['login', 'entrar', 'registo', 'registar', 'sair'],
    'home'  => ['index', 'novidadesVistas'],
    'estatisticas' => ['index'],
    'notificacoes' => ['index', 'filtrar'],
    'retrospetiva' => ['index', 'ver'],
    'amigos' => ['index', 'criarConvite', 'pedir', 'aceitar', 'recusar', 'remover'],
    'serie' => ['ver', 'marcar', 'comentarios', 'comentar', 'apagarComentario'],
    'biblioteca' => ['adicionar', 'atualizar', 'estado', 'convidar', 'juntar', 'aceitar', 'recusar', 'separar', 'remover'],
    'admin' => ['index', 'codigo', 'confirmarCodigo', 'novo', 'criar', 'editar', 'guardar', 'apagar'],
    'perfil' => ['index', 'pessoa', 'medalhas', 'foto', 'enviarFoto', 'removerFoto', 'guardarNome', 'guardarPassword', 'guardarPaleta', 'guardarPrivacidade', 'apagarConta',
                 'guardarNotificacoes', 'subscrever', 'desubscrever', 'testarNotificacao'],
];

// Por defeito: dashboard (que manda para o login se não houver sessão)
$c = $_GET['c'] ?? 'home';
$a = $_GET['a'] ?? 'index';

if (!isset($rotas[$c]) || !in_array($a, $rotas[$c], true)) {
    http_response_code(404);
    exit('Página não encontrada.');
}

// auth → AuthController, home → HomeController
$classe = ucfirst($c) . 'Controller';
(new $classe())->$a();
