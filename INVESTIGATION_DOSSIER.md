# Dossiê de investigação — BarberFlow

**Início:** 27/08/2026  
**Escopo:** repositórios em `voce-n`, runtime Docker local, Android Emulator e interfaces HTTP.

## Registro vivo

### Confirmado

- A solução tem 16 repositórios Git: 11 serviços de domínio Java/Spring, `auth-service`, `barber-bff`, `barber-platform` e dois projetos Expo.
- `barber-platform/docker-compose.yml` é o orquestrador. O gateway Nginx recebe tráfego em `:80`, encaminha autenticação para `auth-service`, recursos para serviços de domínio e rotas móveis para o BFF.
- Cada serviço usa um banco PostgreSQL separado no mesmo cluster local; Redis e RabbitMQ são dependências compartilhadas.
- Todos os containers do perfil de observabilidade estavam em execução na coleta, e PostgreSQL, Redis, RabbitMQ e Zipkin reportaram `healthy`.
- O app integrado é `barber-app`: usa `barber-app/src/services/backend.ts`, JWT armazenado localmente e gateway no host `10.0.2.2` no Android Emulator. O package `com.hilquias.barberflow` estava aberto no emulator e o Metro Bundler ativo.
- `BarberFlow` (nome com maiúsculas) é outro projeto Expo e referencia `src/mocks/data`; não chama a API. É uma demonstração separada, não uma segunda versão integrada do mesmo aplicativo.
- A fronteira HTTP exige autenticação para recursos: gateway e `customer-service` retornaram `401` sem token. Health endpoints diretos e JWKS retornaram `200`, como configurado.
- O `auth-service` inclui a claim `roles` no JWT (novos cadastros recebem `CUSTOMER`). Os serviços de domínio, porém, configuram somente `anyRequest().authenticated()`; não há `hasRole`, `hasAuthority` ou `@PreAuthorize` no código Java inventariado.
- A geolocalização usa `expo-location`, permissão em primeiro plano e Haversine. O cadastro no `barber-app` seleciona a unidade mais próxima quando existem configurações com latitude e longitude.
- A configuração de produção criada anteriormente remove mapeamentos de portas de serviços internos, banco, Redis e RabbitMQ. A configuração foi validada com `docker compose config -q`.
- Com `NODE_OPTIONS=--use-system-ca`, o `npm audit --omit=dev --json` do `barber-app` conseguiu acessar o registro; sem isso, o Node falha na validação de certificado. O relatório apontou 17 vulnerabilidades de produção (6 altas, 11 moderadas), sobretudo na árvore Expo/Metro.
- Os 13 repositórios Java de aplicação possuem workflow GitHub Actions que executa Maven e constrói imagem Docker. `barber-app`, `BarberFlow` e `barber-platform` não possuem workflow; o script local da plataforma executa Maven nos serviços e lint/TypeScript/testes do `barber-app`.
- A suíte transversal `barber-platform/scripts/test-all.ps1` concluiu com sucesso: todos os 13 projetos Maven configurados passaram em `mvnw verify`; no `barber-app`, lint, TypeScript e 23 testes Vitest passaram. O log também emite avisos de que o Mockito/ByteBuddy faz carregamento dinâmico de agente, prática que exigirá configuração explícita em futuras versões do JDK.

### Hipóteses abertas

- O `barber-app` pode ainda não conseguir selecionar uma unidade no ambiente atual se os registros existentes de configuração não possuírem coordenadas; o seed foi atualizado, mas os dados já persistidos não foram migrados.
- A ausência de autorização por papel/tenant nos serviços pode permitir que qualquer usuário autenticado execute operações incompatíveis com seu papel ou sobre dados de outro usuário; falta provar o efeito funcional com dois usuários e dados distintos.
- O fluxo de agendamento pode aceitar horários conflitantes, pois os serviços de agendamento e profissional ainda precisam de teste de integração com concorrência e regras de disponibilidade.
- A duplicidade entre `barber-app` e `BarberFlow` pode gerar releases e correções no repositório errado.

### Descartado

- "O emulador está em loop": o Android concluiu boot, ADB reportou dispositivo saudável e o app nativo abriu. A causa observada era Expo Go sem Metro ativo antes da build nativa.
- "Os endpoints de recurso são públicos sem autenticação": requests sem token ao gateway e diretamente ao customer-service receberam `401`.

### Corrigido e validado

- Teclado físico do AVD ativado (`hw.keyboard=yes`), seguido de reinício do emulator e abertura do app.
- `barber-app`: geolocalização opcional incluída no cadastro e configuração de seed recebeu endereço/coordenadas; lint, TypeScript e 23 testes passaram.
- `barber-platform`: overlay de produção e plano operacional criados; o Compose combinado foi validado.

