const d= db.getSiblingDB("farmabajio");
d.recetas.drop();

d.createCollection("recetas", {
    validator: { $jsonSchema: {
        bsonType: "object",
        required: ["folio", "fecha", "paciente", "medico", "sucursal", "medicamentos"],
        properties: {
            folio: {bsonType: "string"},
            fecha: {bsonType: "date"},
            paciente: {
                bsonType: "object",
                required: ["paciente_id", "nombre"],
                properties: {
                    paciente_id: { bsonType: "string" },
                    nombre: { bsonType: "string" }
                }
            },
            medico: {
                bsonType: "object",
                required: ["medico_id", "nombre"],
                properties: {
                    medico_id: { bsonType: "string" },
                    nombre: { bsonType: "string" }
                }
            },
            sucursal: {
                bsonType: "object",
                required: ["sucursal_id", "nombre"],
                properties: {
                    sucursal_id: { bsonType: "string" },
                    nombre: { bsonType: "string" }
                }
            },
            medicamentos: {
                bsonType: "array",
                minItems: 1,
                items: {
                    bsonType: "object",
                    required: ["medicamento_id", "nombre", "dosis"],
                    properties: {
                        medicamento_id: { bsonType: "string" },
                        nombre: { bsonType: "string" },
                        dosis: { bsonType: "string" },
                        frecuencia: { bsonType: "string" },
                        dias: { bsonType: "int" }
                    }
                }
            }
        }
    }},
    validationLevel: "strict",
    validationAction: "error"
});

print("Coleccion creada con validacion");
