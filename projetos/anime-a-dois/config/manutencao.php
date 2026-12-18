<?php
// Modo de manutenção do site, da API e das notificações.
// Este ficheiro VAI para o Git (o deploy copia-o): para ligar/desligar, muda 'ativa' e faz commit no main.
//
// Ligado (true):
//   - o site mostra a página de manutenção (HTTP 503) e não abre sessões nem a base de dados;
//   - a API responde 503 com { ok: false, mensagem } — a app Android mostra a mensagem como erro;
//   - o Fcm não lê a chave do Firebase (~/firebase-conta.json), por isso não sai nenhuma notificação.
//
// Ligado a 18/12/2026 por causa do incidente de segurança do alwaysdata (ver CHANGELOG):
// desligar só depois de trocar a password do MySQL, a chave do Firebase e a password da conta alwaysdata.

return [
    'ativa'    => true,
    'mensagem' => 'O Anime a Dois está em manutenção por motivos de segurança. Voltamos em breve.',
];