### Pendente

- Testar o conjunto completo de serviços com o executor raiz e registrar falhas/tempo por serviço.
- Testar cadastro, login, dois usuários, associação de unidade, agendamento e cancelamento contra o runtime ativo.
- Confirmar comportamento de JWT após reinício do `auth-service` sem destruir a sessão de desenvolvimento atual.
- Inventariar dependências vulneráveis e a configuração efetiva de CI para todos os repositórios.

## Arquitetura encontrada

```text
Android/iOS/Web (barber-app)
  -> Nginx gateway (:80)
     -> auth-service (:8081 interno) -> auth_db / JWT / refresh sessions
     -> barber-bff (:8080 interno) -> appointment, catalog, professional
     -> serviços de domínio -> bancos PostgreSQL isolados
                              -> Redis / RabbitMQ / Zipkin
Observabilidade: Prometheus, Grafana e Zipkin
```

## Fluxo esperado versus observado

| Fluxo | Esperado | Observado | Estado |
|---|---|---|---|
| Inicialização local | Dependências saudáveis antes dos serviços | Compose usa `depends_on` com healthchecks para Postgres, Redis e RabbitMQ | Confirmado |
| API de recursos | JWT obrigatório | `401` sem token via gateway e acesso direto | Confirmado |
| Mobile integrado | App chama gateway no host do emulator | `barber-app` usa `10.0.2.2` e build nativa está aberta | Confirmado |
| Escolha de unidade | Cadastro usa localização e persiste a unidade próxima | Código existe; precisa de teste com dados persistidos com coordenadas | Parcial |
| JWT após reinício | Token permanece válido até expirar/ser revogado | RSA é gerada em memória a cada inicialização | Divergência confirmada |
| Produção | Somente gateway público; segredos externos; TLS | Compose padrão publica portas internas e tem defaults locais; overlay corrige exposição, mas TLS/cofre ainda não existem | Parcial |

## Problemas classificados

### P0 — JWT efêmero

- **Evidência:** `auth-service/.../JwtConfiguration.java` gera `KeyPair` RSA e `kid` novos a cada startup.
- **Causa raiz:** não existe fonte persistente/versionada de chave de assinatura.
- **Impacto:** reinício invalida todos os access tokens e a chave publicada no JWKS muda.
- **Solução:** carregar chave privada de cofre/secret mount, publicar `kid` estável e suportar janela de rotação.
- **Validação:** emitir token, reiniciar auth em staging e validar token até expiração; testar rotação de chave.

### P0 — exposição de serviços de desenvolvimento

- **Evidência:** Compose padrão mapeia `5432`, `6379`, `5672`, `15672`, BFF, auth e cada serviço de domínio para `0.0.0.0`.
- **Causa raiz:** o arquivo é orientado a desenvolvimento e era o único modo de deploy documentado.
- **Impacto:** uma implantação literal expõe administração e superfície interna.
- **Correção aplicada:** `docker-compose.production.yml` remove mapeamentos internos e exige segredos de ambiente.
- **Validação:** `docker compose config -q` passou. Deploy externo e varredura de portas ainda pendem.

### P0 — autenticação sem autorização de negócio

- **Evidência:** os JWTs carregam `roles`, mas as configurações de segurança dos serviços de domínio usam apenas `anyRequest().authenticated()`; a busca completa não encontrou regras `hasRole`, `hasAuthority` nem anotações `@PreAuthorize`.
- **Causa raiz:** a autenticação OAuth2/JWT foi implementada sem matriz de permissões, conversor das roles e verificações de ownership/tenant no domínio.
- **Impacto:** um token válido pode ter acesso a operações ou registros que deveriam pertencer somente a cliente, profissional ou administrador.
- **Solução:** definir matriz de autorização por rota/operação, converter `roles` em authorities, propagar identidade/tenant e validar ownership no serviço/repositório; cobrir com dois usuários e testes negativos.
- **Validação:** emitir tokens de papéis distintos, testar leitura/escrita cruzada entre dois clientes e confirmar `403`/`404` sem vazamento de dados.

### P1 — dois aplicativos Expo divergentes

- **Evidência:** `barber-app` possui backend/estado persistido; `BarberFlow` usa mocks e não tem integração Docker/API.
- **Causa raiz:** duas linhas de desenvolvimento não consolidadas.
- **Impacto:** risco de publicar, corrigir ou testar o app errado.
- **Solução:** decidir o produto canônico; arquivar ou renomear o protótipo e automatizar CI somente para o app canônico.

