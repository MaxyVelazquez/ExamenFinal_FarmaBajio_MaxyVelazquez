# FarmaBajío – Práctica final de bases de datos NoSQL (MongoDB)

Este repositorio contiene los archivos para montar y comprobar, con Docker, los casos de MongoDB de la práctica: validación de documentos e índices (parte II), replica set (parte III) y sharding (parte IV).

Las partes **I** (selección de modelo NoSQL) y **V** (elección de la shard key) son de explicación y no necesitan ejecutar nada. Sus respuestas están en el reporte PDF.

---

## Requisitos

- Docker y Docker Compose (probado con Docker 29 y Compose v2).
- Git.
- Linux, macOS o Windows con Docker Desktop. Los comandos de ejemplo son para una terminal bash.

Verificación rápida:

```bash
docker --version
docker compose version
docker run --rm hello-world
```

## Estructura del repositorio

```
.
├── README.md
├── parte2-recetas/
│   ├── docker-compose.yml     # un servidor MongoDB
│   ├── crear_coleccion.js     # crea la colección con validación
│   ├── probar_recetas.js      # receta válida + 3 recetas incompletas
│   ├── cargar_recetas.js      # carga 10,000 recetas
│   └── buscar_paciente.js     # mide la búsqueda por paciente (explain)
├── parte3-replicaset/
│   ├── docker-compose.yml     # tres servidores (mongo1, mongo2, mongo3)
│   ├── estado.js              # muestra PRIMARY y SECONDARY
│   ├── datos_replica.js       # guarda recetas en el primario
│   └── failover.sh            # apaga el primario y mide la elección
└── parte4-sharding/
    ├── docker-compose.yml     # config server + 2 shards + mongos
    ├── cargar_ventas.js       # carga 50,000 ventas
    └── buscar_ventas.js       # compara búsqueda por folio vs. por sucursal
```

## Cómo funcionan los comandos

- Los servidores corren dentro de contenedores. Los comandos se ejecutan con `docker exec <contenedor> mongosh ...`.
- Cada `docker-compose.yml` comparte su carpeta con el contenedor en `/scripts` (solo lectura). Por eso los scripts se llaman con la ruta `/scripts/<archivo>.js`, no con la ruta de tu computadora.
- **Importante:** las tres partes usan el puerto `27017` de la computadora. Antes de pasar a la siguiente parte apaga la anterior con `docker compose down` (sin `-v`) desde su carpeta.

---

# Parte II – Recetas médicas en MongoDB

Carpeta: `parte2-recetas`

## 0. Levantar MongoDB

```bash
cd parte2-recetas
docker compose up -d
docker ps
docker exec mongo-recetas mongosh --quiet --eval 'db.runCommand({ ping: 1 })'
```

**Resultado esperado:** el contenedor `mongo-recetas` en estado `Up` y `{ ok: 1 }`.

## Punto 1 – Diseño del documento de receta

Es un punto de diseño, no se ejecuta. El documento queda así:

- **Dentro de la receta (embebido):** folio, fecha, copia del nombre del paciente, médico y sucursal (junto con sus ids) y el arreglo de medicamentos con su dosis.
- **En otras colecciones (referenciado por id):** `pacientes`, `medicos`, `sucursales` y `medicamentos` (catálogo).

```js
{
  folio: "R-000001",
  fecha: ISODate("2026-12-10T10:30:00Z"),
  paciente:     { paciente_id: "P0001", nombre: "Ana López Martínez" },
  medico:       { medico_id: "M001", nombre: "Dr. Carlos Ruiz Soto" },
  sucursal:     { sucursal_id: "S01", nombre: "Aguascalientes" },
  medicamentos: [
    { medicamento_id: "MED015", nombre: "Paracetamol 500 mg", dosis: "1 tableta", frecuencia: "cada 8 horas", dias: 5 }
  ]
}
```

La justificación completa está en el reporte.

## Punto 2 – Colección que rechaza recetas incompletas

