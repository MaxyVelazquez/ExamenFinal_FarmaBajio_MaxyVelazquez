const d=db.getSiblingDB("farmabajio");
const consulta={"paciente.paciente_id": "P0935"};

const e=d.recetas.find(consulta).explain("executionStats");
const s=e.executionStats;
const plan= e.queryPlanner.winningPlan;

print("Consulta: ", JSON.stringify(consulta));
print("Plan ganador: ", plan.inputStage ? plan.inputStage.stage: plan.stage);
print("Docs examinados    :", s.totalDocsExamined);
print("Llaves examinadas  :", s.totalKeysExamined);
print("Docs devueltos     :", s.nReturned);
print("Tiempo (ms)        :", s.executionTimeMillis);