### P1 — cobertura e integração insuficientes

- **Evidência:** `GLOBAL_TEST_REPORT.md` registra 46–68% nos serviços e 18% no frontend; a maior parte dos testes usa mocks.
- **Impacto:** fluxos entre gateway, JWT, Postgres, RabbitMQ, Redis e mobile não estão provados.
- **Solução:** Testcontainers, contratos e E2E para cadastro → unidade → agendamento → cancelamento.

### P1 — dependências móveis vulneráveis e CA do Node não alinhada

- **Evidência:** `npm audit --omit=dev` encontrou 6 vulnerabilidades altas e 11 moderadas na árvore Expo/Metro; a execução normal falhou por certificado, enquanto a execução temporária com `--use-system-ca` funcionou.
- **Impacto:** o estado de dependências precisa de atualização controlada e a máquina não reproduz auditorias Node sem usar o armazenamento confiável do Windows.
- **Solução:** adicionar a configuração de CA do sistema ao ambiente de desenvolvimento/CI autorizado, atualizar Expo e dependências via compatibilidade oficial, depois rodar build e testes nativos completos. Não executar `npm audit fix --force`, pois a correção sugerida troca a linha principal do Expo.

### P2 — pipeline incompleto para mobile e plataforma

- **Evidência:** somente os serviços Java têm workflow CI. Não há pipeline versionado para lint/test/build Android do `barber-app`, para validação Compose/segurança do `barber-platform` ou para o protótipo `BarberFlow`.
- **Impacto:** regressões de infraestrutura e aplicativo móvel dependem de execução manual.
- **Solução:** depois de eleger o app canônico, incluir workflows mínimos de qualidade, build e validação Compose; manter o protótipo fora do pipeline de release ou arquivá-lo.

### P2 — unidades geográficas dependem de dados

- **Evidência:** `nearestBarberShop` só considera configurações com coordenadas; o seed recebeu coordenadas, mas dados já existentes não são atualizados automaticamente.
- **Impacto:** cliente pode não encontrar unidade em ambientes já provisionados.
- **Solução:** tela administrativa explícita para endereço/coordenadas e migration/seed idempotente de dados de demonstração.

## Próxima investigação controlada

1. Criar dois usuários de teste no ambiente local, provar isolamento e rastrear associação de unidade.
2. Avaliar reinício controlado do auth-service em uma cópia/staging para provar o efeito do JWT efêmero.
3. Mapear e corrigir a duplicidade de apps mediante evidência de qual artefato é o produto alvo.
4. Definir matriz de papéis/ownership antes de adicionar as regras de autorização de negócio.

## Ciclo de remediação

### AUTHZ-001 — autorização por papel, tenant e ownership

- **STATUS:** VERIFIED (código e testes locais); validação Docker integrada ainda será repetida após o ciclo JWT.
- **Causa raiz:** JWT continha `roles`, mas os resource servers não as convertiam em authorities; todos os endpoints aceitavam qualquer token. As entidades não persistiam tenant/proprietário e caches globais por ID precediam qualquer controle de objeto.
- **Invariante:** identidade vem somente de `sub`, `roles` e `tenant_id` assinados; campos enviados pelo cliente não definem proprietário/tenant; acesso não explicitamente permitido é negado.
- **Alteração:** `auth-service` agora emite tenant assinado, limita seleção de tenant a clientes, limita concessão de papéis a `SYSTEM_ADMIN`, revoga refresh sessions após mudança de acesso e oferece bootstrap administrativo somente por configuração externa. Os 11 serviços persistem `tenant_id`/`owner_user_id`, filtram listas e objetos e aplicam RBAC. O BFF mantém token relay e passou a negar rotas não listadas. O mobile usa as roles devolvidas pelo backend, seleciona o tenant autenticado e não chama financeiro/estoque como cliente.
- **Arquivos/contrato:** ver `SECURITY_MATRIX.md`; migrations `V2__resource_scope.sql` em cada contexto e `auth-service/V2__tenant_identity.sql`.
- **Testes:** auth-service 9 testes; customer-service 18 testes, incluindo sem JWT, JWT inválido, role indevida, owner diferente e tenant diferente; demais serviços, BFF e mobile passaram suas suítes locais. Mobile: lint, TypeScript e 24 testes.
- **Resultado:** proteção de rota, IDOR/BOLA e listagens cross-tenant implementadas. Objetos inexistentes e não autorizados retornam o mesmo `404` no domínio.
- **Riscos restantes:** dados legados sem escopo ficam acessíveis somente a `SYSTEM_ADMIN` até migração controlada; matriz será exercitada contra containers reconstruídos depois da estabilização JWT.
