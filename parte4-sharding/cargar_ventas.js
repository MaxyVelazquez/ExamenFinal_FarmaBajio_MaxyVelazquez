// IV.2 - Cargar 50,000 ventas de prueba a través de mongos
const d = db.getSiblingDB("farmabajio");

const sucursales = ["Aguascalientes", "Zacatecas", "Jalisco"];
const aleatorio = n => Math.floor(Math.random() * n);

let lote = [];
for (let i = 1; i <= 50000; i++) {
  lote.push({
    folio: i,
    sucursal: sucursales[aleatorio(3)],
    fecha: new Date(Date.now() - aleatorio(365) * 86400000),
    cliente: "C" + String(1 + aleatorio(5000)).padStart(5, "0"),
    total: Math.round(Math.random() * 200000) / 100
  });

  // Insertar en lotes de 5,000
  if (lote.length === 5000) {
    d.ventas.insertMany(lote);
    lote = [];
  }
}

print("Ventas totales:", d.ventas.countDocuments());
print("\nEjemplo de una venta:");
printjson(d.ventas.findOne());
print("\n=== Distribución entre los shards ===");
d.ventas.getShardDistribution();