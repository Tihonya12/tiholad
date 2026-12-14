FROM maven:3.9.9-eclipse-temurin-21-noble AS build
WORKDIR /project
COPY backend/pom.xml backend/pom.xml
COPY backend/src/ backend/src/
COPY frontend/ frontend/
RUN mvn -B -f backend/pom.xml package

FROM eclipse-temurin:21-jre-noble
WORKDIR /app
COPY --from=build /project/backend/target/tiholad.jar /app/tiholad.jar
CMD ["sh", "-c", "exec java --enable-native-access=ALL-UNNAMED -jar /app/tiholad.jar --port=\"${PORT:-10000}\" --db=\"${SQLITE_PATH:-/app/data/tiholad.sqlite}\""]
