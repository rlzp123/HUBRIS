# HUBRIS — Simulador de corretora

Simulador empresarial fictício sobre ambição, ousadia e o preço de ir longe demais. Você começa como corretor iniciante, conquista clientes, negocia ativos imaginários, contrata funcionários e expande a corretora.

> **Aviso:** todos os clientes, empresas, ativos, cotações, dinheiro e pontuações são fictícios. O jogo não acessa bolsas, não movimenta dinheiro real e não oferece recomendações financeiras.

## 1. Requisitos
- Node.js 20 ou superior (recomendado)
- npm
- VS Code ou editor semelhante
- Navegador atualizado

## 2. Instalação e execução
1. Extraia o ZIP.
2. Abra a pasta `hubris-simulator` no VS Code.
3. Abra o terminal nessa pasta e execute:

```bash
npm install
npm run dev
```

4. Abra o endereço informado pelo Vite (normalmente `http://localhost:5173`).

Para gerar e testar a versão de produção:

```bash
npm run build
npm run preview
```

## Identidade visual
Paleta e tipografia seguem a logo: papel `#F6F4F0`, vermelho `#D31F21`, tinta `#1D1D1B`, taupe `#A98D76`. Fontes: Instrument Serif (títulos) e Hanken Grotesk (texto). A logo fica em `public/hubris-logo.png` e as variáveis de cor estão no topo de `src/styles.css`.

## 3. Como o jogo funciona

### Escritório
É o painel inicial. Exibe patrimônio (saldo + valor de mercado das posições), comissões, clientes, reputação e um gráfico do ativo selecionado. O botão de prospecção abre Ligações; os atalhos levam ao Mercado e permitem encerrar o expediente.

### Mercado
Há seis empresas inventadas: ATLS, NOVA, VTRX, GLBX, AURE e MRDN. A cotação muda periodicamente por uma pequena variação aleatória. Selecione um ativo, informe a quantidade e compre ou venda. A compra desconta o caixa e cria/aumenta a posição; compras adicionais calculam preço médio ponderado. A venda credita o valor simulado e reduz a posição. O jogo impede comprar acima do saldo e vender mais ações do que possui.

### Ligações
A fila apresenta leads fictícios com nome, perfil, capital, confiança e dificuldade. Escolha uma estratégia e faça a ligação. A probabilidade de fechar considera confiança, dificuldade, reputação e estratégia. Uma venda bem-sucedida gera uma comissão virtual de 6% do valor negociado, aumenta XP, vendas e clientes. Uma ligação perdida reduz um pouco a reputação e a confiança daquele lead. A estratégia transparente recebe bônus.

### Clientes
Mostra os leads disponíveis e permite abrir a tela de ligações para tentar fechar negócio.

### Portfólio
Mostra as posições, quantidade, preço médio, valor atual e resultado não realizado (valor atual menos custo de aquisição).

### Funcionários
Contratar custa 2.500 unidades virtuais. Cada profissional tem função, habilidade e salário. A equipe gera receita diária simulada com base na habilidade; os salários são pagos quando o dia avança.

### Corretora
Exibe o escritório atual, nível da carreira, XP, reputação, vendas acumuladas e valor estimado da empresa. Expandir custa 8.000 multiplicado pelo próximo nível. Cada 150 XP promove o jogador, até cinco níveis.

### Ranking
Ranking demonstrativo no próprio navegador: o jogador é comparado com personagens fictícios. Não é multiplayer nem ranking online.

### Configurações
O progresso é salvo automaticamente no `localStorage` do navegador. É possível exportar uma cópia JSON ou reiniciar a carreira.

## 4. Avançar o dia
O botão de encerrar expediente avança o calendário simulado, desconta salários e despesas do escritório, adiciona a receita diária da equipe e gera novos leads. Se o caixa ficar negativo, o jogo continua, mas será necessário recuperar receitas para voltar a expandir.

## 5. Salvamento
O save usa a chave `hubris-save` (saves antigos em `ws-save` são lidos automaticamente) no `localStorage`. Ele fica no mesmo navegador e dispositivo. Limpar dados do navegador pode apagar o progresso. Use Configurações → Exportar para guardar uma cópia JSON.

## 6. Supabase: preparação, não integração ativa
O projeto inclui `.env.example` e `supabase-schema.sql` como base para uma futura sincronização. O SQL cria `game_saves` com Row Level Security por usuário. **Nesta versão não há cadastro/login nem sincronização Supabase no frontend**; o jogo funciona em modo local. Para ativar a nuvem será necessário implementar Supabase Auth e as operações de leitura/gravação da tabela. Nunca exponha a chave `service_role` no frontend.

## 7. Tecnologias
- React + TypeScript + Vite
- Recharts para gráficos
- Lucide React para ícones
- CSS responsivo
- localStorage para persistência

A cena de escritório é uma composição visual CSS, não um cenário 3D interativo. Three.js, Framer Motion, autenticação online e multiplayer não fazem parte desta versão.

## 8. Estrutura
```text
hubris-simulator/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example
├── supabase-schema.sql
├── README.md
└── src/
    ├── main.tsx
    ├── App.tsx
    └── styles.css
```

## 9. Funcionalidades implementadas
- Navegação entre as nove seções.
- Atualização periódica de cotações fictícias.
- Compra e venda com validação de saldo e quantidade.
- Portfólio, custo médio e resultado não realizado.
- Ligações probabilísticas e consequências para reputação.
- Comissão virtual por venda concluída.
- Contratação, salários e receita diária simulada.
- Expansão de escritório e progressão por XP.
- Geração de leads ao avançar o dia.
- Salvamento automático e exportação do save.

## 10. Limitações desta versão
- Ranking apenas local, com concorrentes fictícios.
- Sem conta, login, multiplayer ou sincronização entre dispositivos.
- Sem eventos avançados de crise/auditoria.
- Sem personagem animado ou escritório 3D.
- Não é uma simulação financeira realista nem ferramenta de investimento.
