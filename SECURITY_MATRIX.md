# Matriz de autorização BarberFlow

Esta matriz é o contrato fail-closed da plataforma. A identidade confiável é o `sub`, `roles` e `tenant_id` do JWT assinado. IDs recebidos em URL, body, query string e a propriedade `barberShopId` dentro de `details` nunca substituem essas claims.

## Papéis

- `CUSTOMER`: cliente final. Somente seus próprios registros nos contextos pessoais.
- `PROFESSIONAL`: funcionário de uma unidade. Somente agenda do tenant e leitura de dados públicos operacionais.
- `TENANT_ADMIN`: gestor de uma unidade. Somente registros cujo `tenant_id` corresponde ao JWT.
- `SYSTEM_ADMIN`: administração da plataforma e provisionamento de acessos. Pode operar todos os tenants.
- Papel ausente ou desconhecido: acesso negado.

O cadastro público sempre cria `CUSTOMER`. A escolha de unidade pode alterar apenas `tenant_id` de um cliente. Somente `SYSTEM_ADMIN` pode conceder ou remover papéis; essa alteração revoga as sessões de refresh do usuário.

## ROLE × recurso × operação × tenant × ownership

| Recurso | Operação | CUSTOMER | PROFESSIONAL | TENANT_ADMIN | SYSTEM_ADMIN |
|---|---|---|---|---|---|
| Auth: cadastro/login/refresh/JWKS | conforme endpoint público | ALLOW | ALLOW | ALLOW | ALLOW |
| Auth: senha/logout | próprio usuário autenticado | ALLOW | ALLOW | ALLOW | ALLOW |
| Auth: selecionar tenant | próprio `sub`; não altera role | ALLOW | DENY | DENY | DENY |
| Auth: alterar roles/tenant de usuário | qualquer tenant | DENY | DENY | DENY | ALLOW |
| Clientes | CRUD | ALLOW se `owner_user_id=sub` | DENY | ALLOW se mesmo tenant | ALLOW |
| Agendamentos | CRUD | ALLOW se owner | ALLOW se mesmo tenant | ALLOW se mesmo tenant | ALLOW |
| Fidelidade, notificações e arquivos | CRUD | ALLOW se owner | DENY | ALLOW se mesmo tenant | ALLOW |
| Métricas/avaliações | criar/ler | ALLOW se owner | DENY | ALLOW se mesmo tenant | ALLOW |
| Métricas/avaliações | alterar/excluir | DENY | DENY | ALLOW se mesmo tenant | ALLOW |
| Configuração de unidade | ler | ALLOW para descoberta; após associação, somente tenant | ALLOW se mesmo tenant | ALLOW se mesmo tenant | ALLOW |
| Catálogo e profissionais | ler | ALLOW; após associação, somente tenant | ALLOW se mesmo tenant | ALLOW se mesmo tenant | ALLOW |
| Configuração, catálogo e profissionais | criar/alterar/excluir | DENY | DENY | ALLOW se mesmo tenant | ALLOW |
| Estoque e financeiro | CRUD | DENY | DENY | ALLOW se mesmo tenant | ALLOW |
| Analytics administrativo | alterar/excluir | DENY | DENY | ALLOW se mesmo tenant | ALLOW |
| Endpoint não listado | qualquer | DENY | DENY | DENY | DENY |

## Invariantes implementadas

1. Registros novos recebem `owner_user_id` do `sub`; esse campo não existe nos DTOs de entrada e não admite mass assignment.
2. `tenant_id` vem da claim assinada. Recursos administrativos exigem tenant antes de criar.
3. Busca por ID retorna o mesmo `404` para ausente e não autorizado, reduzindo enumeração/IDOR.
4. Listagens pessoais consultam por `owner_user_id`; listagens administrativas consultam por `tenant_id`.
5. Caches globais por ID foram removidos dos caminhos autorizados, pois poderiam devolver objeto de outro usuário/tenant antes da verificação.
6. O BFF apenas retransmite o bearer token; a decisão final continua em cada serviço de domínio.
7. Health, Prometheus e documentação permanecem fora da matriz de negócio e devem ser restringidos pela rede no deployment de produção.

## Dados legados

As migrations adicionam colunas de escopo sem inventar proprietário ou tenant para linhas antigas. Registros legados sem escopo ficam invisíveis a clientes e gestores; `SYSTEM_ADMIN` pode inspecioná-los para migração controlada. Isso evita atribuir dados históricos ao usuário ou estabelecimento errado.
