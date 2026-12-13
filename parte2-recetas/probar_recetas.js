const d=db.getSiblingDB("farmabajio");

const paciente={paciente_id: "P0001", nombre: "Ana López Mrtínez"};
const medico ={medico_id: "M0001", nombre: "Dr. García"};
const sucursal= {sucursal_id: "S0001", nombre: "Aguascalietes"};

print ("Receta válida: ");
printjson(d.recetas.insertOne({
    folio: "R-000001",
    fecha: new Date(),
    paciente, medico, sucursal,
    medicamentos: [
        {medicamento_id: "MED015", nombre: "Paracetamol 500 mg", dosis: "1 tableta", frecuencia: "cada 8 horas", dias: NumberInt(5)},
        {medicamento_id: "MED032", nombre: "Amoxicilina 500 mg", dosis: "1 capsula", frecuencia: "cada 8 horas", dias: NumberInt(7)}
    ]
}));

print("\n=== 2) Receta SIN PACIENTE ===");
try {
  d.recetas.insertOne({
    folio: "R-X1", fecha: new Date(), medico, sucursal,
    medicamentos: [{ medicamento_id: "MED015", nombre: "Paracetamol 500 mg", dosis: "1 tableta" }]
  });
  print("¡Se guardó! (no debería)");
} catch (e) {
  print("RECHAZADA ->", e.codeName, "(código " + e.code + "):", e.message);
}

print("\n=== 3) Receta SIN MEDICAMENTOS (arreglo vacío) ===");
try {
  d.recetas.insertOne({
    folio: "R-X2", fecha: new Date(), paciente, medico, sucursal,
    medicamentos: []
  });
  print("¡Se guardó! (no debería)");
} catch (e) {
  print("RECHAZADA ->", e.codeName, "(código " + e.code + "):", e.message);
}

print("\n=== 4) Receta SIN el campo medicamentos ===");
try {
  d.recetas.insertOne({
    folio: "R-X3", fecha: new Date(), paciente, medico, sucursal
  });
  print("¡Se guardó! (no debería)");
} catch (e) {
  print("RECHAZADA ->", e.codeName, "(código " + e.code + "):", e.message);
}

print("\nTotal de recetas guardadas:", d.recetas.countDocuments());