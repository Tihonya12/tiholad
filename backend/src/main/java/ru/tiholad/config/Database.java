package ru.tiholad.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Objects;

import static ru.tiholad.domain.StockRepository.*;

public final class Database {
    private static final ZoneId ZONE = ZoneId.of("Europe/Moscow");
    private final String url;

    public Database(Path file) throws IOException {
        Files.createDirectories(file.toAbsolutePath().getParent());
        url = "jdbc:sqlite:" + file.toAbsolutePath().normalize();
    }

    public void initialize(Connection db, ObjectMapper json) throws IOException, SQLException {
        try (var schema = Database.class.getResourceAsStream("/db/migration/schema.sql")) {
            String sql = new String(Objects.requireNonNull(schema).readAllBytes(), StandardCharsets.UTF_8);
            for (String command : sql.split(";")) {
                if (!command.isBlank()) execute(db, command);
            }
        }
        boolean empty;
        try (var stmt = db.createStatement(); var rows = stmt.executeQuery("SELECT COUNT(*) FROM products")) {
            empty = rows.next() && rows.getInt(1) == 0;
        }
        // Начальные данные нужны только пустому каталогу. При перезапуске поставки не дублируются.
        if (empty) {
            try (var seed = Database.class.getResourceAsStream("/demo.json")) {
                seed(db, json.readTree(Objects.requireNonNull(seed)), today());
            }
        }
    }

    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    public Connection open() throws SQLException {
        Connection db = DriverManager.getConnection(url);
        try {
            execute(db, "PRAGMA foreign_keys = ON");
            execute(db, "PRAGMA busy_timeout = 5000");
            return db;
        } catch (SQLException failure) {
            db.close();
            throw failure;
        }
    }

    private void seed(Connection db, JsonNode seed, LocalDate date) throws SQLException {
        for (JsonNode product : seed.path("products")) {
            execute(db, "INSERT INTO products VALUES (?, ?, ?, ?, ?, ?)",
                    product.path("id").asInt(), product.path("name").asText(),
                    product.path("unit").asText(), product.path("zone").asText(),
                    product.path("icon").asText(), product.path("minimum").asInt());
        }
        for (JsonNode drink : seed.path("drinks")) {
            int id = drink.path("id").asInt();
            execute(db, "INSERT INTO drinks VALUES (?, ?, ?, ?)", id, drink.path("name").asText(),
                    drink.path("category").asText(), drink.path("volume").asInt());
            int position = 0;
            for (JsonNode part : drink.path("recipe")) {
                execute(db, "INSERT INTO recipes VALUES (?, ?, ?, ?)", id, part.path("productId").asInt(),
                        part.path("quantity").asInt(), position++);
            }
        }
        for (JsonNode delivery : seed.path("deliveries")) {
            String number = delivery.path("number").asText();
            LocalDate received = date.plusDays(delivery.path("dayOffset").asInt());
            String created = received.atTime(10, 0).atZone(ZONE).toInstant().toString();
            long id = addDelivery(db, number, received, created);
            for (JsonNode batch : delivery.path("batches")) {
                addBatch(db, id, batch.path("productId").asInt(), batch.path("quantity").asInt(),
                        date.plusDays(batch.path("expiryOffset").asInt()));
            }
            movement(db, "delivery", "Принята поставка " + number + " · позиций: "
                    + delivery.path("batches").size(), created);
        }
    }
}
