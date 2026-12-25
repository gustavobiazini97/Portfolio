# Alemão em 60 dias

Curso de alemão para falantes de português, do zero ao A2: 60 aulas, exercícios, testes, revisão de erros com repetição espaçada e treino de fala.

- **Abrir:** https://gustavobiazini97.github.io/Portfolio/projetos/alemao-60-dias/
- **Tecnologia:** HTML, CSS e JavaScript, sem servidor nem bibliotecas. O progresso fica no browser de cada pessoa (LocalStorage).
- **Fala:** funciona no Chrome, com a Web Speech API. A nota compara texto; não avalia a pronúncia.

## Alterar

O `index.html` é gerado. Edita os ficheiros em `fonte/` e corre, dentro dessa pasta:

```
node build.mjs
```

- `fonte/content/`: as aulas, por módulo.
- `fonte/src/`: código, estilos, verbos e tarefas de escrita.

Não mudes a ordem do vocabulário nem dos exercícios: o progresso guardado depende dela.

Tipo de letra Overpass, licença SIL OFL (`fonte/fontes/`).
