import fs from 'node:fs';
import path from 'node:path';

const workspace = path.resolve(process.cwd(), '..');
const results = [
  ['analytics-service', 11, 46.2, 0],
  ['appointment-service', 11, 48.1, 0],
  ['auth-service', 6, 68.1, 75],
  ['barber-bff', 3, 50.0, 0],
  ['config-service', 11, 46.2, 0],
  ['customer-service', 11, 46.2, 0],
  ['file-service', 11, 46.2, 0],
  ['financial-service', 11, 46.2, 0],
  ['inventory-service', 11, 46.2, 0],
  ['loyalty-service', 11, 46.2, 0],
  ['notification-service', 11, 46.2, 0],
  ['professional-service', 11, 46.2, 0],
  ['service-catalog-service', 11, 46.2, 0],
];

for (const [name, tests, lines, branches] of results) {
  const scenarios = name === 'auth-service'
    ? 'cadastro normalizado, e-mail duplicado, login válido, login inválido/inativo e troca de senha'
    : name === 'barber-bff'
      ? 'agregação de home, contrato das três fontes e fallback parcial'
      : 'criação, normalização, evento de domínio, consulta, ausência, paginação, atualização e exclusão';
  const report = `# TEST_REPORT — ${name}

Data: 05/08/2026

| Módulo | Classe/componente | Cenários cobertos | Testes | Aprovados | Falhas | Linhas | Branches | Pendências |
|---|---|---|---:|---:|---:|---:|---:|---|
| ${name} | serviço principal e bootstrap | ${scenarios} | ${tests} | ${tests} | 0 | ${lines}% | ${branches}% | controllers, segurança, repository/Testcontainers, contratos e regras especializadas |

## Resultado

- Maven/Surefire: aprovado.
- JaCoCo: relatório disponível em \`target/site/jacoco/index.html\`.
- Meta de 85%: ainda não atingida; não foi aplicada exclusão artificial.
- O teste de bootstrap preexistente foi preservado.
`;
  fs.writeFileSync(path.join(workspace, name, 'TEST_REPORT.md'), report);
}

const table = results.map(([name, tests, lines, branches]) =>
  `| ${name} | ${tests} | ${tests} | 0 | ${lines}% | ${branches}% | Parcial |`,
).join('\n');
const global = `# GLOBAL_TEST_REPORT — BarberFlow

Data: 05/08/2026

## Resultado consolidado

| Projeto | Testes | Aprovados | Falhas | Linhas | Branches | Situação |
|---|---:|---:|---:|---:|---:|---|
${table}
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
- Executor raiz: \`barber-platform/scripts/test-all.ps1\`.

## Falhas encontradas durante a criação

Os testes detectaram que oito contextos publicam nomes de evento especializados, diferentes do nome CRUD genérico. Os testes foram alinhados aos contratos reais após conferência da implementação. O BFF também expõe \`upcomingAppointments\`, conforme seu contrato.

## Pendências e riscos

- A cobertura mínima de 85% ainda não foi atingida em nenhum projeto.
- Controllers, autorização, repositories com PostgreSQL/Testcontainers, RabbitMQ, Redis, contratos OpenAPI, integração e E2E ainda exigem implementação.
- O frontend ainda não possui React Native Testing Library, mocks HTTP/store completos ou Maestro/Detox.
- Muitos serviços são scaffolds CRUD genéricos e ainda não implementam todas as regras especializadas descritas no escopo; não existem testes possíveis para comportamento inexistente.
- Mutation testing/PIT e quality gates bloqueantes ainda não foram habilitados, pois a cobertura básica precisa subir primeiro.
- O frontend reporta 11 vulnerabilidades moderadas transitivas no \`npm audit\`; nenhuma atualização forçada foi aplicada.

## Comandos de repetição

\`\`\`powershell
cd C:\\Users\\hilqu\\Documents\\Codex\\2026-08-02\\voce-n\\barber-platform
.\\scripts\\test-all.ps1

cd ..\\barber-app
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd test
npm.cmd run test:coverage
\`\`\`
`;
fs.writeFileSync(path.join(process.cwd(), 'GLOBAL_TEST_REPORT.md'), global);
