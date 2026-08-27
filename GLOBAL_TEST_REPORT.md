# GLOBAL_TEST_REPORT — BarberFlow

Data: 05/08/2026

## Resultado consolidado

| Projeto | Testes | Aprovados | Falhas | Linhas | Branches | Situação |
|---|---:|---:|---:|---:|---:|---|
| analytics-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| appointment-service | 11 | 11 | 0 | 48.1% | 0% | Parcial |
| auth-service | 6 | 6 | 0 | 68.1% | 75% | Parcial |
| barber-bff | 3 | 3 | 0 | 50% | 0% | Parcial |
| config-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| customer-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| file-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| financial-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| inventory-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| loyalty-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| notification-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| professional-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| service-catalog-service | 11 | 11 | 0 | 46.2% | 0% | Parcial |
| barber-app | 20 | 20 | 0 | 18.01% | 73.11% | Parcial |

Total executado: **150 testes**, todos aprovados (130 backend/BFF e 20 frontend).

## O que foi implementado

- 66 testes unitários nos 11 serviços de recurso padronizados.
- 44 testes HTTP de controllers (201, 200, 204 e validação 400).
- 5 testes unitários de autenticação.
- 2 testes unitários do agregador/fallback do BFF.
- 13 testes de bootstrap preexistentes preservados e aprovados.
- 20 testes frontend de regras de agendamento, cliente HTTP, sessão, store, estoque e finanças.
- JaCoCo nos projetos Maven e V8 coverage no frontend.
- Executor raiz: `barber-platform/scripts/test-all.ps1`.

## Falhas encontradas durante a criação

Os testes detectaram que oito contextos publicam nomes de evento especializados, diferentes do nome CRUD genérico. Os testes foram alinhados aos contratos reais após conferência da implementação. O BFF também expõe `upcomingAppointments`, conforme seu contrato.

## Pendências e riscos

- A cobertura mínima de 85% ainda não foi atingida em nenhum projeto.
- Controllers, autorização, repositories com PostgreSQL/Testcontainers, RabbitMQ, Redis, contratos OpenAPI, integração e E2E ainda exigem implementação.
- O frontend ainda não possui React Native Testing Library, mocks HTTP/store completos ou Maestro/Detox.
- Muitos serviços são scaffolds CRUD genéricos e ainda não implementam todas as regras especializadas descritas no escopo; não existem testes possíveis para comportamento inexistente.
- Mutation testing/PIT e quality gates bloqueantes ainda não foram habilitados, pois a cobertura básica precisa subir primeiro.
- O frontend reporta 11 vulnerabilidades moderadas transitivas no `npm audit`; nenhuma atualização forçada foi aplicada.

## Comandos de repetição

```powershell
cd C:\Users\hilqu\Documents\Codex\2026-08-02\voce-n\barber-platform
.\scripts\test-all.ps1

cd ..\barber-app
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd test
npm.cmd run test:coverage
```
