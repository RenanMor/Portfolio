# Portfolio · Renan Moraes

Portfolio profissional de **Renan Pereira Lima de Moraes**, conhecido como **Renan Moraes** — engenheiro de software em formação e estudante do último ano de Engenharia de Software na UTFPR.

A navegação é dividida em páginas HTML independentes. Cada rota simula um terminal: ao clicar, o comando aparece e é digitado lentamente; o console fica sozinho na tela por 2 segundos e, então, a nova página entra com uma animação de carregamento em etapas.

## ✦ Stack

- HTML semântico
- CSS moderno (custom properties, Grid, Flexbox, `clamp()`, responsividade e `prefers-reduced-motion`)
- JavaScript vanilla (navegação entre páginas, console digitado, carregamento progressivo, menu mobile, `IntersectionObserver` e copiar e-mail)
- SVG e CSS para os ícones e elementos gráficos
- Google Fonts com fallback local

## Como executar localmente

Como o projeto é estático, basta abrir `index.html` no navegador. Para testar com um servidor HTTP local — recomendado para reproduzir o ambiente de publicação — execute na raiz do projeto:

```bash
python -m http.server 8000
```

Depois, acesse <http://localhost:8000>.

## Publicar no GitHub Pages

1. Faça push deste repositório para o GitHub.
2. Abra **Settings → Pages**.
3. Em **Build and deployment**, selecione **Deploy from a branch**.
4. Escolha a branch `main` e a pasta `/ (root)`.
5. Clique em **Save** e aguarde a publicação.

A URL normalmente será:

```text
https://SEU_USUARIO.github.io/NOME_DO_REPOSITORIO/
```

Se o repositório for um site de usuário (`SEU_USUARIO.github.io`), a URL será `https://SEU_USUARIO.github.io/`.

## Personalização antes de publicar

O projeto contém somente placeholders intencionais para dados que não foram fornecidos:

- Em `index.html`, substitua `SEU_EMAIL_AQUI` pelo endereço de contato real em `mailto:` e no atributo `data-email` do botão de cópia.
- Atualize os links de projetos, GitHub e redes sociais quando eles estiverem definidos.
- Troque os projetos-conceito `Orbit` e `Pulse` pelos projetos reais, ajustando descrição, tecnologias e links.
- Atualize a descrição Open Graph no `<head>` se quiser uma imagem de compartilhamento específica.

## Estrutura

```text
.
├── index.html    # página inicial e rotas principais
├── sobre.html    # perfil, princípios e trajetória
├── stack.html    # toolkit e tecnologias
├── projetos.html # projetos selecionados
├── contato.html  # contato e próximos passos
├── styles.css    # identidade visual compartilhada
├── script.js     # console, transições e interações
└── README.md     # documentação
```

## Compatibilidade

A interface mantém fallback sem JavaScript para que os links e o conteúdo permaneçam acessíveis. Com JavaScript habilitado, o carregamento inicial e cada navegação exibem o console; a preferência `prefers-reduced-motion` reduz as animações de entrada.
