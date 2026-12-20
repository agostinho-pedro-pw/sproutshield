# SproutShield 🌱🛡️

[![Android CI](https://github.com/sproutshield/sproutshield/actions/workflows/android.yml/badge.svg)](https://github.com/sproutshield/sproutshield/actions/workflows/android.yml)

[![Windows CI](https://github.com/sproutshield/sproutshield/actions/workflows/windows.yml/badge.svg)](https://github.com/sproutshield/sproutshield/actions/workflows/windows.yml)

[![Web / Server CI](https://github.com/sproutshield/sproutshield/actions/workflows/web.yml/badge.svg)](https://github.com/sproutshield/sproutshield/actions/workflows/web.yml)

[![Website](https://img.shields.io/badge/Website-sproutshield.org-10b981)](https://sproutshield.org)

> **Navegue em segurança na Internet. Juntos.**

O SproutShield é uma **plataforma gratuita de segurança familiar, controlo parental e protecção contra burlas online**, com código-fonte disponível, desenvolvida para Android e Windows.

Ajuda a proteger **crianças, adolescentes, familiares idosos e qualquer pessoa que pretenda uma protecção digital centrada na privacidade**, através do bloqueio de aplicações e websites, acompanhamento do tempo de utilização do ecrã, alertas do Scam Shield, localização e detecção de riscos directamente no dispositivo, sem espiar mensagens privadas.

Este projecto começou como uma alternativa auto-hospedável e auditável a aplicações como [Bark](https://www.bark.us), tendo evoluído para também proteger familiares idosos e adultos contra burlas online, incluindo pedidos urgentes de cartões-presente, falsificação de identidade através de mensagens como «Olá mãe», falsas ameaças fiscais, falsas contas bancárias seguras e esquemas que envolvem acesso remoto através de ferramentas como AnyDesk e TeamViewer.

As regras e os modelos de aprendizagem automática (ML) funcionam **primeiramente no próprio dispositivo**, com uma opção adicional de análise temporária de texto suspeito através de modelos LLM no servidor. O conteúdo é analisado apenas em memória e **nunca são armazenadas ou apresentadas mensagens originais**.

**Princípio fundamental:** A segurança online e a protecção contra burlas devem ser gratuitas. Todas as famílias merecem protecção digital, independentemente dos seus rendimentos.

---

## 🚀 O que estamos a desenvolver

- **Aplicação Android** — Desenvolvida com Kotlin nativo e Jetpack Compose, incluindo detecção de riscos através de ONNX no próprio dispositivo, alertas Scam Shield, bloqueio de aplicações e websites, ecrã «A Minha Actividade» para acompanhamento do tempo de utilização e bloqueio através de PIN dos pais ou responsáveis.

- **Agente Windows** — Desenvolvido em C# / .NET 8, utilizando Windows Service e aplicação WPF na bandeja do sistema. Inclui análise de texto através de UI Automation, alertas Scam Shield, bloqueio de aplicações e hosts, gráficos de categorias no ecrã «A Minha Actividade», bloqueio por PIN parental e um mecanismo de monitorização para recuperação automática de falhas.

- **Dashboard familiar** — Aplicação web desenvolvida com Next.js, com suporte para perfis de crianças, adolescentes e idosos/adultos, políticas individuais por dispositivo, gráficos de utilização, mapa de localização e alertas de segurança com dados sensíveis ocultados.

- **Servidor auto-hospedado e IA temporária opcional** — Backend desenvolvido com FastAPI e perfis Docker Compose para análise através de Ollama local ou LiteLLM, sem armazenamento permanente de conteúdos originais.

## 🐳 Início rápido

```bash
git clone https://github.com/sproutshield/sproutshield.git
cd sproutshield
./scripts/setup.sh minimal
```

Em seguida, aceda a `http://localhost:3000` para abrir a dashboard.

Outros perfis disponíveis:

- `./scripts/setup.sh full` — Inclui o modelo LLM local através do Ollama.
- `./scripts/setup.sh litellm` — Utiliza o proxy LiteLLM para fornecedores externos.

Consulte [docs/SETUP.md](./docs/SETUP.md) para obter mais informações.

## 📱 Testar num dispositivo Android real

Consulte [docs/REAL_DEVICE_TEST.md](./docs/REAL_DEVICE_TEST.md) para obter um guia passo a passo sobre como efectuar o registo, emparelhar dispositivos, bloquear aplicações e visualizar alertas durante todo o processo.

## 📦 Descarregar aplicações pré-compiladas

Todas as compilações concluídas com sucesso na branch `main` são publicadas como versões actualizadas automaticamente, identificadas como **latest**:

- **APK para Android** (`sproutshield-android.apk`) — Pode ser instalado directamente num telemóvel ou tablet. Também é disponibilizado o ficheiro `sproutshield-android.aab` para publicação na Google Play.
- **Agente Windows** — Pode ser executado no computador Windows de uma criança.

  - **Nota:** O instalador do Windows ainda não possui assinatura digital. Por isso, o Windows SmartScreen poderá apresentar o aviso «O Windows protegeu o seu PC». Nesse caso, escolha **Mais informações → Executar mesmo assim**.

  Pode verificar qualquer ficheiro descarregado através do `SHA256SUMS.txt` ou utilizando o comando `gh attestation verify <file> -R sproutshield/sproutshield`. Consulte [CODE_SIGNING.md](./CODE_SIGNING.md) para mais informações.

As aplicações estão disponíveis na página de [Releases](https://github.com/sproutshield/sproutshield/releases).

As versões identificadas com etiquetas (`v*.*.*`) são consideradas estáveis. A versão `latest` corresponde a uma versão de pré-lançamento.

## 🌐 Opções de alojamento

O SproutShield foi concebido para facilitar o alojamento próprio, embora nem todos os encarregados de educação tenham um servidor em casa.

As opções disponíveis incluem:

- **Alojamento próprio em casa** — Utilização do Docker Compose num computador, NAS ou Raspberry Pi.
- **Alojamento próprio com Cloudflare Tunnel** — Permite disponibilizar o servidor doméstico de forma segura, sem abrir portas no router ou necessitar de um endereço IP estático.
- **Alojamento gratuito na cloud** — Utilização do plano Always Free da Oracle Cloud.
- **Alojamento económico na cloud** — Utilização do Fly.io ou de um servidor VPS da Hetzner, a partir de aproximadamente 4 libras por mês.
- **Serviço gerido no futuro** — Disponibilização de uma opção de alojamento financiada por donativos ou contribuições voluntárias, destinada a encarregados de educação sem conhecimentos técnicos.

Consulte [docs/HOSTING_OPTIONS.md](./docs/HOSTING_OPTIONS.md) para uma comparação completa das opções e [docs/SETUP_CLOUDFLARE_TUNNEL.md](./docs/SETUP_CLOUDFLARE_TUNNEL.md) para um guia de configuração do acesso remoto.

## 📄 Documentação

- [Especificação do produto](./SPEC.md)
- [Guia de instalação](./docs/SETUP.md)
- [Arquitectura do sistema](./docs/ARCHITECTURE.md)
- [Integração de LLM](./docs/LLM_INTEGRATION.md)
- [Aprendizagem automática no dispositivo](./docs/ON_DEVICE_ML.md)
- [Opções de alojamento](./docs/HOSTING_OPTIONS.md)
- [Implementação na Oracle Cloud](./docs/SETUP_ORACLE_CLOUD.md)
- [Configuração do Cloudflare Tunnel](./docs/SETUP_CLOUDFLARE_TUNNEL.md)
- [Política de privacidade](./PRIVACY.md)
- [Política de assinatura de código](./CODE_SIGNING.md)

## 🛠️ Tecnologias utilizadas

| Camada | Tecnologia |
|---|---|
| Aplicação Android | Kotlin, Jetpack Compose, Room, AccessibilityService, UsageStatsManager |
| Agente Windows | C# / .NET 8 Windows Service, WPF Tray App, UI Automation |
| Dashboard familiar | Next.js 15, React, TypeScript, AG Grid |
| Backend | FastAPI, SQLAlchemy, SQLite |
| Aprendizagem automática no dispositivo | ONNX Runtime (Lighthouse Keeper + MiniLMv2 Toxicity + padrões Scam Shield) |
| Análise temporária com IA | Ollama opcional (Docker local) ou gateway LiteLLM |
| CI/CD | GitHub Actions |

## 🤝 Contribuir

Gostaríamos de contar com a tua colaboração!

Consulta o ficheiro [CONTRIBUTING.md](./CONTRIBUTING.md) para saber como começar a contribuir para o projecto.

As tarefas indicadas como boas oportunidades para novos colaboradores estarão identificadas com a etiqueta `good first issue`.

## 📝 Licença

[Elastic License 2.0 (ELv2)](./LICENSE) — Código-fonte disponível, gratuito para utilização, modificação e alojamento próprio.

Não é permitida a disponibilização do SproutShield a terceiros como serviço alojado ou gerido sem um acordo comercial separado.

---

*Desenvolvido com dedicação.*