### 2.1 Crear la colección con validación

```bash
docker exec mongo-recetas mongosh --quiet /scripts/crear_coleccion.js
```

**Resultado esperado:** `Colección 'recetas' creada con validación.`

Comprobar que la regla quedó guardada en la base de datos:

```bash
docker exec mongo-recetas mongosh --quiet --eval 'printjson(db.getSiblingDB("farmabajio").getCollectionInfos({name:"recetas"})[0].options.validator.$jsonSchema.required)'
```

**Resultado esperado:** `[ 'folio', 'fecha', 'paciente', 'medico', 'sucursal', 'medicamentos' ]`

### 2.2 Probar recetas válidas e incompletas

```bash
docker exec mongo-recetas mongosh --quiet /scripts/probar_recetas.js
```

**Resultado esperado:**

- La receta válida se guarda (`acknowledged: true`).
- Las tres recetas incompletas (sin paciente, con `medicamentos: []` y sin el campo `medicamentos`) se rechazan con `Document failed validation` (código 121).
- Al final: `Total de recetas guardadas (debe ser 1): 1`.

## Punto 3 – 10,000 recetas e índice

> **Orden importante:** primero se mide la búsqueda **sin** índice y después se crea el índice. No crees el índice antes de la primera medición.

### 3.1 Cargar 10,000 recetas

Este script borra las recetas anteriores (incluida la de la prueba de validación) y carga 10,000 nuevas con 1,000 pacientes distintos.

```bash
docker exec mongo-recetas mongosh --quiet /scripts/cargar_recetas.js
```

**Resultado esperado:** `Recetas cargadas: 10000`, unos 1,000 pacientes distintos y como único índice `_id_`.

### 3.2 Medir la búsqueda ANTES del índice

```bash
docker exec mongo-recetas mongosh --quiet /scripts/buscar_paciente.js
```

**Resultado esperado:** plan `COLLSCAN`, 10,000 documentos examinados y 0 llaves examinadas.

### 3.3 Crear el índice

```bash
docker exec mongo-recetas mongosh --quiet --eval 'db.getSiblingDB("farmabajio").recetas.createIndex({ "paciente.paciente_id": 1, fecha: -1 }, { name: "idx_paciente_fecha" })'
```

Comprobar que existe:

```bash
docker exec mongo-recetas mongosh --quiet --eval 'printjson(db.getSiblingDB("farmabajio").recetas.getIndexes().map(i => i.name))'
```

**Resultado esperado:** `[ '_id_', 'idx_paciente_fecha' ]`

### 3.4 Medir la búsqueda DESPUÉS del índice

Se ejecuta el mismo script, sin cambios:

```bash
docker exec mongo-recetas mongosh --quiet /scripts/buscar_paciente.js
```

**Resultado esperado:** plan `IXSCAN`; los documentos examinados bajan de 10,000 a solo los del paciente (unos 10) y el número de documentos devueltos es el mismo que antes.

### 3.5 Apagar la parte II

```bash
docker compose down
```

---

# Parte III – Replica set con tres servidores

Carpeta: `parte3-replicaset`

## 0. Levantar los tres servidores

```bash
cd ../parte3-replicaset
docker compose up -d
docker ps
```

**Resultado esperado:** tres contenedores (`mongo1`, `mongo2`, `mongo3`) en estado `Up`.

Aún no son un replica set. Esto debe dar error `no replset config has been received`:

```bash
docker exec mongo1 mongosh --quiet --eval 'rs.status()'
```

## Punto 1 – Montar el replica set y ver primario y secundarios

### 1.1 Inicializar el replica set

```bash
docker exec mongo1 mongosh --quiet --eval 'rs.initiate({
  _id: "rs-farmabajio",
  members: [
    { _id: 0, host: "mongo1:27017" },
    { _id: 1, host: "mongo2:27017" },
    { _id: 2, host: "mongo3:27017" }
  ]
})'
```

**Resultado esperado:** `{ ok: 1 }`. Espera unos 10 segundos para que se elija el primario.

