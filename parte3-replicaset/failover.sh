#!/usr/bin/env bash
# III.3 - Apaga el primario y mide cuánto tarda en elegirse uno nuevo.
# Uso: ./failover.sh kill     (caída abrupta, simula una falla real)
#      ./failover.sh stop     (apagado ordenado)
MODO=${1:-kill}

PRIM=$(docker exec mongo1 mongosh --quiet --eval 'print(db.hello().primary)' | cut -d: -f1)
echo "Primario actual: $PRIM"

for n in mongo1 mongo2 mongo3; do
  if [ "$n" != "$PRIM" ]; then OTRO=$n; break; fi
done

INI=$(date +%s.%N)
docker $MODO $PRIM > /dev/null
echo "Primario apagado con 'docker $MODO'. Esperando a que se elija uno nuevo..."

while true; do
  NUEVO=$(docker exec $OTRO mongosh --quiet --eval 'print(db.hello().primary || "")' 2>/dev/null)
  if [ -n "$NUEVO" ] && [ "${NUEVO%%:*}" != "$PRIM" ]; then break; fi
  sleep 0.5
done
FIN=$(date +%s.%N)

echo "Nuevo primario: $NUEVO"
awk -v a=$INI -v b=$FIN 'BEGIN { printf "Tiempo de elección: %.1f segundos\n", b - a }'

echo
echo "=== Estado del replica set (visto desde $OTRO) ==="
docker exec $OTRO mongosh --quiet /scripts/estado.js

echo
echo "=== ¿Se conservaron las recetas? (consultando al nuevo primario) ==="
docker exec ${NUEVO%%:*} mongosh --quiet --eval 'print("Recetas:", db.getSiblingDB("farmabajio").recetas.countDocuments())'