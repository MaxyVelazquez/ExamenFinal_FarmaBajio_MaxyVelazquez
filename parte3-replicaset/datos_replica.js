// III.2 - Guardar recetas en el PRIMARIO
const d = db.getSiblingDB("farmabajio");

const recetas = [];
for (let i = 1; i <= 5; i++) {
  recetas.push({
    folio: "R-00000" + i,
    fecha: new Date(),
    paciente: { paciente_id: "P000" + i, nombre: "Paciente " + i },
    medico: { medico_id: "M001", nombre: "Dr. García" },
    sucursal: { sucursal_id: "S01", nombre: "Aguascalientes" },
    medicamentos: [
      { medicamento_id: "MED015", nombre: "Paracetamol 500 mg", dosis: "1 tableta", frecuencia: "cada 8 horas", dias: NumberInt(5) }
    ]
  });
}

const r = d.recetas.insertMany(recetas, { writeConcern: { w: "majority" } });
print("Insertadas:", Object.keys(r.insertedIds).length);
print("Recetas en este nodo:", d.recetas.countDocuments());