### 1.2 Ver quién es primario y quiénes secundarios

```bash
docker exec mongo1 mongosh --quiet /scripts/estado.js
```

**Resultado esperado:** un nodo `PRIMARY` y dos `SECONDARY`. Si alguno aparece como `STARTUP2` o `RECOVERING`, espera unos segundos y repite.

Saber cuál es el primario (se usará en los pasos siguientes):

```bash
docker exec mongo1 mongosh --quiet --eval 'print(db.hello().primary)'
```

En los comandos de abajo, `PRIMARIO` es el nombre de ese nodo (por ejemplo `mongo1`) y `SECUNDARIO` es cualquiera de los otros dos.

## Punto 2 – Guardar en el primario y ver en un secundario

### 2.1 Guardar 5 recetas en el primario

```bash
docker exec PRIMARIO mongosh --quiet /scripts/datos_replica.js
```

**Resultado esperado:** `Insertadas: 5` y `Recetas en este nodo: 5`.

### 2.2 Leerlas desde un secundario

```bash
docker exec SECUNDARIO mongosh --quiet --eval '
db.getMongo().setReadPref("secondary");
const h = db.hello();
print("Nodo:", h.me, "| es secundario:", h.secondary);
print("Recetas en este secundario:", db.getSiblingDB("farmabajio").recetas.countDocuments());
db.getSiblingDB("farmabajio").recetas.find({}, { _id: 0, folio: 1, "paciente.nombre": 1 }).forEach(printjson);
'
```

**Resultado esperado:** `es secundario: true`, `Recetas en este secundario: 5` y los 5 folios.

### 2.3 (Extra) Comprobar que un secundario no acepta escrituras

```bash
docker exec SECUNDARIO mongosh --quiet --eval 'try { db.getSiblingDB("farmabajio").recetas.insertOne({ folio: "PRUEBA" }) } catch (e) { print("RECHAZADA ->", e.codeName) }'
```

**Resultado esperado:** `RECHAZADA -> NotWritablePrimary`.

## Punto 3 – Apagar el primario y observar

### 3.1 Estado antes de apagar

```bash
docker exec mongo1 mongosh --quiet /scripts/estado.js
```

### 3.2 Apagar el primario y medir la elección

```bash
chmod +x failover.sh
./failover.sh kill
```

El script detecta el primario, lo apaga de golpe con `docker kill` (simula una falla real), espera a que se elija uno nuevo y mide el tiempo.

**Resultado esperado:**

- Un nuevo primario distinto al apagado.
- Un tiempo de elección de unos 10 a 15 segundos.
- El nodo apagado como `(not reachable/healthy)`.
- `Recetas: 5` (no se perdieron datos).

Variante con apagado ordenado, que tarda mucho menos porque el primario avisa que se va: `./failover.sh stop`.

### 3.3 Volver a encender el nodo apagado

Sustituye `NODO_APAGADO` por el que se apagó (el que reportó el script como primario original):

```bash
docker start NODO_APAGADO
sleep 10
docker exec OTRO_NODO mongosh --quiet /scripts/estado.js
```

`OTRO_NODO` es cualquiera de los dos que siguieron encendidos.

**Resultado esperado:** el nodo reiniciado regresa como `SECONDARY`, y el nuevo primario conserva su puesto.

Comprobar que se puso al día:

```bash
docker exec NODO_APAGADO mongosh --quiet --eval '
db.getMongo().setReadPref("secondary");
print("Nodo:", db.hello().me, "| es secundario:", db.hello().secondary);
print("Recetas:", db.getSiblingDB("farmabajio").recetas.countDocuments());'
```

## Punto 4 – ¿Y si se apagan dos de los tres servidores?

Es una pregunta de explicación, no se prueba. Respuesta resumida: no se podría seguir guardando información, porque el nodo que queda no alcanza la mayoría (2 de 3) para ser primario y deja de aceptar escrituras. La explicación completa está en el reporte.

