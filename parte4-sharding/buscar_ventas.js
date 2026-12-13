// IV.3 - ¿A cuántos shards va cada búsqueda?
const d = db.getSiblingDB("farmabajio");

function analizar(titulo, filtro) {
  const e = d.ventas.find(filtro).explain("executionStats");
  const plan = e.queryPlanner.winningPlan;
  const shards = plan.shards || [];

  print("\n--- " + titulo + " ---");
  print("Filtro             :", JSON.stringify(filtro));
  print("Estrategia (mongos):", plan.stage);
  print("Shards consultados :", shards.length, "->", shards.map(s => s.shardName).join(", "));
  print("Docs devueltos     :", e.executionStats.nReturned);
  print("Docs examinados    :", e.executionStats.totalDocsExamined);
  print("Tiempo (ms)        :", e.executionStats.executionTimeMillis);
}

analizar("1) Una venta por folio (folio ES la shard key)", { folio: 12345 });
analizar("2) Todas las ventas de una sucursal (sucursal NO es shard key)", { sucursal: "Aguascalientes" });