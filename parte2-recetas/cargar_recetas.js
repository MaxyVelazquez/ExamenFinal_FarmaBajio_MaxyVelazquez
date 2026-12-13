const d=db.getSiblingDB("farmabajio");

d.recetas.deleteMany({});

const sucursales= [

    { sucursal_id: "S01", nombre: "Aguascalientes" },
    { sucursal_id: "S02", nombre: "Zacatecas" },
    { sucursal_id: "S03", nombre: "Jalisco" }
];

const medicamentos= [
    "Paracetamol 500 mg", "Ibuprofeno 400 mg", "Amoxicilina 500 mg",
    "Loratadina 10 mg", "Omeprazol 20 mg", "Metformina 850 mg",
    "Losartán 50 mg", "Naproxeno 250 mg", "Salbutamol", "Azitromicina 500 mg"
];

const aleatorio =n => Math.floor(Math.random() * n);
const rellenar =(n, largo)=> String(n).padStart(largo, "0");

let lote=[];
for(let i=1; i<=10000; i++){
    const meds= [];
    const cantidad =1 +aleatorio(3);
    for (let j=0; j<cantidad; j++){
        const m=aleatorio(medicamentos.length);
        meds.push({
            medicamento_id: "MED "+rellenar(m+1, 3),
            nombre: medicamentos[m],
            dosis: "1 unidad",
            frecuencia: "cada "+(4+4*aleatorio(3))+" horas",
            dias: NumberInt(3 +aleatorio(12))
        });
    }

    const p=1+aleatorio(1000);
    lote.push({
        folio: "R-"+rellenar(i,6),
        fecha: new Date(Date.now()-aleatorio(365)*86400000),
        paciente: {paciente_id: "P" + rellenar(p, 4), nombre: "Paciente " + p },
        medico: {medico_id: "M"+rellenar(1+aleatorio(50), 3), nombre: "Dr. " + (1+aleatorio(50))},
        sucursal: sucursales[aleatorio(3)],
        medicamentos: meds
    });

    if (lote.length===1000){
        d.recetas.insertMany(lote);
        lote=[];
    }
}

print("recetas cargadas: ", d.recetas.countDocuments());
print("Pacientes distintos: ", d.recetas.distinct("paciente.paciente_id").length);
print ("\nEjemplo de una receta: ");
printjson(d.recetas.findOne());
print("\nIndices actuales:");
printjson(d.recetas.getIndexes().map(i=>i.name));