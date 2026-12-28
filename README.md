# Hobbies

Os filmes, séries, jogos e animes que eu vi, estou vendo ou quero ver, com a minha nota.

Site: https://m-gimenes.github.io/hobbies/

A lista fica em `dados.json`. Qualquer pessoa pode ver; só quem tem a chave consegue editar pelo site.

## Como editar

O site grava direto neste repositório, então ele precisa de uma chave do GitHub. Você cria a chave uma vez e cola em cada aparelho onde for editar.

1. No GitHub, abra **Settings → Developer settings → Personal access tokens → Fine-grained tokens** e clique em **Generate new token**.
2. Dê um nome (por exemplo, "site hobbies") e escolha a validade. Um ano é uma boa escolha.
3. Em **Repository access**, marque **Only select repositories** e escolha `hobbies`.
4. Em **Permissions → Repository permissions**, coloque **Contents** em **Read and write**.
5. Clique em **Generate token** e copie a chave, que começa com `github_pat_`.
6. No site, clique em **Entrar** no rodapé e cole a chave.

Guarde a chave num gerenciador de senhas, porque o GitHub só mostra ela uma vez. Ela fica salva só no navegador onde você colou. Pra tirar de um aparelho, clique em **Sair** no rodapé. Se a chave vencer ou vazar, apague ela no GitHub e crie outra.

## Rodar no computador

```
py -3 -m http.server 8123 --bind 127.0.0.1
```

Depois abra http://127.0.0.1:8123/.

Testes: `powershell -File testes/rodar.ps1`, ou abra http://127.0.0.1:8123/testes.html com o servidor rodando.
