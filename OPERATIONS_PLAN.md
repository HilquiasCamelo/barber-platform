# Plano operacional de producao — BarberFlow

## Diagnostico (27/08/2026)

O ambiente local esta funcional: gateway, 12 bancos logicos, RabbitMQ, Redis, BFF, 11 servicos de dominio e observabilidade sobem pelo Compose. O aplicativo Expo tambem compila e abre no Android Emulator.

Os riscos que impedem liberar para clientes reais sao:

1. **P0 — sessoes invalidam em reinicios.** O `auth-service` gera um novo par RSA ao iniciar. A chave privada precisa vir de um cofre de segredos e ser rotacionada com `kid` controlado.
2. **P0 — a stack de desenvolvimento expoe servicos internos.** PostgreSQL, Redis, RabbitMQ, todos os servicos HTTP e consoles administrativos possuem portas publicadas. O overlay `docker-compose.production.yml` criado nesta entrega deixa apenas o gateway publico e vincula observabilidade ao loopback.
3. **P0 — nao ha entrega de segredo nem TLS.** Senhas e chaves precisam ser injetadas por CI/cofre, com TLS terminado no balanceador ou no gateway. Nunca use os valores de desenvolvimento como senha de producao.
4. **P1 — cobertura e testes de integracao insuficientes.** O relatorio atual registra cobertura entre 46% e 68% nos servicos e 18% no mobile. Faltam Testcontainers, contratos, E2E e gates bloqueantes.
5. **P1 — regras de dominio ainda sao CRUD generico.** Agendamento, disponibilidade, cancelamento, estoque, financeiro, fidelidade e notificacoes exigem invariantes e autorizacao por papel antes de operacao comercial.
6. **P1 — geolocalizacao depende de unidades configuradas.** O cadastro do cliente agora pede permissao opcional e seleciona a unidade mais proxima; cada unidade precisa ter endereco, latitude e longitude administrados.
7. **P2 — continuidade operacional.** Nao ha politica de backup/restauracao testada, SLO/alertas, runbook de incidente ou plano LGPD de retencao e exclusao.

## Sequencia de execucao

| Prioridade | Entrega | Responsavel | Criterio de aceite |
|---|---|---|---|
| P0 | Migrar JWT para chave RSA versionada em cofre e remover a geracao por startup | Plataforma + Seguranca | Reinicio preserva tokens validos; rotacao possui `kid` e janela de transicao |
| P0 | Provisionar ambiente com o overlay de producao, TLS e variaveis em cofre | DevOps | Varredura externa encontra somente 80/443; nenhum segredo esta no Git |
| P0 | Backup automatizado PostgreSQL e teste de restauracao | DevOps + Dados | RPO/RTO definidos e restauracao validada mensalmente |
| P1 | Implementar RBAC e ownership em todos os endpoints | Backend | Cliente nao le/altera dados de outro cliente; gestor ve apenas seu tenant |
| P1 | Fechar fluxo de unidades: cadastro de endereco/coordenadas, lista de proximas e selecao manual | Mobile + Config | Cliente ve distancia, permissao negada tem fallback e unidade fica persistida |
| P1 | Testes de integracao, contrato e E2E (cadastro→unidade→agendamento→pagamento) | QA + Times | Gate CI: testes verdes, cobertura acordada e smoke em staging |
| P1 | Observabilidade: alertas para indisponibilidade, 5xx, latencia e filas | SRE | Alertas testados e dashboard com dono e runbook |
| P2 | LGPD: inventario de dados, consentimento, exportacao/exclusao e retencao | Produto + Juridico | DPA/politica e fluxos implementados e auditaveis |
| P2 | Processo de release mobile e rollback | Mobile + DevOps | Build assinado, canal beta, versionamento e rollback documentados |

## Procedimento de release

1. Executar testes completos: `./scripts/test-all.ps1` e os testes E2E de staging.
2. Revisar migrations, contrato OpenAPI, dependencias e imagens antes da janela de release.
3. Gerar e injetar segredos no cofre; validar que `DB_PASSWORD`, `PGADMIN_PASSWORD` e `GRAFANA_PASSWORD` nao usam defaults.
4. Subir em staging com `docker compose -f docker-compose.yml -f docker-compose.production.yml up -d --build`.
5. Executar smoke: health, login, cadastro, geolocalizacao, agendamento, cancelamento e consulta financeira.
6. Publicar com canary/rollback definido; monitorar erros, latencia, filas e banco pelos primeiros 30 minutos.

## Itens executados nesta rodada

- Stack Docker e observabilidade verificadas saudaveis localmente.
- Aplicativo Android compilado, instalado e aberto no emulador.
- Fluxo de geolocalizacao no cadastro concluido no `barber-app`.
- Overlay de producao criado para nao publicar servicos internos por padrao.

## Dependencias que exigem decisao/credencial

- Cofre e politica de rotacao para a chave privada JWT.
- Dominio, certificado TLS e provedor de deploy.
- Valores de RPO/RTO, retencao LGPD e regras comerciais definitivas.
