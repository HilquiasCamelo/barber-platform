# BarberFlow Platform

Infraestrutura local e documentação operacional da plataforma BarberFlow. Os microsserviços continuam em repositórios independentes; este repositório apenas os orquestra.

## Subir o ambiente

Primeiro gere os artefatos Java em cada repositório com `mvn clean verify`. Depois:

```bash
docker compose up --build
docker compose --profile observability up --build
docker compose --profile observability --profile elk up --build
```

O perfil padrão mantém o consumo menor. Prometheus, Grafana e Zipkin entram com `observability`; Elasticsearch e Kibana entram somente com `elk`.

## Portas

- Gateway `80`, BFF `8080`, Auth `8081`
- Serviços de domínio `8100` a `8110`
- PostgreSQL `5432`, Redis `6379`
- RabbitMQ `5672`, console `15672`, PgAdmin `5050`
- Grafana `3000`, Prometheus `9090`, Zipkin `9411`, Kibana `5601`

## Isolamento de dados

Para desenvolvimento há um único processo PostgreSQL, porém 12 bancos fisicamente separados. Cada serviço recebe somente a URL do seu próprio banco e nunca acessa tabelas de outro contexto. Em produção, as mesmas URLs permitem provisionar instâncias gerenciadas separadas sem alterar código.

## Segurança

Troque todas as senhas via `.env`. O Nginx aplica rate limit e encaminha somente Auth/BFF. Serviços internos devem permanecer em rede privada em produção.
