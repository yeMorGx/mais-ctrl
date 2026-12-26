# 💳 MaisCtrl

Sistema web de controle financeiro pessoal.

## 💡 Problema
Muitas pessoas perdem o controle de:
- assinaturas mensais
- parcelas de cartão
- gastos recorrentes
- valores a receber

## 🎯 Solução
O MaisCtrl centraliza todas essas informações em um único sistema,
com foco em simplicidade e organização visual.

## 🚀 Funcionalidades
- Controle de assinaturas
- Parcelas mensais
- Devedores
- Organização de gastos
- (em desenvolvimento) Fatura de cartão por banco

## 🧱 Como foi desenvolvido
- Interface construída com React, TypeScript, Vite e Tailwind CSS
- Estrutura do sistema, regras e lógica definidas por mim
- Foco em usabilidade e clareza das informações

## 🛠 Tecnologias envolvidas
- Front-end: React, TypeScript, Vite e Tailwind CSS
- Back-end: Supabase (Auth, Database, Edge Functions e Storage)

## 🤖 Configuração de IA
As Edge Functions de chat e validação de imagens usam um endpoint compatível com Chat Completions. Configure `AI_API_URL`, `AI_API_KEY` e `AI_MODEL` como secrets do projeto Supabase. A leitura do print de ganhos do +Driver (`read-earnings`) usa a mesma configuração e precisa de um modelo que leia imagem: `AI_VISION_MODEL` troca o modelo só nela, e `PRINT_READS_PER_DAY` muda o limite por pessoa (padrão 10).

## 🌐 Demo
[+Ctrl](https://maisctrl.com)

## 📄 Status
Em desenvolvimento