### Apagar la parte III

```bash
docker compose down
```

---

# Parte IV – Sharding

Carpeta: `parte4-sharding`

Esta parte se hace casi toda desde la consola, con comandos de `mongosh` ejecutados con `docker exec`.

## 0. Levantar el clúster

```bash
cd ../parte4-sharding
docker compose up -d
sleep 5
docker ps
```

Se levantan cuatro contenedores: `configsvr` (servidor de configuración), `shard1` y `shard2` (los dos shards) y `mongos` (el router, único con puerto expuesto).

**Es normal** que `mongos` se reinicie unos segundos: todavía no está inicializado el servidor de configuración. El `docker-compose.yml` lo reinicia solo (`restart: on-failure`).

## Punto 1 – Montar el clúster y mostrar que reconoce los dos shards

### 1.1 Inicializar el servidor de configuración y los dos shards

Cada uno es un replica set de un solo miembro, así que se inicializan por separado:

```bash
docker exec configsvr mongosh --quiet --eval 'rs.initiate({_id: "cfgrs", configsvr: true, members: [{_id: 0, host: "configsvr:27017"}]})'
docker exec shard1 mongosh --quiet --eval 'rs.initiate({_id: "shard1rs", members: [{_id: 0, host: "shard1:27017"}]})'
docker exec shard2 mongosh --quiet --eval 'rs.initiate({_id: "shard2rs", members: [{_id: 0, host: "shard2:27017"}]})'
```

**Resultado esperado:** `ok: 1` en cada uno.

Espera a que se elijan los primarios y `mongos` se conecte:

```bash
sleep 20
docker ps
docker exec mongos mongosh --quiet --eval 'db.runCommand({ ping: 1 })'
```

**Resultado esperado:** `mongos` en estado `Up` y `{ ok: 1 }`. Si `mongos` no está arriba: `docker start mongos`, espera 5 segundos y repite.

### 1.2 Registrar los shards en mongos

```bash
docker exec mongos mongosh --quiet --eval 'sh.addShard("shard1rs/shard1:27017")'
docker exec mongos mongosh --quiet --eval 'sh.addShard("shard2rs/shard2:27017")'
```

**Resultado esperado:** `shardAdded: 'shard1rs'` y `shardAdded: 'shard2rs'`.

### 1.3 Mostrar que el clúster reconoce los dos shards

```bash
docker exec mongos mongosh --quiet --eval 'sh.status()'
```

**Resultado esperado:** en la sección `shards`, `shard1rs` (`shard1rs/shard1:27017`) y `shard2rs` (`shard2rs/shard2:27017`), ambos con `state: 1`.

### Para qué sirve cada parte

- **Shards:** guardan los datos. Cada uno almacena una parte de la colección.
- **Config server:** guarda los metadatos, es decir, qué rango de datos vive en qué shard.
- **mongos:** el router. La aplicación se conecta a él; consulta el config server y manda cada operación al shard correcto.

## Punto 2 – Colección de ventas repartida con hash

### 2.1 Habilitar sharding y repartir la colección por el hash del folio

```bash
docker exec mongos mongosh --quiet --eval 'sh.enableSharding("farmabajio")'
docker exec mongos mongosh --quiet --eval 'sh.shardCollection("farmabajio.ventas", { folio: "hashed" })'
```

**Resultado esperado:** `collectionsharded: 'farmabajio.ventas'`.

Verificar la shard key y los chunks:

```bash
docker exec mongos mongosh --quiet --eval 'sh.status()'
```

**Resultado esperado:** bajo `farmabajio.ventas`, `shardKey: { folio: 'hashed' }` y 4 chunks, 2 en cada shard.

### 2.2 Cargar 50,000 ventas

```bash
time docker exec mongos mongosh --quiet /scripts/cargar_ventas.js
```

Cada venta lleva folio, sucursal, fecha, cliente y total. **No canceles** el comando aunque tarde: espera a que termine. Si no ves el resumen final, comprueba el total con el siguiente comando.

