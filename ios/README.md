# MaisCtrl iOS (xtool)

Casca nativa em SwiftUI que abre o site do +Ctrl num WebView e pede Face ID antes.

Não foi compilado ainda: o projeto é feito no Windows e o compilador Swift roda no WSL. Antes do primeiro build, comparar `Package.swift` com o template de `xtool new`.

## Testar no seu iPhone

Rodar no WSL (Ubuntu), com o iPhone ligado por USB:

```bash
cd /mnt/c/Users/Gabriel\ Morgado/Documents/mais-ctrl-extensao/ios
xtool dev
```

Na primeira vez, o iPhone pede para confiar no computador. Depois, em Ajustes > Geral > VPN e Gerenciamento de Dispositivo, confiar no seu perfil de desenvolvedor.

## Antes de subir na App Store

- Excluir conta: a Apple exige que o app permita excluir a conta e os dados (5.1.1(v)). O site ainda não apaga tudo. Corrigir antes.
- Premium: se o app liberar Premium comprado no site, precisa oferecer compra pela Apple também (3.1.1 e 3.1.3(b)).
- Apenas WebView pode ser recusado (4.2). Por isso o Face ID e a tela própria fazem parte.
