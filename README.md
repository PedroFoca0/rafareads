# Rafa Reads — site editável 📚

Site do perfil literário **@rafa.readss** (Rafaela Rangel): bio, números do perfil,
gêneros, links, estante, ordem de leitura de ACOTAR, resenhas, wishlist, meta de
leitura, parcerias e quiz de indicação.

A página é pública para qualquer visitante. Para editar, a Rafaela toca em
**Editar**, entra com e-mail e senha (Supabase Auth) e salva — o conteúdo gravado
no Supabase passa a aparecer para todo mundo. Não há cadastro público no site.

Tecnologia: HTML + CSS + JS puro (sem build), GitHub Pages para hospedar e
Supabase (banco + login) para salvar as edições.

## Passo a passo para colocar no ar

### 1. Criar o repositório no GitHub
- Crie um repositório **público** novo (sugestão de nome: `RafaReads`).
- Suba todos os arquivos desta pasta para a branch `main`
  (`index.html`, `styles.css`, `app.js`, `config.js`, `supabase/`, `tests/`, `README.md`).

### 2. Criar o projeto no Supabase
- Em [supabase.com](https://supabase.com), crie um projeto novo.
- Região: **South America (São Paulo)**.
- A senha do banco de dados é só do painel do Supabase: guarde com você,
  ela **não** vai em nenhum arquivo do site.

### 3. Criar a tabela
- No projeto, abra **SQL Editor**, cole o conteúdo de `supabase/schema.sql` e rode.
- Isso cria a tabela `site_content` com leitura pública e escrita só para quem
  está logado. Pode rodar de novo sem problema (é idempotente).

### 4. Criar o usuário da Rafaela e fechar o cadastro
- **Authentication > Providers > Email**: **desligue** "Allow new users to sign up".
  ⚠️ Isso é obrigatório: com o cadastro aberto, qualquer pessoa criaria uma conta
  e conseguiria editar o site.
- **Authentication > Users > Add user**: crie o usuário dela com o e-mail que ela
  vai usar para entrar.
- **A senha ela define direto no Supabase** (ou você cria e ela troca depois) —
  nunca pelo chat, e a senha não vai em nenhum arquivo.

### 5. Ligar o site ao Supabase
- No Supabase, em **Settings > API**, copie a **Project URL** e a **anon public key**.
- Cole as duas em `config.js`, substituindo os `COLE_AQUI_...`.
- Nunca coloque no código a `service_role` key nem qualquer senha.
  A anon key pode ficar pública: quem protege a escrita é o login + as regras
  (RLS) criadas pelo `schema.sql`.

### 6. Ativar o GitHub Pages
- No repositório: **Settings > Pages**.
- Source: **Deploy from a branch** → branch `main`, pasta `/ (root)`. Salve.
- Em 1–2 minutos o site abre no endereço do Pages
  (algo como `https://SEU-USUARIO.github.io/RafaReads/`).

### 7. Conferir
- Abra o site: ele já aparece completo com o conteúdo padrão.
- Toque em **Editar**, entre com o usuário dela, mude alguma coisa
  (ex.: a meta de leitura) e salve. Recarregue a página sem estar logado:
  a alteração tem que continuar lá.

> Enquanto o `config.js` estiver com os placeholders `COLE_AQUI_...`, o site abre
> normalmente com o conteúdo padrão, mas o botão **Editar** avisa que falta ligar
> o Supabase — ele não finge que salvou.

## Como ela edita no dia a dia

1. Abre o site e toca em **Editar** (canto superior).
2. Entra com e-mail e senha.
3. Edita o que quiser: perfil e números, links, meta de leitura, estante/livros
   (adicionar/remover, nota, selo, comentário), resenhas, wishlist e o texto/e-mail
   de parcerias.
4. Toca em **Salvar alterações**. Pronto: já está valendo para qualquer visitante.
5. **Sair** encerra a sessão no aparelho.
6. Depois do primeiro login, ela pode trocar a senha na seção **Trocar minha senha** da área de edição (mínimo de 8 caracteres).

## Testes

```sh
node --check app.js && node --check config.js
node tests/run.js
```

Cobrem escape de HTML, validação de URL, cálculo da meta e a mescla do conteúdo
salvo com o padrão.
