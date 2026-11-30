# Plano: servir o site em www.praticlimp.com.br

Situação em 30/11/2026:

- O site é publicado pelo GitHub Pages em `https://ltmleo.github.io/praticlimp/`
  (workflow `.github/workflows/deploy-pages.yml`, `VITE_BASE_PATH=/praticlimp/`).
- O DNS de `praticlimp.com.br` está na Hostinger e é administrado por um terceiro.
  `www` é um CNAME para a CDN da Hostinger (`www.praticlimp.com.br.cdn.hstgr.net`),
  que responde 301 da raiz para o github.io. Outros caminhos dão 404, o que deixava
  a prévia do WhatsApp sem imagem.
- O build usa `VITE_SITE_URL=https://ltmleo.github.io/praticlimp/` para que
  `og:image`, canonical, sitemap e JSON-LD apontem para uma URL que responde.
- O site pessoal em `https://ltmleo.github.io/` não é afetado: o GitHub Pages
  escolhe o repositório pelo domínio pedido, não pelo caminho.

Destino: `https://www.praticlimp.com.br/` servido pelo GitHub Pages na raiz,
com o domínio sem www e `ltmleo.github.io/praticlimp/` redirecionando para ele.

## Ordem e janela de corte

| Etapa | Quem | Quando | Impacto |
|---|---|---|---|
| 1. Verificar o domínio na conta do GitHub (gera o TXT) | Você | Antes | Nenhum |
| 2. Criar o TXT de verificação e baixar o TTL para 300 | Terceiro | Antes | Nenhum |
| 3. Trocar os registros A e CNAME | Terceiro | **Horário combinado** | O site fica fora do ar até a etapa 4 |
| 4. Configurar o domínio no GitHub e publicar com base `/` | Você | Logo após a etapa 3 | Volta ao ar |
| 5. Ativar o Enforce HTTPS | Você | Após o certificado (até cerca de 1 h) | Nenhum |

**Não inverta as etapas 3 e 4.** Se o custom domain for configurado no GitHub
com o DNS antigo, o github.io passa a redirecionar para `www`, que redireciona
de volta para o github.io: um loop para todos os visitantes. Por outro lado, se a
etapa 3 acontecer muito antes da 4, o `www` responde 404 nesse intervalo.
Combine um horário e esteja disponível para fazer a etapa 4 logo em seguida.

## Etapa 1: verificar o domínio no GitHub

No GitHub, vá em foto do perfil → Settings → Pages → Add a domain e informe
`praticlimp.com.br`. O GitHub mostra um registro TXT
(`_github-pages-challenge-ltmleo.praticlimp.com.br`) e o valor dele. Copie o valor
para a mensagem abaixo. A verificação impede que outra conta do GitHub use o
domínio caso o Pages fique desconfigurado em algum momento.

## Mensagem para o responsável pelo domínio

> Olá! Tudo bem?
>
> Vou passar o site da Pratic Limp a ser servido direto pelo GitHub Pages, onde
> ele está hospedado. Hoje o domínio passa pela CDN da Hostinger e redireciona
> para outro endereço, o que atrapalha o Google e a prévia dos links no WhatsApp.
> Preciso de ajustes no DNS de `praticlimp.com.br` em dois momentos.
>
> **Agora (não afeta o site):**
> - Criar um registro TXT: nome `_github-pages-challenge-ltmleo`, valor
>   `<VALOR GERADO PELO GITHUB>`
> - Baixar o TTL dos registros de `@` e `www` para 300
>
> **No horário que combinarmos (me avise quando concluir):**
>
> 1. Remover
>    - O redirecionamento de `praticlimp.com.br` e `www.praticlimp.com.br`
>    - A CDN da Hostinger no domínio (hoje o `www` aponta para
>      `www.praticlimp.com.br.cdn.hstgr.net`)
>    - Os registros A e AAAA atuais de `@` (`147.79.120.153` e `77.37.76.68`)
> 2. Criar
>    - `www`: CNAME para `ltmleo.github.io`
>    - `@`: quatro registros A: `185.199.108.153`, `185.199.109.153`,
>      `185.199.110.153`, `185.199.111.153`
>    - Opcional, `@` com IPv6: quatro registros AAAA: `2606:50c0:8000::153`,
>      `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
> 3. Não mexer nos registros de e-mail (MX, SPF/TXT, DKIM), para o
>    `adm@praticlimp.com.br` continuar funcionando.
> 4. Se houver registro CAA, ele precisa permitir `letsencrypt.org`.
>
> O site pode ficar fora do ar por alguns minutos entre a sua troca e a minha
> configuração. Por isso é melhor fazer fora do horário comercial.
>
> Obrigado!

## Etapa 4: configurar o GitHub e publicar

1. Confirme que o DNS propagou:

   ```sh
   curl -s "https://dns.google/resolve?name=www.praticlimp.com.br&type=CNAME"   # ltmleo.github.io.
   curl -s "https://dns.google/resolve?name=praticlimp.com.br&type=A"           # 185.199.108-111.153
   ```

2. No repositório: Settings → Pages → Custom domain = `www.praticlimp.com.br` → Save.
   Com publicação por GitHub Actions, o arquivo `public/CNAME` não é necessário.
3. Em `.github/workflows/deploy-pages.yml`, no passo "Compilar o site estático":
   - troque `VITE_BASE_PATH: /praticlimp/` por `VITE_BASE_PATH: /`;
   - remova a linha `VITE_SITE_URL` e o comentário acima dela (o padrão é
     `https://www.praticlimp.com.br/`).
4. Faça commit e push em `main` e acompanhe o workflow até o deploy.

## Etapa 5: HTTPS e validação

1. Settings → Pages: quando o certificado aparecer como emitido, marque
   Enforce HTTPS.
2. Validação:

   ```sh
   curl -sI https://www.praticlimp.com.br/              # 200, server: GitHub.com
   curl -sI https://praticlimp.com.br/                  # 301 → https://www.praticlimp.com.br/
   curl -sI https://ltmleo.github.io/praticlimp/        # 301 → https://www.praticlimp.com.br/
   curl -sI https://www.praticlimp.com.br/og-image.jpg  # 200, image/jpeg
   curl -sI https://ltmleo.github.io/                   # 200, site pessoal intacto
   ```

3. Envie `https://www.praticlimp.com.br/?v=2` para você mesmo no WhatsApp para
   conferir a prévia. O parâmetro evita a prévia antiga em cache.
4. No Google Search Console, cadastre a propriedade do domínio e envie
   `https://www.praticlimp.com.br/sitemap.xml`.

## Reversão

1. Settings → Pages: remova o custom domain.
2. Reverta o commit do workflow (`VITE_BASE_PATH: /praticlimp/` e
   `VITE_SITE_URL: https://ltmleo.github.io/praticlimp/`) e publique.
3. Peça ao terceiro para restaurar o redirecionamento anterior na Hostinger.

## Depois: pré-produção

O build já aceita `VITE_SITE_URL` (URL do ambiente) e `VITE_NOINDEX=1`
(`noindex` e `robots.txt` com `Disallow: /`). As opções avaliadas foram:
subcaminho no mesmo Pages, repositório separado e previews na Cloudflare.
Ainda não há decisão.
