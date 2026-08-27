import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd(), '..');
const services = [
  ['analytics-service', 'analytics', 'Metric'],
  ['appointment-service', 'appointment', 'Appointment'],
  ['config-service', 'config', 'TenantConfig'],
  ['customer-service', 'customer', 'Customer'],
  ['file-service', 'file', 'FileAsset'],
  ['financial-service', 'financial', 'Transaction'],
  ['inventory-service', 'inventory', 'Product'],
  ['loyalty-service', 'loyalty', 'LoyaltyAccount'],
  ['notification-service', 'notification', 'Notification'],
  ['professional-service', 'professional', 'Professional'],
  ['service-catalog-service', 'catalog', 'CatalogService'],
];

for (const [repositoryName, packageName, resource] of services) {
  const lower = resource[0].toLowerCase() + resource.slice(1);
  const serviceSource = fs.readFileSync(path.join(root, repositoryName, 'src', 'main', 'java', 'com', 'barberflow', packageName, 'service', `${resource}Service.java`), 'utf8');
  const eventType = serviceSource.match(/events\.publish\("([^"]+)"/)?.[1];
  if (!eventType) throw new Error(`Event type not found for ${repositoryName}`);
  const controllerSource = fs.readFileSync(path.join(root, repositoryName, 'src', 'main', 'java', 'com', 'barberflow', packageName, 'controller', `${resource}Controller.java`), 'utf8');
  const endpoint = controllerSource.match(/@RequestMapping\("([^"]+)"/)?.[1];
  if (!endpoint) throw new Error(`Endpoint not found for ${repositoryName}`);
  const plural = resource === 'TenantConfig' ? 'tenantConfigs'
    : resource === 'FileAsset' ? 'fileAssets'
    : resource === 'LoyaltyAccount' ? 'loyaltyAccounts'
    : resource === 'CatalogService' ? 'catalogServices'
    : `${lower}s`;
  const source = `package com.barberflow.${packageName}.service;

import com.barberflow.${packageName}.dto.${resource}Request;
import com.barberflow.${packageName}.dto.${resource}Response;
import com.barberflow.${packageName}.entity.${resource}Entity;
import com.barberflow.${packageName}.event.DomainEventPublisher;
import com.barberflow.${packageName}.exception.ResourceNotFoundException;
import com.barberflow.${packageName}.mapper.${resource}Mapper;
import com.barberflow.${packageName}.repository.${resource}Repository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.data.domain.PageRequest;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ${resource}ServiceTest {
  private ${resource}Repository repository;
  private ${resource}Mapper mapper;
  private DomainEventPublisher events;
  private ${resource}Service service;

  @BeforeEach
  void setUp() {
    repository = mock(${resource}Repository.class);
    mapper = mock(${resource}Mapper.class);
    events = mock(DomainEventPublisher.class);
    service = new ${resource}Service(repository, mapper, events);
  }

  @Test
  void shouldCreate${resource}AndPublishEvent() {
    var request = new ${resource}Request("  Example  ", "ACTIVE", "{}");
    var response = response("Example", "ACTIVE");
    when(repository.save(any(${resource}Entity.class))).thenAnswer(invocation -> invocation.getArgument(0));
    when(mapper.toResponse(any(${resource}Entity.class))).thenReturn(response);

    assertThat(service.create(request)).isSameAs(response);

    var captor = ArgumentCaptor.forClass(${resource}Entity.class);
    verify(repository).save(captor.capture());
    assertThat(captor.getValue().getName()).isEqualTo("Example");
    assertThat(captor.getValue().getId()).isNotNull();
    verify(events).publish(eq("${eventType}"), any());
  }

  @Test
  void shouldReturn${resource}WhenItExists() {
    var id = UUID.randomUUID();
    var entity = entity(id, "Existing", "ACTIVE");
    var response = response("Existing", "ACTIVE");
    when(repository.findById(id)).thenReturn(Optional.of(entity));
    when(mapper.toResponse(entity)).thenReturn(response);

    assertThat(service.get(id)).isSameAs(response);
  }

  @Test
  void shouldRejectMissing${resource}() {
    var id = UUID.randomUUID();
    when(repository.findById(id)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.get(id))
      .isInstanceOf(ResourceNotFoundException.class)
      .hasMessageContaining(id.toString());
    verify(mapper, never()).toResponse(any());
  }

  @Test
  void shouldListAndMap${plural}() {
    var pageable = PageRequest.of(0, 10);
    var entity = entity(UUID.randomUUID(), "Listed", "ACTIVE");
    when(repository.findAll(pageable)).thenReturn(new PageImpl<>(List.of(entity), pageable, 1));
    when(mapper.toResponse(entity)).thenReturn(response("Listed", "ACTIVE"));

    assertThat(service.list(pageable).getContent())
      .extracting(${resource}Response::name)
      .containsExactly("Listed");
  }

  @Test
  void shouldUpdate${resource}() {
    var id = UUID.randomUUID();
    var entity = entity(id, "Before", "ACTIVE");
    when(repository.findById(id)).thenReturn(Optional.of(entity));
    when(repository.save(entity)).thenReturn(entity);
    when(mapper.toResponse(entity)).thenAnswer(invocation -> response(entity.getName(), entity.getStatus()));

    var result = service.update(id, new ${resource}Request("  After ", "INACTIVE", "{\\"changed\\":true}"));

    assertThat(result.name()).isEqualTo("After");
    assertThat(entity.getStatus()).isEqualTo("INACTIVE");
    assertThat(entity.getUpdatedAt()).isNotNull();
  }

  @Test
  void shouldDeleteExisting${resource}() {
    var id = UUID.randomUUID();
    var entity = entity(id, "Delete", "ACTIVE");
    when(repository.findById(id)).thenReturn(Optional.of(entity));

    service.delete(id);

    verify(repository).delete(entity);
  }

  private ${resource}Entity entity(UUID id, String name, String status) {
    return ${resource}Entity.builder().id(id).name(name).status(status).details("{}")
      .createdAt(Instant.parse("2026-01-01T00:00:00Z"))
      .updatedAt(Instant.parse("2026-01-01T00:00:00Z")).build();
  }

  private ${resource}Response response(String name, String status) {
    return new ${resource}Response(UUID.randomUUID(), name, status, "{}",
      Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));
  }
}
`;
  const target = path.join(root, repositoryName, 'src', 'test', 'java', 'com', 'barberflow', packageName, 'service', `${resource}ServiceTest.java`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, source);
  process.stdout.write(`${repositoryName}: ${path.basename(target)}\n`);

  const controller = `package com.barberflow.${packageName}.controller;

import com.barberflow.${packageName}.dto.${resource}Request;
import com.barberflow.${packageName}.dto.${resource}Response;
import com.barberflow.${packageName}.usecase.Manage${resource}UseCase;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ${resource}ControllerTest {
  private Manage${resource}UseCase useCase;
  private MockMvc mvc;

  @BeforeEach
  void setUp() {
    useCase = mock(Manage${resource}UseCase.class);
    mvc = MockMvcBuilders.standaloneSetup(new ${resource}Controller(useCase))
      .setCustomArgumentResolvers(new PageableHandlerMethodArgumentResolver())
      .build();
  }

  @Test
  void shouldCreate${resource}AndReturn201() throws Exception {
    when(useCase.create(any(${resource}Request.class))).thenReturn(response());

    mvc.perform(post("${endpoint}")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\\"name\\":\\"Example\\",\\"status\\":\\"ACTIVE\\",\\"details\\":\\"{}\\"}"))
      .andExpect(status().isCreated())
      .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
      .andExpect(jsonPath("$.name").value("Example"));
  }

  @Test
  void shouldRejectInvalid${resource}Request() throws Exception {
    mvc.perform(post("${endpoint}")
        .contentType(MediaType.APPLICATION_JSON)
        .content("{\\"name\\":\\"\\",\\"status\\":\\"\\",\\"details\\":null}"))
      .andExpect(status().isBadRequest());
    verifyNoInteractions(useCase);
  }

  @Test
  void shouldGet${resource}ById() throws Exception {
    var id = UUID.randomUUID();
    when(useCase.get(id)).thenReturn(response());

    mvc.perform(get("${endpoint}/{id}", id))
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.status").value("ACTIVE"));
    verify(useCase).get(id);
  }

  @Test
  void shouldDelete${resource}AndReturn204() throws Exception {
    var id = UUID.randomUUID();

    mvc.perform(delete("${endpoint}/{id}", id))
      .andExpect(status().isNoContent());
    verify(useCase).delete(id);
  }

  private ${resource}Response response() {
    return new ${resource}Response(UUID.randomUUID(), "Example", "ACTIVE", "{}",
      Instant.parse("2026-01-01T00:00:00Z"), Instant.parse("2026-01-01T00:00:00Z"));
  }
}
`;
  const controllerTarget = path.join(root, repositoryName, 'src', 'test', 'java', 'com', 'barberflow', packageName, 'controller', `${resource}ControllerTest.java`);
  fs.mkdirSync(path.dirname(controllerTarget), { recursive: true });
  fs.writeFileSync(controllerTarget, controller);
  process.stdout.write(`${repositoryName}: ${path.basename(controllerTarget)}\n`);
}