Comprobar el total y que no hay duplicados:

```bash
docker exec mongos mongosh --quiet --eval 'const v = db.getSiblingDB("farmabajio").ventas; print("Total:", v.countDocuments(), "| folio mínimo:", v.find().sort({folio:1}).limit(1).next().folio, "| folio máximo:", v.find().sort({folio:-1}).limit(1).next().folio)'
```

**Resultado esperado:** `Total: 50000 | folio mínimo: 1 | folio máximo: 50000`.

### 2.3 Cuántas ventas quedaron en cada shard

```bash
docker exec mongos mongosh --quiet --eval 'db.getSiblingDB("farmabajio").ventas.getShardDistribution()'
```

**Resultado esperado:** el reparto es casi por mitades (por ejemplo 24,602 en `shard1rs` y 25,398 en `shard2rs`), con 2 chunks por shard y 50,000 en total.

Forma alternativa, que cuenta directamente en el almacenamiento de cada shard:

```bash
docker exec mongos mongosh --quiet --eval 'db.getSiblingDB("farmabajio").ventas.aggregate([{ $collStats: { storageStats: {} } }, { $project: { shard: 1, "storageStats.count": 1 } }]).forEach(printjson)'
```

## Punto 3 – ¿A cuántos shards va cada búsqueda?

```bash
docker exec mongos mongosh --quiet /scripts/buscar_ventas.js
```

El script busca una venta por folio y todas las ventas de la sucursal Aguascalientes, y muestra con `explain` a cuántos shards fue cada una.

| | Por folio | Por sucursal |
|---|---|---|
| Estrategia | `SINGLE_SHARD` | `SHARD_MERGE` |
| Shards consultados | 1 | 2 |
| Docs examinados | 1 | 50,000 |

**Por qué la diferencia:** el folio es la shard key, así que `mongos` calcula su hash y sabe en qué shard está la venta (consulta dirigida). La sucursal no es parte de la shard key, así que `mongos` no sabe dónde están las ventas de esa sucursal y pregunta a todos los shards y junta los resultados (*scatter-gather*).

Para repetir una sola búsqueda a mano:

```bash
docker exec mongos mongosh --quiet --eval 'printjson(db.getSiblingDB("farmabajio").ventas.find({ folio: 12345 }).explain("queryPlanner").queryPlanner.winningPlan.stage)'
docker exec mongos mongosh --quiet --eval 'printjson(db.getSiblingDB("farmabajio").ventas.find({ sucursal: "Aguascalientes" }).explain("queryPlanner").queryPlanner.winningPlan.stage)'
```

### Apagar el clúster

```bash
docker compose down
```

---

# Parte V – Elección de la shard key

Es una parte de explicación (tabla de campos y una pregunta final). La respuesta está en el reporte PDF.

---

# Limpieza total (opcional)

Para borrar también los datos de los contenedores y las redes, desde cada carpeta:

```bash
docker compose down -v
```

# Problemas frecuentes

| Problema | Causa y solución |
|---|---|
| `Error: ENOENT: no such file or directory, open '/archivo.js'` | Falta la ruta `/scripts/`. Usa `docker exec <contenedor> mongosh --quiet /scripts/archivo.js`. |
| `port is already allocated` al levantar una parte | La parte anterior sigue corriendo. Haz `docker compose down` en su carpeta. |
| La receta válida es rechazada | Revisa los nombres de campo (`medicamento_id`, no `medicamentos_id`) y los tipos: `dias` debe ser `NumberInt(...)` y `fecha` una fecha real. |
| `mongos` se reinicia o no aparece | Falta inicializar el config server o los shards. Repite el paso 1.1 y luego `docker start mongos`. |
| `no replset config has been received` | El replica set todavía no se ha inicializado (paso 1.1 de la parte III). |
| `permission denied` al usar Docker | Agrega tu usuario al grupo docker: `sudo usermod -aG docker $USER` y abre una nueva sesión. |
